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

/**
 * A template the server took back. Its kind counts: the same pattern may be right with another one
 * (an expense once learned as income).
 */
data class PulledTemplate(val packageName: String, val pattern: String, val kind: String)

object LearnHooks {
    @VisibleForTesting
    var sealer: Sealer = KeystoreSealer

    @VisibleForTesting
    var now: () -> Instant = Instant::now
}

/**
 * What Wambi learned and what waits to be learned, in the prefs file `wambito.capture.learn`
 * (excluded from backups): the person's own templates per app (5.4), the notices waiting for a
 * template (5.6: the masked text, the real one sealed; at most 24 h, 20 per app), the shapes resting
 * 24 h after a template failed (5.5), and the log of what left the phone and what did not (sealed; at
 * most 7 days, 100 notices). A shape is a hash of the app and the masked notice.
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
        val notices: List<Held>,
    )

    /** A notice's real text, sealed, and when it was posted. [saved]: a built-in parser already queued its expense. */
    data class Held(val sealed: String, val at: Instant, val saved: Boolean)

    fun templates(packageName: String): List<Template> {
        val list = JSONArray(preferences.getString(TEMPLATES + packageName, "[]"))
        return (0 until list.length()).map { list.getJSONObject(it) }.map { Template(it.getString("pattern"), it.getString("kind")) }
    }

    fun addTemplate(packageName: String, template: Template) {
        val list = templates(packageName).filter { it.pattern != template.pattern } + template
        val json = JSONArray(list.map { JSONObject().put("pattern", it.pattern).put("kind", it.kind) })
        preferences.edit().putString(TEMPLATES + packageName, json.toString()).commit()
    }

    fun removeTemplate(packageName: String, template: Template) {
        val list = templates(packageName) - template
        val json = JSONArray(list.map { JSONObject().put("pattern", it.pattern).put("kind", it.kind) })
        preferences.edit().putString(TEMPLATES + packageName, json.toString()).commit()
    }

    /** Everything here belongs to one account: it goes with it. */
    fun clear() {
        preferences.edit().clear().commit()
    }

    /** A notice Wambi read: [sent] when [text] left the phone (then it is the masked one). */
    data class Logged(val packageName: String, val text: String, val at: Instant, val sent: Boolean)

    /** The log, newest first. */
    fun log(): List<Logged> = entries().asReversed().mapNotNull { item ->
        sealer.open(item.getString("sealed"))?.let {
            Logged(item.getString("package"), it, Instant.ofEpochMilli(item.getLong("at")), item.getBoolean("sent"))
        }
    }

    /** Logs [notice] as not having left the phone, and answers when. */
    fun logKept(packageName: String, shape: String, notice: String): Instant {
        val at = now()
        writeLog(entries() + entry(packageName, shape, notice, sent = false, at))
        return at
    }

    /** The notice that waited goes out as [Pending.masked]: its entry says so, once per wait. */
    fun logSent(pending: Pending) {
        val all = entries()
        fun JSONObject.isOf(sent: Boolean) = getString("shape") == pending.shape && getBoolean("sent") == sent
        if (all.any { it.isOf(sent = true) && it.getLong("at") >= pending.since.toEpochMilli() }) return
        val kept = all.firstOrNull { it.isOf(sent = false) && it.getLong("at") >= pending.since.toEpochMilli() }
        writeLog(all.filter { it !== kept } + entry(pending.packageName, pending.shape, pending.masked, sent = true, now()))
    }

    private fun entry(packageName: String, shape: String, text: String, sent: Boolean, at: Instant) = JSONObject()
        .put("package", packageName).put("shape", shape).put("sealed", sealer.seal(text))
        .put("at", at.toEpochMilli()).put("sent", sent)

    private fun entries(): List<JSONObject> {
        val list = JSONArray(preferences.getString(LOG, "[]"))
        val oldest = now().minus(LOG_FOR).toEpochMilli()
        return (0 until list.length()).map { list.getJSONObject(it) }.filter { it.getLong("at") >= oldest }
    }

    private fun writeLog(entries: List<JSONObject>) {
        preferences.edit().putString(LOG, JSONArray(entries.takeLast(LOG_MAX)).toString()).commit()
    }

    fun shape(packageName: String, masked: String): String =
        MessageDigest.getInstance("SHA-256").digest("$packageName\n$masked".toByteArray()).joinToString("") { "%02x".format(it) }

    fun isBlocked(shape: String): Boolean =
        preferences.getLong(PAUSED + shape, 0) > now().toEpochMilli()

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

    /**
     * Keeps [notice] until its template comes; false when too many of its app wait already. The wait
     * starts at [since], when it was logged: [logSent] finds its entry from there on.
     */
    fun hold(packageName: String, masked: String, notice: String, postedAt: Instant, saved: Boolean, since: Instant): Boolean {
        val all = pending()
        if (all.filter { it.packageName == packageName }.sumOf { it.notices.size } >= MAX_PER_APP) return false
        val shape = shape(packageName, masked)
        val held = Held(sealer.seal(notice), postedAt, saved)
        val found = all.firstOrNull { it.shape == shape }
        write(
            if (found == null) {
                all + Pending(shape, packageName, masked, since, listOf(held))
            } else {
                all.map { if (it.shape == shape) it.copy(notices = it.notices + held) else it }
            },
        )
        return true
    }

    /** The real notices of [pending], opened; one that cannot be opened is left out. */
    fun open(pending: Pending): List<Pair<String, Held>> =
        pending.notices.mapNotNull { held -> sealer.open(held.sealed)?.let { it to held } }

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
                    .map { Held(it.getString("sealed"), Instant.ofEpochMilli(it.getLong("at")), it.optBoolean("saved")) },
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
                    .put("notices", JSONArray(item.notices.map { JSONObject().put("sealed", it.sealed).put("at", it.at.toEpochMilli()).put("saved", it.saved) }))
            },
        )
        preferences.edit().putString(PENDING, json.toString()).commit()
    }

    companion object {
        /** Persistent name: never renamed. */
        internal const val FILE = "wambito.capture.learn"
        private const val TEMPLATES = "templates:"
        private const val PENDING = "pending"
        private const val LOG = "log"
        private const val LOG_MAX = 100
        private const val PAUSED = "paused:"
        private const val MAX_PER_APP = 20
        private val WAIT: Duration = Duration.ofHours(24)
        private val LOG_FOR: Duration = Duration.ofDays(7)
    }
}

