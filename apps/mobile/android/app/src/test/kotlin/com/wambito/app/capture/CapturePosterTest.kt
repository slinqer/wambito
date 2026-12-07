package com.wambito.app.capture

import com.wambito.app.account.AccountMode
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.wambito.app.launch.LaunchLinks
import com.wambito.app.notices.NoticeSettings
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf

@RunWith(RobolectricTestRunner::class)
class CapturePosterTest {
    private val context: Context = ApplicationProvider.getApplicationContext()
    private val manager = context.getSystemService(NotificationManager::class.java)

    @Before
    fun setUp() {
        NoticeSettings(context).language = "es"
    }

    @After
    fun tearDown() {
        manager.cancelAll()
        NoticeSettings(context).clear()
        AccountMode(context).value = null
    }

    private fun answer(id: String, merchant: String = "Mercadona", merged: Boolean = false) =
        CaptureAnswer(merged, id, -1250, "EUR", merchant, "Supermercado", false)

    private fun active() = manager.activeNotifications.filter { it.notification.group == CapturePoster.GROUP }

    private fun isSummary(n: Notification) = n.flags and Notification.FLAG_GROUP_SUMMARY != 0

    private fun children() = active().filter { !isSummary(it.notification) }

    @Test
    fun `the same transaction gets the same notification id`() {
        assertEquals(CapturePoster.notificationId("t-1"), CapturePoster.notificationId("t-1"))
        assertTrue(CapturePoster.notificationId("t-1") != CapturePoster.notificationId("t-2"))
        assertTrue(CapturePoster.notificationId("any") >= 0)
    }

    @Test
    fun `a capture is a silent notification with Bien and Cambiar`() {
        CapturePoster.show(context, answer("t-1"))

        val shown = children().single().notification
        assertEquals("wambito.capture", shown.channelId)
        assertEquals(
            "Anoté −12,50 € en Mercadona · Supermercado, ¿bien?",
            shown.extras.getString(Notification.EXTRA_TEXT),
        )
        assertEquals(listOf("Bien", "Cambiar"), shown.actions.map { it.title.toString() })
        val channel = manager.getNotificationChannel("wambito.capture")
        assertEquals(NotificationManager.IMPORTANCE_LOW, channel.importance)
    }

    @Test
    fun `Bien is an immutable broadcast to the receiver and Cambiar opens the review link`() {
        CapturePoster.show(context, answer("t-1"))
        val shown = children().single().notification

        val bien = shadowOf(shown.actions[0].actionIntent)
        assertTrue(bien.isBroadcast)
        assertEquals(ConfirmReceiver::class.java.name, bien.savedIntents.single().component?.className)
        assertEquals("t-1", bien.savedIntents.single().getStringExtra(ConfirmReceiver.EXTRA_ID))
        assertTrue(bien.flags and PendingIntent.FLAG_IMMUTABLE != 0)

        val cambiar = shadowOf(shown.actions[1].actionIntent)
        assertTrue(cambiar.isActivity)
        assertEquals("wambito://review/t-1", cambiar.savedIntents.single().dataString)
        assertEquals(LaunchLinks.ALIAS, cambiar.savedIntents.single().component?.className)
        assertTrue(cambiar.flags and PendingIntent.FLAG_IMMUTABLE != 0)
    }

    @Test
    fun `a merged answer updates the same notification, not adds`() {
        CapturePoster.show(context, answer("t-1"))
        CapturePoster.show(context, answer("t-1", merged = true))
        assertEquals(1, children().size)
    }

    @Test
    fun `two or more captures get one summary, and it goes when one is left`() {
        CapturePoster.show(context, answer("t-1"))
        assertEquals(1, active().size)

        CapturePoster.show(context, answer("t-2", "Café"))
        CapturePoster.show(context, answer("t-3", "Pan"))
        val summary = active().single { isSummary(it.notification) }
        assertEquals("3 gastos por revisar", summary.notification.extras.getString(Notification.EXTRA_TEXT))

        CapturePoster.dismiss(context, "t-2")
        CapturePoster.dismiss(context, "t-3")
        assertEquals(listOf(CapturePoster.notificationId("t-1")), active().map { it.id })
    }

    @Test
    fun `Wambi signs the notification`() {
        CapturePoster.show(context, answer("t-1"))
        val shown = children().single().notification
        assertEquals("Wambi", shown.extras.getString(Notification.EXTRA_TITLE))
    }

    @Test
    fun `dismissing several takes each one away, and the summary with them`() {
        CapturePoster.show(context, answer("t-1"))
        CapturePoster.show(context, answer("t-2", "Café"))
        CapturePoster.show(context, answer("t-3", "Pan"))

        CapturePoster.dismissAll(context, listOf("t-1", "t-3", "unknown"))

        assertEquals(listOf(CapturePoster.notificationId("t-2")), active().map { it.id })
    }

    @Test
    fun `keepOnly takes away the captures no longer waiting, posted before the list was read`() {
        CapturePoster.show(context, answer("t-1"))
        CapturePoster.show(context, answer("t-2", "Café"))
        CapturePoster.show(context, answer("t-3", "Pan"))

        CapturePoster.keepOnly(context, listOf("t-2"), before = Long.MAX_VALUE)

        assertEquals(listOf(CapturePoster.notificationId("t-2")), active().map { it.id })
    }

