import Foundation
import UserNotifications
import WambitoNative

/// The silent "Anoté −$18.000 en Juan Valdez · Café, ¿bien?" per saved payment (spec 2026-11-22,
/// section 3.3), the twin of Android's CapturePoster: category `wambito.capture` with **Bien**
/// (confirms in the background) and **Cambiar** (opens `wambito://review/<id>`). One notification per
/// transaction (`CaptureAnswer.noticeId`), so a merged answer replaces it. **Eliminar** deletes it in
/// the background and turns the notification into "Quitado: …" with **Deshacer** (`removedCategory`,
/// id `removedId`, outside what `keepOnly` cleans); both texts travel in `userInfo`.
enum CaptureNotices {
  /// Persistent names: automations and pending notifications point at them.
  static let category = "wambito.capture"
  static let testCategory = "wambito.capture.test"
  static let confirmAction = "wambito.capture.ok"
  static let changeAction = "wambito.capture.change"
  static let deleteAction = "wambito.capture.delete"
  static let undoAction = "wambito.capture.undo"
  static let removedCategory = "wambito.capture.removed"

  /// The "Quitado" notice of [transactionId]: not under `wambito.capture.`, so `keepOnly` leaves it.
  static func removedId(_ transactionId: String) -> String { "wambito.removed.\(transactionId)" }

  /// The app's language (the notices' setting), else the phone's, else Spanish: words and money
  /// in the same one.
  private static var language: String {
    CaptureMoney.language(
      app: UserDefaults.standard.string(forKey: DueSettings.languageKey),
      phone: Locale.preferredLanguages.first.map { String($0.prefix(2)) })
  }

  /// The categories with their two buttons; called at launch (and again costs nothing).
  static func register(center: UNUserNotificationCenter = .current()) {
    let ok = UNNotificationAction(
      identifier: confirmAction, title: NoticePoster.text("capture_confirm", language: language),
      options: [])
    let change = UNNotificationAction(
      identifier: changeAction, title: NoticePoster.text("capture_change", language: language),
      options: [.foreground])
    let delete = UNNotificationAction(
      identifier: deleteAction, title: NoticePoster.text("capture_delete", language: language),
      options: [.destructive])
    let undo = UNNotificationAction(
      identifier: undoAction, title: NoticePoster.text("capture_undo", language: language),
      options: [])
    center.getNotificationCategories { existing in
      let mine: Set<String> = [category, testCategory, removedCategory]
      let others = existing.filter { !mine.contains($0.identifier) }
      center.setNotificationCategories(
        others.union([
          UNNotificationCategory(
            identifier: category, actions: [ok, change, delete], intentIdentifiers: []),
          UNNotificationCategory(identifier: removedCategory, actions: [undo], intentIdentifiers: []),
          UNNotificationCategory(identifier: testCategory, actions: [], intentIdentifiers: []),
        ]))
    }
  }

  /// A run's answers: one already confirmed goes away, the rest are posted.
  static func announce(_ answers: [CaptureAnswer], center: UNUserNotificationCenter = .current()) {
    var seen = Set<String>()
    for answer in answers where seen.insert(answer.id).inserted {
      if answer.merged && !answer.needsReview {
        center.removeDeliveredNotifications(withIdentifiers: [CaptureAnswer.noticeId(answer.id)])
      } else {
        post(answer, category: category, center: center)
      }
    }
  }

  /// "Probar": the notification a payment would bring, with the invented one Dart wrote in [body]
  /// (in the app's language); nothing is queued or saved, and it has no buttons.
  static func test(body: String, center: UNUserNotificationCenter = .current()) {
    post(id: "test", body: body, category: testCategory, center: center)
  }

  private static func post(
    _ answer: CaptureAnswer, category: String, center: UNUserNotificationCenter
  ) {
    let body = answer.noted(
      template: NoticePoster.text("capture_noted", language: language),
      fallbackTemplate: NoticePoster.text("capture_noted_fallback", language: language),
      language: language)
    let removed = answer.removed(
      template: NoticePoster.text("capture_removed", language: language), language: language)
    post(id: answer.id, body: body, removed: removed, category: category, center: center)
  }

  private static func post(
    id: String, body: String, removed: String = "", category: String,
    center: UNUserNotificationCenter
  ) {
    let content = UNMutableNotificationContent()
    content.title = NoticePoster.title
    content.body = body
    // Wallet already chimed: this one is silent.
    content.sound = nil
    if #available(iOS 15, *) { content.interruptionLevel = .passive }
    content.threadIdentifier = Self.category
    content.categoryIdentifier = category
    content.userInfo =
      category == testCategory
      ? [:] : ["link": "review/\(id)", "transactionId": id, "noted": body, "removed": removed]
    center.add(
      UNNotificationRequest(identifier: CaptureAnswer.noticeId(id), content: content, trigger: nil))
  }

  /// **Bien** on [transactionId]'s notification: confirm it at the next run, run now, and take the
  /// notification away once the run applied it. [done] is called when the work is over.
  static func confirm(
    _ transactionId: String, store: CaptureQueueStore = .standard(),
    center: UNUserNotificationCenter = .current(), done: @escaping () -> Void
  ) {
    store.addConfirm(transactionId)
    CaptureRun.send(store: store) { _ in
      if let owner = store.owner, !store.take(userId: owner).confirms.contains(transactionId) {
        center.removeDeliveredNotifications(withIdentifiers: [CaptureAnswer.noticeId(transactionId)])
      }
      done()
    }
  }

  /// **Eliminar** on [transactionId]'s notification: it becomes "Quitado: …" ([removed]) with
  /// **Deshacer**, and the next run deletes the movement. [done] is called when the work is over.
  static func delete(
    _ transactionId: String, removed: String, noted: String,
    store: CaptureQueueStore = .standard(), center: UNUserNotificationCenter = .current(),
    done: @escaping () -> Void
  ) {
    center.removeDeliveredNotifications(withIdentifiers: [CaptureAnswer.noticeId(transactionId)])
    let content = UNMutableNotificationContent()
    content.title = NoticePoster.title
    content.body = removed
    content.sound = nil
    if #available(iOS 15, *) { content.interruptionLevel = .passive }
    content.threadIdentifier = category
    content.categoryIdentifier = removedCategory
    content.userInfo = ["transactionId": transactionId, "noted": noted, "removed": removed]
    center.add(
      UNNotificationRequest(identifier: removedId(transactionId), content: content, trigger: nil))
    store.addDelete(transactionId)
    CaptureRun.send(store: store) { _ in done() }
  }

  /// **Deshacer**: the capture notification comes back with [noted], a delete still waiting is taken
  /// out and a run restores the movement (a no-op when the delete never ran, but a run may hold it).
  static func undo(
    _ transactionId: String, noted: String, removed: String,
    store: CaptureQueueStore = .standard(), center: UNUserNotificationCenter = .current(),
    done: @escaping () -> Void
  ) {
    center.removeDeliveredNotifications(withIdentifiers: [removedId(transactionId)])
    post(id: transactionId, body: noted, removed: removed, category: category, center: center)
    store.addRestore(transactionId)
    CaptureRun.send(store: store) { _ in done() }
  }
}
