package com.wambito.app.capture

import android.content.Context
import android.content.pm.PackageManager
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import androidx.annotation.VisibleForTesting
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import com.wambito.app.notices.ApiResult
import com.wambito.app.notices.serverOf
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.security.GeneralSecurityException
import java.security.KeyStore
import java.security.MessageDigest
import java.time.Duration
import java.time.Instant
import java.util.concurrent.TimeUnit
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/** Seals a notice's real text while it waits for a template (spec 5.6). */
interface Sealer {
    fun seal(plain: String): String

    /** Null when it cannot be opened (the key is gone): that notice is lost, never guessed. */
    fun open(sealed: String): String?
}

/** AES-GCM with a non-exportable Android Keystore key, made on first use. */
object KeystoreSealer : Sealer {
    /** Persistent name: never renamed. */
    private const val ALIAS = "wambito.capture.pending"
    private const val IV = 12

    private fun key(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(ALIAS, null) as? SecretKey)?.let { return it }
        val spec = KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
            .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
            .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
            .build()
        return KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore").apply { init(spec) }.generateKey()
    }

    override fun seal(plain: String): String {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding").apply { init(Cipher.ENCRYPT_MODE, key()) }
        return Base64.encodeToString(cipher.iv + cipher.doFinal(plain.toByteArray()), Base64.NO_WRAP)
    }

    override fun open(sealed: String): String? = try {
        val bytes = Base64.decode(sealed, Base64.NO_WRAP)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, key(), GCMParameterSpec(128, bytes, 0, IV))
        String(cipher.doFinal(bytes, IV, bytes.size - IV))
    } catch (_: GeneralSecurityException) {
        null
    } catch (_: IllegalArgumentException) {
        null
    }
}

object LearnHooks {
    @VisibleForTesting
    var sealer: Sealer = KeystoreSealer

    @VisibleForTesting
    var now: () -> Instant = Instant::now
}

/**
 * What Wambi learned and what waits to be learned, in the prefs file `wambito.capture.learn`
 * (excluded from backups): the person's own templates per app (5.4), the notices waiting for an
 * answer and a template (5.6: the masked text, the real one sealed; at most 24 h, 20 per app), the
 * shapes the person refused to send, and the ones resting 24 h after a template failed (5.5). A
 * shape is a hash of the app and the masked notice.
 */
