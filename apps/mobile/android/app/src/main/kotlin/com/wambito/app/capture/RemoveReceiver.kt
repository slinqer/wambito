package com.wambito.app.capture

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * "Eliminar" and "Deshacer" on a capture notification, without opening the app. Not exported
 * (AndroidManifest.xml): only the notification's own PendingIntents reach it.
 *
 *  * [ACTION_DELETE]: the id joins the queue's deletes, the notification turns into "Quitado: …"
 *    with "Deshacer", and a run deletes it in the vault.
 *  * [ACTION_UNDO]: the capture notification comes back, a delete still waiting is taken out and a
 *    run restores the movement (a no-op when the delete never ran, but a run may hold it).
 *
 * Both texts travel in the intents, so neither needs the vault to be read.
 */
class RemoveReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getStringExtra(EXTRA_ID)?.takeIf { it.isNotEmpty() } ?: return
        val removed = intent.getStringExtra(EXTRA_REMOVED).orEmpty()
        val noted = intent.getStringExtra(EXTRA_NOTED).orEmpty()
        when (intent.action) {
            ACTION_DELETE -> {
                CaptureQueue(context).addDelete(id)
                CapturePoster.showRemoved(context, id, removed, noted)
                CaptureScheduler.enqueueEdit(context, id, EditCaptureWorker.DELETE)
            }
            ACTION_UNDO -> {
                CapturePoster.showNoted(context, id, noted, removed)
                CaptureQueue(context).addRestore(id)
                CaptureScheduler.enqueueEdit(context, id, EditCaptureWorker.RESTORE)
            }
        }
    }

    companion object {
        /** Persistent names: pending notifications hold them. */
        const val ACTION_DELETE = "com.wambito.app.capture.DELETE"
        const val ACTION_UNDO = "com.wambito.app.capture.UNDO"
        const val EXTRA_ID = "transactionId"
        const val EXTRA_REMOVED = "removedText"
        const val EXTRA_NOTED = "notedText"
    }
}
