package com.wambito.app.capture

import android.content.Context

/**
 * The sources the person turned on, by their wire name, and the other apps they added, by package
 * name (read by templates), in the prefs file `wambito.capture.sources`.
 */
class CaptureSettings(context: Context) {
    private val packageName = context.packageName
    private val preferences = context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    fun enabled(): Set<CaptureSource> =
        (preferences.getStringSet(ENABLED, null) ?: emptySet()).mapNotNull { CaptureSource.forWire(it) }.toSet()

    fun isEnabled(source: CaptureSource): Boolean = source in enabled()

    fun setEnabled(source: CaptureSource, enabled: Boolean) {
        val wires = enabled().map { it.wire }.toMutableSet()
        if (enabled) wires.add(source.wire) else wires.remove(source.wire)
        preferences.edit().putStringSet(ENABLED, wires).commit()
    }

    fun apps(): Set<String> = preferences.getStringSet(APPS, null)?.toSet() ?: emptySet()

    fun addApp(packageName: String) {
        require(CaptureSource.isPackageName(packageName))
        preferences.edit().putStringSet(APPS, apps() + packageName).commit()
    }

    fun removeApp(packageName: String) {
        preferences.edit().putStringSet(APPS, apps() - packageName).putStringSet(PAUSED, paused() - packageName).commit()
    }

    /** The banks listed from the start that the person removed from the list ("Agregar" brings them
     * back). */
    fun hidden(): Set<String> = preferences.getStringSet(HIDDEN, null)?.toSet() ?: emptySet()

    fun setHidden(packageName: String, hidden: Boolean) {
        val set = if (hidden) hidden() + packageName else hidden() - packageName
        preferences.edit().putStringSet(HIDDEN, set).commit()
    }

    /** The added apps switched off: kept in the list, not read. */
    fun paused(): Set<String> = preferences.getStringSet(PAUSED, null)?.toSet() ?: emptySet()

    fun setAppOn(packageName: String, on: Boolean) {
        val paused = if (on) paused() - packageName else paused() + packageName
        preferences.edit().putStringSet(PAUSED, paused).commit()
    }

    /** The built-in banks read with templates too, not with their parsers: on in the developer's
     * side-by-side app (`.dev`, docs/mobile/setup.md), to try the templates on real notices. */
    var templatesOnly: Boolean
        get() = preferences.getBoolean(TEMPLATES_ONLY, templatesOnlyByDefault(packageName))
        set(value) {
            preferences.edit().putBoolean(TEMPLATES_ONLY, value).commit()
        }

    companion object {
        /** Persistent name: never renamed. */
        internal const val FILE = "wambito.capture.sources"
        private const val ENABLED = "enabled"
        private const val APPS = "apps"
        private const val PAUSED = "paused"
        private const val HIDDEN = "hidden"
        private const val TEMPLATES_ONLY = "templatesOnly"

        // shortcut: the dev app only; a release reads the built-in banks with their parsers until the
        // shared templates replace them (spec 2026-12-07, phase 3).
        internal fun templatesOnlyByDefault(packageName: String) = packageName.endsWith(".dev")
    }
}
