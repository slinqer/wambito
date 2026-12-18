package com.wambito.app.capture

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import com.wambito.app.R
import com.wambito.app.account.AccountMode
import com.wambito.app.launch.LaunchLinks

/**
 * The silent notification of a detected transaction: "Anoté −12,50 € en Mercadona · Supermercado,
 * ¿bien?" with "Bien" (confirms without opening the app) and "Cambiar" (opens the review screen);
 * on an encrypted account also "Eliminar" (RemoveReceiver), which turns it into "Quitado: …" with
 * "Deshacer".
 * When notifications are not allowed (Android 13+ POST_NOTIFICATIONS, or the phone's switch) nothing
 * is posted: the capture is saved anyway and waits in the app.
 */
object CapturePoster : CaptureNotifier {
    /** Persistent name: never renamed. */
    const val CHANNEL = "wambito.capture"
    const val GROUP = "wambito.capture"

    private const val TAG = "wambito.capture"

    /** Persistent name: the tag of the "Quitado" notice, outside what [keepOnly] cleans. */
    const val REMOVED_TAG = "wambito.capture.removed"
    private const val SUMMARY_ID = -1701
    private const val SIGN_IN_ID = -1702

    /** Stable per transaction, so a merged answer updates the notification it already has. Never negative. */
    fun notificationId(transactionId: String): Int = transactionId.hashCode() and 0x7fffffff

    override fun show(context: Context, answer: CaptureAnswer) {
        val language = CaptureText.languageOf(context)
        post(context, answer.id, CaptureText.noted(context, answer, language), CaptureText.removed(context, answer, language))
    }

    /**
     * "Deshacer": the "Quitado" notice of [transactionId] goes and its capture notification comes
     * back with [noted] (and [removed] for its "Eliminar").
     */
    fun showNoted(context: Context, transactionId: String, noted: String, removed: String) {
        context.getSystemService(NotificationManager::class.java)?.cancel(REMOVED_TAG, notificationId(transactionId))
        post(context, transactionId, noted, removed)
    }

