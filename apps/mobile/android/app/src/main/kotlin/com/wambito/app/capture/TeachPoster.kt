package com.wambito.app.capture

import android.app.Notification
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.graphics.drawable.Icon
import com.wambito.app.R
import com.wambito.app.notices.NoticeText

/**
 * «¿Le enseñas a Wambi?» (spec 5.1 screen 8): a notice of an app Wambi cannot read yet, shown
 * exactly as it would leave the phone (masked), with «Enviar» and «No enviar». Nothing is sent
 * before «Enviar».
 */
internal object TeachPoster {
    private const val TAG = "wambito.capture.teach"

    fun id(shape: String): Int = shape.hashCode() and 0x7fffffff

    fun ask(context: Context, shape: String, app: String, masked: String) {
        val manager = CapturePoster.managerFor(context) ?: return
        val speaking = NoticeText.localized(context, CaptureText.languageOf(context))
        val question = speaking.getString(R.string.capture_teach_text, app)
        val body = question + "\n\n" + masked + "\n\n" + speaking.getString(R.string.capture_teach_note)
        val icon = Icon.createWithResource(context, R.drawable.ic_notice)
        fun action(label: Int, send: Boolean) = Notification.Action.Builder(
            icon,
            speaking.getString(label),
            PendingIntent.getBroadcast(
                context,
                id(shape) * 2 + if (send) 1 else 0,
                Intent(context, TeachReceiver::class.java)
                    .putExtra(TeachReceiver.SHAPE, shape)
                    .putExtra(TeachReceiver.SEND, send),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
            ),
        ).build()
        val notification = Notification.Builder(context, CapturePoster.CHANNEL)
            .setSmallIcon(R.drawable.ic_notice)
            .setContentTitle(speaking.getString(R.string.capture_teach_title))
            .setContentText(question)
            .setStyle(Notification.BigTextStyle().bigText(body))
            .setCategory(Notification.CATEGORY_STATUS)
            .setOnlyAlertOnce(true)
            .setAutoCancel(true)
            // shortcut: the actions only; tapping opens no sheet with «Anótalo tú» yet. Add the
            // Flutter sheet (plan 0.8) if the demo shows the notification is not enough.
            .addAction(action(R.string.capture_teach_send, send = true))
            .addAction(action(R.string.capture_teach_refuse, send = false))
            .build()
        manager.notify(TAG, id(shape), notification)
    }

    fun cancel(context: Context, shape: String) {
        context.getSystemService(android.app.NotificationManager::class.java)?.cancel(TAG, id(shape))
    }
}

/** The two answers. Not exported (AndroidManifest.xml): only the notification's PendingIntents reach it. */
class TeachReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val shape = intent.getStringExtra(SHAPE)?.takeIf { it.isNotEmpty() } ?: return
        answer(context, shape, intent.getBooleanExtra(SEND, false))
    }

    companion object {
        const val SHAPE = "shape"
        const val SEND = "send"

        fun answer(context: Context, shape: String, send: Boolean) {
            TeachPoster.cancel(context, shape)
            if (send) Learning.enqueueLearn(context, shape) else LearnStore(context).refuse(shape)
        }
    }
}
