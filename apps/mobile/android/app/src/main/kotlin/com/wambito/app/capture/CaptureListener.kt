package com.wambito.app.capture

import android.app.Notification
import android.content.Context
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.time.Instant

/**
 * Reads the notifications of the bank apps the person enabled. What a notification says never
 * leaves this class except as a [ParsedCapture]; its text is never stored or logged.
 */
class CaptureListener : NotificationListenerService() {
    override fun onNotificationPosted(sbn: StatusBarNotification) {
        val notification = sbn.notification ?: return
        if (notification.flags and (Notification.FLAG_GROUP_SUMMARY or Notification.FLAG_ONGOING_EVENT) != 0) return
        // Apps not chosen are dropped before any text is read.
        if (!reads(this, sbn.packageName)) return
        val extras = notification.extras
        val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString()
        val text = (extras.getCharSequence(Notification.EXTRA_BIG_TEXT) ?: extras.getCharSequence(Notification.EXTRA_TEXT))
            ?.toString()
        handle(this, sbn.packageName, title, text, Instant.ofEpochMilli(sbn.postTime))
    }

    companion object {
        /** Whether [packageName] is an enabled built-in source or an app the person added. */
        fun reads(context: Context, packageName: String): Boolean {
            val settings = CaptureSettings(context)
            val source = CaptureSource.forPackage(packageName)
            return if (source != null) {
                settings.isEnabled(source)
            } else {
                packageName in settings.apps() && packageName !in settings.paused()
            }
        }

        /** Queues what an enabled source's notification says and schedules its saving: on the server for
         * a `plain` account, in the vault through the headless engine for a `preview` one. */
        fun handle(context: Context, packageName: String, title: String?, text: String?, postedAt: Instant) {
            if (!reads(context, packageName)) return
            // A built-in parser first (5.3); what it does not read goes to the templates.
            val capture = if (CaptureSettings(context).templatesOnly) {
                null
            } else {
                CaptureSource.forPackage(packageName)?.let { BankParsers.parse(it, title, text, postedAt) }
            }
            if (capture == null) {
                Learning.handle(context, packageName, title, text, postedAt)
                return
            }
            CaptureQueue(context).add(capture)
            CaptureScheduler.enqueueSend(context)
        }
    }
}