class LearnStore(
    context: Context,
    private val sealer: Sealer = LearnHooks.sealer,
    private val now: () -> Instant = LearnHooks.now,
) {
    private val preferences = context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    data class Pending(
        val shape: String,
        val packageName: String,
        val masked: String,
        val since: Instant,
        /** Each notice's sealed real text and when it was posted. */
        val notices: List<Pair<String, Instant>>,
    )

    fun templates(packageName: String): List<Template> {
        val list = JSONArray(preferences.getString(TEMPLATES + packageName, "[]"))
        return (0 until list.length()).map { list.getJSONObject(it) }.map { Template(it.getString("pattern"), it.getString("kind")) }
    }

    fun addTemplate(packageName: String, template: Template) {
        val list = templates(packageName).filter { it.pattern != template.pattern } + template
        val json = JSONArray(list.map { JSONObject().put("pattern", it.pattern).put("kind", it.kind) })
        preferences.edit().putString(TEMPLATES + packageName, json.toString()).commit()
    }

    /** The apps with templates of their own. */
    fun learnedPackages(): List<String> =
        preferences.all.keys.filter { it.startsWith(TEMPLATES) }.map { it.removePrefix(TEMPLATES) }.sorted()

    fun removeTemplate(packageName: String, pattern: String) {
        val list = templates(packageName).filter { it.pattern != pattern }
        val json = JSONArray(list.map { JSONObject().put("pattern", it.pattern).put("kind", it.kind) })
        preferences.edit().putString(TEMPLATES + packageName, json.toString()).commit()
    }

    fun refusedCount(): Int = preferences.getStringSet(REFUSED, null)?.size ?: 0

    fun shape(packageName: String, masked: String): String =
        MessageDigest.getInstance("SHA-256").digest("$packageName\n$masked".toByteArray()).joinToString("") { "%02x".format(it) }

    fun isBlocked(shape: String): Boolean =
        shape in (preferences.getStringSet(REFUSED, null) ?: emptySet()) ||
            preferences.getLong(PAUSED + shape, 0) > now().toEpochMilli()

    /** «No enviar»: the sealed text goes, and the shape is dropped from now on. */
    fun refuse(shape: String) {
        drop(shape)
        val refused = (preferences.getStringSet(REFUSED, null) ?: emptySet()) + shape
        preferences.edit().putStringSet(REFUSED, refused).commit()
    }

    fun pause(shape: String) {
        preferences.edit().putLong(PAUSED + shape, now().plus(WAIT).toEpochMilli()).commit()
    }

    /** The notices still waiting; the expired ones are deleted first. */
    fun pending(): List<Pending> {
        val all = read()
        val live = all.filter { it.since.plus(WAIT).isAfter(now()) }
        if (live.size != all.size) write(live)
        return live
    }

    fun pending(shape: String): Pending? = pending().firstOrNull { it.shape == shape }

    /** Keeps [notice] until the person answers; true when its shape is new, so it asks. */
    fun hold(packageName: String, masked: String, notice: String, postedAt: Instant): Boolean {
        val all = pending()
        if (all.filter { it.packageName == packageName }.sumOf { it.notices.size } >= MAX_PER_APP) return false
        val shape = shape(packageName, masked)
        val sealed = sealer.seal(notice) to postedAt
        val found = all.firstOrNull { it.shape == shape }
        write(
            if (found == null) {
                all + Pending(shape, packageName, masked, now(), listOf(sealed))
            } else {
                all.map { if (it.shape == shape) it.copy(notices = it.notices + sealed) else it }
            },
        )
        return found == null
    }

    /** The real notices of [pending], opened; one that cannot be opened is left out. */
    fun open(pending: Pending): List<Pair<String, Instant>> =
        pending.notices.mapNotNull { (sealed, at) -> sealer.open(sealed)?.let { it to at } }

    fun drop(shape: String) = write(read().filter { it.shape != shape })

    private fun read(): List<Pending> {
        val list = JSONArray(preferences.getString(PENDING, "[]"))
        return (0 until list.length()).map { list.getJSONObject(it) }.map { item ->
            val notices = item.getJSONArray("notices")
            Pending(
                item.getString("shape"),
                item.getString("package"),
                item.getString("masked"),
                Instant.ofEpochMilli(item.getLong("since")),
                (0 until notices.length()).map { notices.getJSONObject(it) }
                    .map { it.getString("sealed") to Instant.ofEpochMilli(it.getLong("at")) },
            )
        }
    }

    private fun write(list: List<Pending>) {
        val json = JSONArray(
            list.map { item ->
                JSONObject()
                    .put("shape", item.shape)
                    .put("package", item.packageName)
                    .put("masked", item.masked)
                    .put("since", item.since.toEpochMilli())
                    .put("notices", JSONArray(item.notices.map { JSONObject().put("sealed", it.first).put("at", it.second.toEpochMilli()) }))
            },
        )
        preferences.edit().putString(PENDING, json.toString()).commit()
    }

    companion object {
        /** Persistent name: never renamed. */
        internal const val FILE = "wambito.capture.learn"
        private const val TEMPLATES = "templates:"
        private const val PENDING = "pending"
        private const val REFUSED = "refused"
        private const val PAUSED = "paused:"
        private const val MAX_PER_APP = 20
        private val WAIT: Duration = Duration.ofHours(24)
    }
}