    /**
     * "Eliminar": the capture notification of [transactionId] is replaced by [removed] ("Quitado: …")
     * with "Deshacer". It is in no group, so the summary does not count it, has another tag, so
     * [keepOnly] leaves it, and stays until swiped away.
     */
    fun showRemoved(context: Context, transactionId: String, removed: String, noted: String) {
        val manager = managerFor(context) ?: return
        val language = CaptureText.languageOf(context)
        val id = notificationId(transactionId)
        manager.cancel(TAG, id)
        val icon = android.graphics.drawable.Icon.createWithResource(context, R.drawable.ic_notice)
        val undo = removeIntent(context, id, RemoveReceiver.ACTION_UNDO, transactionId, removed, noted)
        val notification = Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notice)
            .setContentTitle(context.getString(R.string.notice_title))
            .setContentText(removed)
            .setCategory(Notification.CATEGORY_STATUS)
            .setOnlyAlertOnce(true)
            .addAction(Notification.Action.Builder(icon, CaptureText.undoLabel(context, language), undo).build())
            .build()
        manager.notify(REMOVED_TAG, id, notification)
        refreshSummary(context, manager)
    }

    private fun removeIntent(
        context: Context,
        id: Int,
        action: String,
        transactionId: String,
        removed: String,
        noted: String,
    ): PendingIntent = PendingIntent.getBroadcast(
        context,
        id,
        Intent(context, RemoveReceiver::class.java).setAction(action)
            .putExtra(RemoveReceiver.EXTRA_ID, transactionId)
            .putExtra(RemoveReceiver.EXTRA_REMOVED, removed)
            .putExtra(RemoveReceiver.EXTRA_NOTED, noted),
        PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

    private fun post(context: Context, transactionId: String, text: String, removed: String) {
        val manager = managerFor(context) ?: return
        val language = CaptureText.languageOf(context)
        val id = notificationId(transactionId)
        val review = PendingIntent.getActivity(
            context,
            id,
            LaunchLinks.intent(context, LaunchLinks.review(transactionId)),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val confirm = PendingIntent.getBroadcast(
            context,
            id,
            Intent(context, ConfirmReceiver::class.java).putExtra(ConfirmReceiver.EXTRA_ID, transactionId),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val icon = android.graphics.drawable.Icon.createWithResource(context, R.drawable.ic_notice)
        val builder = Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notice)
            .setContentTitle(context.getString(R.string.notice_title))
            .setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text))
            .setCategory(Notification.CATEGORY_STATUS)
            .setGroup(GROUP)
            .setContentIntent(review)
            .setOnlyAlertOnce(true)
            .setAutoCancel(true)
            .addAction(Notification.Action.Builder(icon, CaptureText.confirmLabel(context, language), confirm).build())
            .addAction(Notification.Action.Builder(icon, CaptureText.changeLabel(context, language), review).build())
        // Deleting goes through the vault: only an encrypted account has it.
        if (AccountMode(context).isPreview()) {
            val delete = removeIntent(context, id, RemoveReceiver.ACTION_DELETE, transactionId, removed, text)
            builder.addAction(Notification.Action.Builder(icon, CaptureText.deleteLabel(context, language), delete).build())
        }
        manager.notify(TAG, id, builder.build())
        refreshSummary(context, manager)
    }

    override fun signInNeeded(context: Context, count: Int) {
        if (count <= 0) return
        val manager = managerFor(context) ?: return
        val language = CaptureText.languageOf(context)
        val text = CaptureText.signInNeeded(context, count, language)
        val open = PendingIntent.getActivity(
            context,
            SIGN_IN_ID,
            LaunchLinks.intent(context, LaunchLinks.HOME),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val notification = Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notice)
            .setContentTitle(context.getString(R.string.notice_title))
            .setContentText(text)
            .setStyle(Notification.BigTextStyle().bigText(text))
            .setCategory(Notification.CATEGORY_STATUS)
            .setContentIntent(open)
            .setOnlyAlertOnce(true)
            .setAutoCancel(true)
            .build()
        manager.notify(TAG, SIGN_IN_ID, notification)
    }

    /** Removes the notification of [transactionId] (confirmed), and the summary if one is left alone. */
    override fun dismiss(context: Context, transactionId: String) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        manager.cancel(TAG, notificationId(transactionId))
        refreshSummary(context, manager)
    }

    /** Removes the notifications of [transactionIds] (confirmed in the app), and the summary if one is left alone. */
    fun dismissAll(context: Context, transactionIds: List<String>) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        for (id in transactionIds) manager.cancel(TAG, notificationId(id))
        refreshSummary(context, manager)
    }

    /**
     * [waiting] is every transaction still to review, as the app read it at [before] (epoch ms):
     * the capture notifications of any other one were answered somewhere else (in the app, on the
     * web, through an assistant) and go. One posted at or after [before] may be newer than the
     * list, so it stays. The sign-in notice and the summary are not captures and are left to
     * [refreshSummary].
     */
    fun keepOnly(context: Context, waiting: List<String>, before: Long) {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return
        val keep = waiting.map(::notificationId).toSet()
        for (shown in manager.activeNotifications) {
            val isCapture = shown.tag == TAG && shown.id >= 0 && shown.notification.group == GROUP &&
                shown.notification.flags and Notification.FLAG_GROUP_SUMMARY == 0
            if (isCapture && shown.id !in keep && shown.postTime < before) manager.cancel(TAG, shown.id)
        }
        refreshSummary(context, manager)
    }

    /** Posts the group's summary when two or more captures wait, and takes it away otherwise. */
    private fun refreshSummary(context: Context, manager: NotificationManager) {
        val count = manager.activeNotifications.count {
            it.notification.group == GROUP && it.notification.flags and Notification.FLAG_GROUP_SUMMARY == 0
        }
        if (count < 2) {
            manager.cancel(TAG, SUMMARY_ID)
            return
        }
        val text = CaptureText.summary(context, count, CaptureText.languageOf(context))
        val summary = Notification.Builder(context, CHANNEL)
            .setSmallIcon(R.drawable.ic_notice)
            .setContentTitle(context.getString(R.string.notice_title))
            .setContentText(text)
            .setCategory(Notification.CATEGORY_STATUS)
            .setGroup(GROUP)
            .setGroupSummary(true)
            .setOnlyAlertOnce(true)
            .setAutoCancel(true)
            .build()
        manager.notify(TAG, SUMMARY_ID, summary)
    }

    /** The manager with the channel created, or null when notifications are not allowed. */
    internal fun managerFor(context: Context): NotificationManager? {
        val manager = context.getSystemService(NotificationManager::class.java) ?: return null
        if (!manager.areNotificationsEnabled()) return null
        ensureChannel(context, manager)
        return manager
    }

    /** Creates the channel, or renames it for the phone's language; the person's own settings stay. */
    private fun ensureChannel(context: Context, manager: NotificationManager) {
        val language = CaptureText.languageOf(context)
        manager.createNotificationChannel(
            NotificationChannel(CHANNEL, CaptureText.channelName(context, language), NotificationManager.IMPORTANCE_LOW)
                .apply { description = CaptureText.channelDescription(context, language) },
        )
    }
}