    @Test
    fun `keepOnly leaves a capture posted after the list was read`() {
        CapturePoster.show(context, answer("t-1"))

        CapturePoster.keepOnly(context, emptyList(), before = 0)

        assertEquals(listOf(CapturePoster.notificationId("t-1")), children().map { it.id })
    }

    @Test
    fun `keepOnly leaves the sign-in notice`() {
        CapturePoster.signInNeeded(context, 1)

        CapturePoster.keepOnly(context, emptyList(), before = Long.MAX_VALUE)

        assertEquals(1, manager.activeNotifications.size)
    }

    @Test
    fun `the sign-in notice says how many wait and opens the app`() {
        CapturePoster.signInNeeded(context, 2)
        val posted = manager.activeNotifications.single().notification
        assertEquals("Inicia sesión para guardar 2 gastos detectados", posted.extras.getString(Notification.EXTRA_TEXT))
        assertEquals(0, posted.actions?.size ?: 0)
    }

    @Test
    fun `with notifications disabled nothing is posted and nothing breaks`() {
        shadowOf(manager).setNotificationsEnabled(false)
        CapturePoster.show(context, answer("t-1"))
        assertTrue(manager.activeNotifications.isEmpty())
    }

    private fun encrypted() {
        AccountMode(context).value = AccountMode.PREVIEW
    }

    private fun removedShown() = manager.activeNotifications.filter { it.tag == CapturePoster.REMOVED_TAG }

    @Test
    fun `on an encrypted account a capture also has Eliminar, a broadcast with both texts`() {
        encrypted()
        CapturePoster.show(context, answer("t-1"))
        val shown = children().single().notification

        assertEquals(listOf("Bien", "Cambiar", "Eliminar"), shown.actions.map { it.title.toString() })
        val eliminar = shadowOf(shown.actions[2].actionIntent)
        assertTrue(eliminar.isBroadcast)
        assertTrue(eliminar.flags and PendingIntent.FLAG_IMMUTABLE != 0)
        val intent = eliminar.savedIntents.single()
        assertEquals(RemoveReceiver::class.java.name, intent.component?.className)
        assertEquals(RemoveReceiver.ACTION_DELETE, intent.action)
        assertEquals("t-1", intent.getStringExtra(RemoveReceiver.EXTRA_ID))
        assertEquals("Quitado: −12,50 € en Mercadona", intent.getStringExtra(RemoveReceiver.EXTRA_REMOVED))
        assertEquals("Anoté −12,50 € en Mercadona · Supermercado, ¿bien?", intent.getStringExtra(RemoveReceiver.EXTRA_NOTED))
    }

    @Test
    fun `showRemoved puts Quitado with Deshacer in place of the capture, outside the group`() {
        encrypted()
        CapturePoster.show(context, answer("t-1"))
        CapturePoster.showRemoved(context, "t-1", "Quitado: −12,50 € en Mercadona", "Anoté …, ¿bien?")

        assertTrue(children().isEmpty())
        val removed = removedShown().single()
        assertEquals(CapturePoster.notificationId("t-1"), removed.id)
        assertEquals(null, removed.notification.group)
        assertEquals(0, removed.notification.flags and Notification.FLAG_AUTO_CANCEL)
        assertEquals("Quitado: −12,50 € en Mercadona", removed.notification.extras.getString(Notification.EXTRA_TEXT))
        assertEquals(listOf("Deshacer"), removed.notification.actions.map { it.title.toString() })
        val undo = shadowOf(removed.notification.actions[0].actionIntent).savedIntents.single()
        assertEquals(RemoveReceiver.ACTION_UNDO, undo.action)
        assertEquals("t-1", undo.getStringExtra(RemoveReceiver.EXTRA_ID))
        assertEquals("Anoté …, ¿bien?", undo.getStringExtra(RemoveReceiver.EXTRA_NOTED))
        assertEquals("Quitado: −12,50 € en Mercadona", undo.getStringExtra(RemoveReceiver.EXTRA_REMOVED))
    }

    @Test
    fun `keepOnly leaves the Quitado notice`() {
        CapturePoster.showRemoved(context, "t-1", "Quitado: x", "Anoté x")
        CapturePoster.keepOnly(context, emptyList(), before = Long.MAX_VALUE)
        assertEquals(1, removedShown().size)
    }

    @Test
    fun `showNoted takes Quitado away and puts the capture back with its three buttons`() {
        encrypted()
        CapturePoster.showRemoved(context, "t-1", "Quitado: x", "Anoté x, ¿bien?")
        CapturePoster.showNoted(context, "t-1", "Anoté x, ¿bien?", "Quitado: x")

        assertTrue(removedShown().isEmpty())
        val back = children().single()
        assertEquals(CapturePoster.notificationId("t-1"), back.id)
        assertEquals("Anoté x, ¿bien?", back.notification.extras.getString(Notification.EXTRA_TEXT))
        assertEquals(listOf("Bien", "Cambiar", "Eliminar"), back.notification.actions.map { it.title.toString() })
    }
}
