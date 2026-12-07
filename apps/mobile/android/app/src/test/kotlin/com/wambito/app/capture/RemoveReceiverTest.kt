package com.wambito.app.capture

import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import androidx.test.core.app.ApplicationProvider
import androidx.work.testing.WorkManagerTestInitHelper
import com.wambito.app.account.AccountMode
import com.wambito.app.notices.NoticeSettings
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner

@RunWith(RobolectricTestRunner::class)
class RemoveReceiverTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val manager = context.getSystemService(NotificationManager::class.java)
    private val queue = CaptureQueue(context)

    @Before
    fun setUp() {
        WorkManagerTestInitHelper.initializeTestWorkManager(context)
        NoticeSettings(context).language = "es"
        AccountMode(context).value = AccountMode.PREVIEW
        queue.adopt("user-1")
    }

    @After
    fun tearDown() {
        manager.cancelAll()
        NoticeSettings(context).clear()
        AccountMode(context).value = null
        queue.clear()
    }

    private fun tap(action: String) = RemoveReceiver().onReceive(
        context,
        Intent(context, RemoveReceiver::class.java).setAction(action)
            .putExtra(RemoveReceiver.EXTRA_ID, "t-1")
            .putExtra(RemoveReceiver.EXTRA_REMOVED, "Quitado: x")
            .putExtra(RemoveReceiver.EXTRA_NOTED, "Anoté x, ¿bien?"),
    )

    private fun texts() = manager.activeNotifications.map { it.tag to it.notification.extras.getString("android.text") }

    @Test
    fun `Eliminar queues the delete and shows Quitado`() {
        tap(RemoveReceiver.ACTION_DELETE)
        assertEquals(listOf("t-1"), queue.deletes())
        assertEquals(listOf(CapturePoster.REMOVED_TAG to "Quitado: x"), texts())
    }

    @Test
    fun `Deshacer before the delete ran takes it out, queues a restore and puts the capture back`() {
        tap(RemoveReceiver.ACTION_DELETE)
        tap(RemoveReceiver.ACTION_UNDO)
        assertTrue(queue.deletes().isEmpty())
        assertEquals(listOf("t-1"), queue.restores())
        assertEquals(listOf("wambito.capture" to "Anoté x, ¿bien?"), texts())
    }

    @Test
    fun `Deshacer after the delete ran queues a restore`() {
        tap(RemoveReceiver.ACTION_DELETE)
        queue.ack(emptyList(), emptyList(), deletes = listOf("t-1"))
        tap(RemoveReceiver.ACTION_UNDO)
        assertEquals(listOf("t-1"), queue.restores())
    }

    @Test
    fun `a tap with no id does nothing`() {
        RemoveReceiver().onReceive(context, Intent(context, RemoveReceiver::class.java).setAction(RemoveReceiver.ACTION_DELETE))
        assertTrue(queue.deletes().isEmpty())
        assertTrue(manager.activeNotifications.isEmpty())
    }
}
