package com.wambito.app.capture

import android.content.Context

/**
 * The sources the person turned on, by their wire name, and the other apps they added, by package
 * name (read by templates), in the prefs file `wambito.capture.sources`.
 */
class CaptureSettings(context: Context) {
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

    /**
     * Whether the signed-in account learns templates for what the parsers do not read, and for other
     * apps (`GET /v1/me` `captureTemplates`, told by lib/vault/encryption_mode.dart).
     * False, and signed out: the built-in banks with their parsers, and no other app.
     */
    var templates: Boolean
        get() = preferences.getBoolean(TEMPLATES, false)
        set(value) {
            preferences.edit().putBoolean(TEMPLATES, value).commit()
        }

    companion object {
        /** Persistent name: never renamed. */
        internal const val FILE = "wambito.capture.sources"
        private const val ENABLED = "enabled"
        private const val APPS = "apps"
        private const val PAUSED = "paused"
        private const val HIDDEN = "hidden"
        private const val TEMPLATES = "templates"
    }
}