/** Steps 3 and 4 of spec 5.3: the person's templates, else ask before learning. */
object Learning {
    fun handle(context: Context, packageName: String, title: String?, text: String?, postedAt: Instant) {
        val notice = Template.notice(title, text).takeIf { it.isNotEmpty() } ?: return
        val store = LearnStore(context)
        val app = label(context, packageName)
        val read = read(store.templates(packageName), notice, postedAt, packageName, app)
        if (read != null) {
            if (read is Template.Read.Capture) queue(context, read.capture)
            return
        }
        val masked = Masking.mask(notice)
        val shape = store.shape(packageName, masked)
        if (store.isBlocked(shape)) return
        if (store.hold(packageName, masked, notice, postedAt)) TeachPoster.ask(context, shape, app, masked)
    }

    /**
     * [template] came back for [shape]: it is kept only if it passes the check, matches the masked
     * notice and reads the waiting ones (5.5); then what waited is read. Else the shape rests 24 h.
     */
    fun learned(context: Context, shape: String, template: Template) {
        val store = LearnStore(context)
        val pending = store.pending(shape) ?: return
        val notices = store.open(pending)
        store.drop(shape)
        val app = label(context, pending.packageName)
        val reads = notices.map { (notice, at) -> template.read(notice, at, CaptureSource.appWire(pending.packageName), app) }
        val fits = Template.problem(template.pattern, template.kind) == null && template.matches(pending.masked)
        val usable = fits && reads.none { it == null || it == Template.Read.Unreadable }
        if (!usable) {
            store.pause(shape)
            return
        }
        store.addTemplate(pending.packageName, template)
        reads.filterIsInstance<Template.Read.Capture>().forEach { queue(context, it.capture) }
    }

    private fun read(templates: List<Template>, notice: String, postedAt: Instant, packageName: String, app: String) =
        Template.ranked(templates).firstNotNullOfOrNull { it.read(notice, postedAt, CaptureSource.appWire(packageName), app) }

    private fun queue(context: Context, capture: ParsedCapture) {
        CaptureQueue(context).add(capture)
        CaptureScheduler.enqueueSend(context)
    }

    /** The app's own name, as the phone shows it. */
    fun label(context: Context, packageName: String): String = try {
        val manager = context.packageManager
        manager.getApplicationLabel(manager.getApplicationInfo(packageName, 0)).toString()
    } catch (_: PackageManager.NameNotFoundException) {
        packageName
    }

    /** «Enviar»: asks the server for a template once there is a network. One job per shape. */
    fun enqueueLearn(context: Context, shape: String) {
        val request = OneTimeWorkRequestBuilder<LearnWorker>()
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
            .setInputData(workDataOf(LearnWorker.SHAPE to shape))
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(LEARN + shape, ExistingWorkPolicy.KEEP, request)
    }

    /** Persistent prefix of the learn jobs' unique names. */
    private const val LEARN = "wambito.capture.learn."
}

/**
 * `POST /v1/capture-templates/learn` with the masked notice, after «Enviar». Only the masked text
 * leaves; the answer is checked on the phone before it reads anything ([Learning.learned]).
 */
class LearnWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val context = applicationContext
        val shape = inputData.getString(SHAPE) ?: return Result.success()
        val pending = LearnStore(context).pending(shape) ?: return Result.success()
        val dependencies = CaptureHooks.of(context)
        val token = dependencies.session.token() ?: return Result.success()
        val server = serverOf(context, dependencies.session) ?: return Result.success()
        val answer = withContext(Dispatchers.IO) { dependencies.api.learn(server, token, pending.packageName, pending.masked) }
        return when (answer) {
            is ApiResult.Ok -> {
                Learning.learned(context, shape, answer.value)
                Result.success()
            }
            ApiResult.Rejected -> {
                LearnStore(context).apply { drop(shape) }.pause(shape)
                Result.success()
            }
            ApiResult.Unauthorized -> Result.success()
            // Waits for the server; the notice itself expires at 24 h.
            ApiResult.Failed -> if (runAttemptCount + 1 >= MAX_ATTEMPTS) Result.success() else Result.retry()
        }
    }

    companion object {
        const val SHAPE = "shape"
        private const val MAX_ATTEMPTS = 8
    }
}
