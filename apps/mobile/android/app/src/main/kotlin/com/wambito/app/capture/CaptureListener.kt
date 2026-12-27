package com.wambito.app.capture

import android.app.Notification
import android.content.Context
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import java.time.Instant

/**
 * Reads the notifications of the bank apps the person enabled. For an account without templates,
 * what a notification says never leaves this class except as a [ParsedCapture], and its text is
 * never stored. With them it goes to [Learning], which keeps it sealed and may send it masked.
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
        /** Whether [packageName] is an enabled built-in source or, with templates, an app added. */
        fun reads(context: Context, packageName: String): Boolean {
            val settings = CaptureSettings(context)
            val source = CaptureSource.forPackage(packageName)
            return if (source != null) {
                settings.isEnabled(source)
            } else {
                settings.templates && packageName in settings.apps() && packageName !in settings.paused()
            }
        }

        /** Queues what an enabled source's notification says and schedules its saving: on the server for
         * a `plain` account, in the vault through the headless engine for a `preview` one. */
        fun handle(context: Context, packageName: String, title: String?, text: String?, postedAt: Instant) {
            if (!reads(context, packageName)) return
            // A built-in parser first (5.3), so no bank read today is lost while its template is learned.
            val capture = CaptureSource.forPackage(packageName)?.let { BankParsers.parse(it, title, text, postedAt) }
            if (capture != null) {
                CaptureQueue(context).add(capture)
                CaptureScheduler.enqueueSend(context)
            }
            if (CaptureSettings(context).templates) {
                Learning.handle(context, packageName, title, text, postedAt, saved = capture != null)
            }
        }
    }
}