/**
 * Steps 3 and 4 of spec 5.3: the person's templates, else the masked notice goes out to learn one.
 * The listener and the learn jobs run on different threads: each step holds the lock, so no notice
 * is held after its template came, or dropped unread.
 */
object Learning {
    /** The account reads with templates, or not: then nothing learned or logged stays. */
    fun configure(context: Context, on: Boolean, pulled: List<PulledTemplate>) = synchronized(this) {
        CaptureSettings(context).templates = on
        val store = LearnStore(context)
        if (on) pulled.forEach { store.removeTemplate(it.packageName, Template(it.pattern, it.kind)) } else store.clear()
    }

    fun log(context: Context): List<LearnStore.Logged> = synchronized(this) { LearnStore(context).log() }

    /** [saved]: a built-in parser read it and its expense is queued; only its template is missing. */
    fun handle(context: Context, packageName: String, title: String?, text: String?, postedAt: Instant, saved: Boolean = false) {
        val notice = Template.notice(title, text).takeIf { it.isNotEmpty() } ?: return
        synchronized(this) {
            val store = LearnStore(context)
            val masked = Masking.mask(notice)
            val shape = store.shape(packageName, masked)
            val loggedAt = store.logKept(packageName, shape, notice)
            val read = read(store.templates(packageName), notice, postedAt, packageName, label(context, packageName))
            if (read != null) {
                if (read is Template.Read.Capture && !saved) queue(context, read.capture)
                return
            }
            if (!store.isBlocked(shape) && store.hold(packageName, masked, notice, postedAt, saved, loggedAt)) enqueueLearn(context, shape)
        }
    }

    /** The masked notice of [shape] goes out now. */
    fun sending(context: Context, pending: LearnStore.Pending) = synchronized(this) { LearnStore(context).logSent(pending) }

    /** The server has no template for [shape]: what waited goes, and the shape rests 24 h. */
    fun failed(context: Context, shape: String) = synchronized(this) {
        LearnStore(context).apply { drop(shape) }.pause(shape)
    }

    /**
     * [template] came back for [shape]: it is kept only if it passes the check, matches the masked
     * notice and reads the waiting ones (5.5); then what waited is read. Else the shape rests 24 h.
     */
    fun learned(context: Context, shape: String, template: Template) = synchronized(this) {
        val store = LearnStore(context)
        val pending = store.pending(shape) ?: return
        val app = label(context, pending.packageName)
        val reads = store.open(pending).map { (notice, held) ->
            val read = template.read(notice, held.at, CaptureSource.appWire(pending.packageName), app)
            // What a parser saved checks the template: it must read the same money.
            (if (held.saved && !sameMoney(read, notice, pending.packageName)) null else read) to held.saved
        }
        val fits = Template.problem(template.pattern, template.kind) == null && template.matches(pending.masked)
        if (!fits || reads.any { (read, _) -> read == null || read == Template.Read.Unreadable }) {
            failed(context, shape)
            return
        }
        store.drop(shape)
        store.addTemplate(pending.packageName, template)
        reads.forEach { (read, saved) -> if (read is Template.Read.Capture && !saved) queue(context, read.capture) }
    }

    private fun sameMoney(read: Template.Read?, notice: String, packageName: String): Boolean {
        val parsed = CaptureSource.forPackage(packageName)
            ?.let { BankParsers.parse(it, notice.substringBefore('\n'), notice.substringAfter('\n', ""), Instant.EPOCH) }
        val money = (read as? Template.Read.Capture)?.capture ?: return false
        return parsed != null && money.kind == parsed.kind && money.amountCents == parsed.amountCents && money.currency == parsed.currency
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

    /** Asks the server for a template once there is a network. One job per shape. */
    fun enqueueLearn(context: Context, shape: String) {
        val request = OneTimeWorkRequestBuilder<LearnWorker>()
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 10, TimeUnit.SECONDS)
            .setInputData(workDataOf(LearnWorker.SHAPE to shape))
            .build()
        WorkManager.getInstance(context).enqueueUniqueWork(LEARN + shape, ExistingWorkPolicy.KEEP, request)
    }

    /** Persistent prefix of the learn jobs' unique names. */
    private const val LEARN = "wambito.capture.learn."
}

/**
 * `POST /v1/capture-templates/learn` with the masked notice. Only the masked text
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
        val answer = withContext(Dispatchers.IO) {
            dependencies.api.learn(server, token, pending.packageName, pending.masked) { Learning.sending(context, pending) }
        }
        return when (answer) {
            is ApiResult.Ok -> {
                Learning.learned(context, shape, answer.value)
                Result.success()
            }
            ApiResult.Rejected -> {
                Learning.failed(context, shape)
                Result.success()
            }
            ApiResult.Unauthorized -> Result.success()
            // Waits for the server: the notice expires at 24 h, and the try after that ends the job.
            ApiResult.Failed -> Result.retry()
        }
    }

    companion object {
        const val SHAPE = "shape"
    }
}
