package com.wambito.app.capture

import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import androidx.core.graphics.drawable.toBitmap
import java.io.ByteArrayOutputStream
import io.flutter.plugin.common.BinaryMessenger
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodChannel

/**
 * The apps Wambi reads besides the built-in ones (lib/capture_auto/capture_apps.dart): the ones
 * added, the phone's launchable apps to add from, adding and removing. Android only: iOS cannot
 * read other apps' notifications. Names come from the phone (`PackageManager`).
 */
class CaptureAppsChannel(private val context: Context, messenger: BinaryMessenger) {
    private val channel = MethodChannel(messenger, NAME)

    init {
        channel.setMethodCallHandler(::handle)
    }

    private fun handle(call: MethodCall, result: MethodChannel.Result) {
        val settings = CaptureSettings(context)
        when (call.method) {
            "added" -> {
                val paused = settings.paused()
                result.success(settings.apps().map { app(it) + ("on" to (it !in paused)) }.sortedBy { (it["label"] as String).lowercase() })
            }
            "setOn" -> {
                val name = call.argument<String>("package")
                val on = call.argument<Boolean>("on")
                if (name == null || on == null || name !in settings.apps()) {
                    result.error("bad_args", "an added package and on are required", null)
                } else {
                    settings.setAppOn(name, on)
                    result.success(null)
                }
            }
            "icon" -> result.success(call.argument<String>("package")?.let(::icon))
            "templatesOnly" -> result.success(settings.templatesOnly)
            "setTemplatesOnly" -> {
                settings.templatesOnly = call.argument<Boolean>("on") == true
                result.success(null)
            }
            "installed" -> result.success(installed())
            "add", "remove" -> {
                val name = call.argument<String>("package")
                if (name == null || !CaptureSource.isPackageName(name)) {
                    result.error("bad_args", "package is required", null)
                } else {
                    if (call.method == "add") settings.addApp(name) else settings.removeApp(name)
                    result.success(null)
                }
            }
            // «Lo que Wambi aprendió», debug builds only (the app shows it with kDebugMode).
            "learned" -> {
                val store = LearnStore(context)
                result.success(
                    mapOf(
                        "templates" to store.learnedPackages().flatMap { name ->
                            store.templates(name).map { app(name) + mapOf("pattern" to it.pattern, "kind" to it.kind) }
                        },
                        "waiting" to store.pending().map { app(it.packageName) + mapOf("masked" to it.masked) },
                        "refused" to store.refusedCount(),
                    ),
                )
            }
            "forget" -> {
                val name = call.argument<String>("package")
                val pattern = call.argument<String>("pattern")
                if (name == null || pattern == null) {
                    result.error("bad_args", "package and pattern are required", null)
                } else {
                    LearnStore(context).removeTemplate(name, pattern)
                    result.success(null)
                }
            }
            else -> result.notImplemented()
        }
    }

    private fun app(packageName: String): Map<String, Any> =
        mapOf("package" to packageName, "label" to Learning.label(context, packageName))

    /** The app's own icon as a PNG, or null when it is not installed. */
    private fun icon(packageName: String): ByteArray? = try {
        val bitmap = context.packageManager.getApplicationIcon(packageName).toBitmap(ICON_PX, ICON_PX)
        ByteArrayOutputStream().also { bitmap.compress(Bitmap.CompressFormat.PNG, 100, it) }.toByteArray()
    } catch (_: PackageManager.NameNotFoundException) {
        null
    }

    /** Every launchable app but this one (`<queries>` in the manifest; never QUERY_ALL_PACKAGES). */
    private fun installed(): List<Map<String, Any>> {
        val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        return context.packageManager.queryIntentActivities(launcher, 0)
            .map { it.activityInfo.packageName }
            .filter { it != context.packageName && CaptureSource.isPackageName(it) }
            .distinct()
            .map { app(it) }
            .sortedBy { (it["label"] as String).lowercase() }
    }

    fun dispose() {
        channel.setMethodCallHandler(null)
    }

    companion object {
        const val NAME = "wambito/capture_apps"
        private const val ICON_PX = 96
    }
}
