package com.wambito.app.capture

/** The apps whose notifications become captures: [wire] is the API's `source`. */
enum class CaptureSource(val wire: String, val packageName: String) {
    REVOLUT("revolut", "com.revolut.revolut"),
    GOOGLE_WALLET("google_wallet", "com.google.android.apps.walletnfcrel"),
    ACTIVOBANK("activobank", "wit.android.bcpBankingApp.activoBank"),
    ;

    companion object {
        fun forPackage(name: String): CaptureSource? = entries.firstOrNull { it.packageName == name }

        fun forWire(wire: String): CaptureSource? = entries.firstOrNull { it.wire == wire }

        private const val APP = "app:"
        private val PACKAGE = Regex("[a-zA-Z0-9._]{1,200}")

        fun isPackageName(name: String): Boolean = PACKAGE.matches(name)

        /** The source of an app the person added, read by a template: `app:` and its package. */
        fun appWire(packageName: String): String = APP + packageName

        /** Whether [wire] is a built-in source's or a well-formed `app:` one. */
        fun isWire(wire: String): Boolean =
            forWire(wire) != null || (wire.startsWith(APP) && isPackageName(wire.removePrefix(APP)))
    }
}
