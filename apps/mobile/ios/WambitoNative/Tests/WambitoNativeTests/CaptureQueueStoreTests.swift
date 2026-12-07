import XCTest

@testable import WambitoNative

final class CaptureQueueStoreTests: XCTestCase {
  private var file: URL!
  private let coffee = WalletPayment(cents: 1_800_000, currency: "COP", merchant: "Juan Valdez")
  private let at = Date(timeIntervalSince1970: 1_795_449_600.25)

  override func setUp() {
    file = FileManager.default.temporaryDirectory
      .appendingPathComponent("queue-\(UUID().uuidString)")
      .appendingPathComponent("wambito.capture.queue.json")
  }

  override func tearDown() {
    try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
  }

  private func store() -> CaptureQueueStore { CaptureQueueStore(file: file) }

  func testAnItemHasTheShapeDartReads() {
    let queue = store()
    queue.adopt(userId: "u1", from: nil)
    let key = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    let taken = queue.take(userId: "u1")
    XCTAssertEqual(taken.confirms, [])
    XCTAssertEqual(taken.captures.count, 1)
    let item = taken.captures[0]
    XCTAssertEqual(item["key"] as? String, key)
    XCTAssertEqual(item["kind"] as? String, "expense")
    XCTAssertEqual(item["amount"] as? Int, 1_800_000)
    XCTAssertEqual(item["currency"] as? String, "COP")
    XCTAssertEqual(item["merchant"] as? String, "Juan Valdez")
    XCTAssertEqual(item["capturedAt"] as? String, "2026-11-23T16:00:00.250Z")
    XCTAssertEqual(item["source"] as? String, "apple_wallet")
    XCTAssertNil(item["user"])
  }

  func testTakeLeavesTheQueueAsItIs() {
    let queue = store()
    queue.adopt(userId: "u1", from: nil)
    _ = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    _ = queue.take(userId: "u1")
    XCTAssertEqual(queue.take(userId: "u1").captures.count, 1)
  }

  func testTheQueueSurvivesARestart() {
    store().adopt(userId: "u1", from: nil)
    _ = store().add(coffee, capturedAt: at, source: "apple_wallet")
    XCTAssertEqual(store().take(userId: "u1").captures.count, 1)
  }

  func testAPaymentWithNoSessionGoesToTheNextSignIn() {
    let queue = store()
    _ = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    XCTAssertEqual(queue.take(userId: "u1").captures.count, 0)
    queue.adopt(userId: "u1", from: nil)
    XCTAssertEqual(queue.take(userId: "u1").captures.count, 1)
    XCTAssertFalse(queue.isEmpty(userId: "u1"))
  }

  func testAdoptKeepsOwnTakesFromAndDropsAnotherAccounts() {
    let queue = store()
    queue.adopt(userId: "guest", from: nil)
    let guests = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    queue.adopt(userId: "u1", from: "guest")
    let own = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    queue.adopt(userId: "u1", from: nil)
    let keys = queue.take(userId: "u1").captures.compactMap { $0["key"] as? String }
    XCTAssertEqual(keys, [guests, own])
    queue.adopt(userId: "u2", from: nil)
    XCTAssertTrue(queue.isEmpty(userId: "u2"))
    XCTAssertTrue(queue.isEmpty(userId: "u1"))
  }

  func testConfirmsStayOnlyForTheSameOwnerOrTheOneTakenFrom() {
    let queue = store()
    queue.adopt(userId: "guest", from: nil)
    queue.addConfirm("tx1")
    queue.addConfirm("tx1")
    queue.adopt(userId: "guest", from: nil)
    XCTAssertEqual(queue.take(userId: "guest").confirms, ["tx1"])
    queue.adopt(userId: "u1", from: "guest")
    XCTAssertEqual(queue.take(userId: "u1").confirms, ["tx1"])
    queue.adopt(userId: "u2", from: nil)
    XCTAssertEqual(queue.take(userId: "u2").confirms, [])
  }

  func testAckRemovesSavedItemsAndAppliedConfirms() {
    let queue = store()
    queue.adopt(userId: "u1", from: nil)
    let saved = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    let kept = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    queue.addConfirm("tx1")
    queue.addConfirm("tx2")
    queue.ack(keys: [saved], confirms: ["tx1"])
    let taken = queue.take(userId: "u1")
    XCTAssertEqual(taken.captures.compactMap { $0["key"] as? String }, [kept])
    XCTAssertEqual(taken.confirms, ["tx2"])
  }

  func testAnItemIsDroppedOnItsEighthRefusalNotBefore() {
    let queue = store()
    queue.adopt(userId: "u1", from: nil)
    let key = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    for _ in 1..<CaptureQueueStore.maxRefusals {
      XCTAssertEqual(queue.refuse(keys: [key], limit: CaptureQueueStore.maxRefusals), [])
    }
    XCTAssertEqual(queue.refuse(keys: [key], limit: CaptureQueueStore.maxRefusals), [key])
    XCTAssertTrue(queue.isEmpty(userId: "u1"))
    XCTAssertEqual(CaptureQueueStore.maxRefusals, 8)
  }

  func testClearForgetsEverything() {
    let queue = store()
    queue.adopt(userId: "u1", from: nil)
    _ = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    queue.addConfirm("tx1")
    queue.clear()
    XCTAssertTrue(queue.isEmpty(userId: "u1"))
    XCTAssertEqual(queue.take(userId: "u1").confirms, [])
    XCTAssertNil(queue.owner)
  }

  func testTheFileIsKeptOutOfBackups() throws {
    let queue = store()
    _ = queue.add(coffee, capturedAt: at, source: "apple_wallet")
    let values = try file.resourceValues(forKeys: [.isExcludedFromBackupKey])
    XCTAssertEqual(values.isExcludedFromBackup, true)
    #if os(iOS)
      let attributes = try FileManager.default.attributesOfItem(atPath: file.path)
      XCTAssertEqual(
        attributes[.protectionKey] as? FileProtectionType,
        .completeUntilFirstUserAuthentication)
    #endif
  }
}

final class CaptureQueueRunTests: XCTestCase {
  private var file: URL!
  private let coffee = WalletPayment(cents: 1_800_000, currency: "COP", merchant: "Juan Valdez")

  override func setUp() {
    file = FileManager.default.temporaryDirectory
      .appendingPathComponent("queue-\(UUID().uuidString)")
      .appendingPathComponent("wambito.capture.queue.json")
  }

  override func tearDown() {
    try? FileManager.default.removeItem(at: file.deletingLastPathComponent())
  }

  func testOnlyWhatTheRunTookIsRefused() {
    let queue = CaptureQueueStore(file: file)
    queue.adopt(userId: "u1", from: nil)
    let taken = queue.add(coffee, capturedAt: Date(), source: "apple_wallet")
    queue.startRun()
    _ = queue.takeForRun(userId: "u1")
    // A payment queued while the run goes on was never tried: this run refuses only the first.
    let later = queue.add(coffee, capturedAt: Date(), source: "apple_wallet")
    XCTAssertEqual(queue.refuseUnsaved(limit: CaptureQueueStore.maxRefusals), [])
    for _ in 2..<CaptureQueueStore.maxRefusals {
      queue.startRun()
      _ = queue.takeForRun(userId: "u1")
      XCTAssertEqual(queue.refuseUnsaved(limit: CaptureQueueStore.maxRefusals), [])
    }
    queue.startRun()
    _ = queue.takeForRun(userId: "u1")
    // The eighth run drops the first payment; the later one was tried once less, so it stays.
    XCTAssertEqual(queue.refuseUnsaved(limit: CaptureQueueStore.maxRefusals), [taken])
    XCTAssertEqual(queue.take(userId: "u1").captures.compactMap { $0["key"] as? String }, [later])
  }

  func testARunOfAnotherAccountRefusesNothing() {
    let queue = CaptureQueueStore(file: file)
    queue.adopt(userId: "u1", from: nil)
    _ = queue.add(coffee, capturedAt: Date(), source: "apple_wallet")
    for _ in 0..<(CaptureQueueStore.maxRefusals * 2) {
      queue.startRun()
      _ = queue.takeForRun(userId: "someone-else")
      XCTAssertEqual(queue.refuseUnsaved(limit: CaptureQueueStore.maxRefusals), [])
    }
    XCTAssertFalse(queue.isEmpty(userId: "u1"))
  }

  func testAFileFromAnOlderVersionKeepsItsPayments() throws {
    try FileManager.default.createDirectory(
      at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
    let old = """
      {"items":[{"key":"k1","kind":"expense","amount":100,"currency":"COP","merchant":"A",\
      "capturedAt":"2026-11-23T00:00:00.000Z","source":"apple_wallet","user":"u1"}],"owner":"u1"}
      """
    try Data(old.utf8).write(to: file)
    let queue = CaptureQueueStore(file: file)
    queue.addConfirm("tx1")
    XCTAssertEqual(queue.take(userId: "u1").captures.compactMap { $0["key"] as? String }, ["k1"])
  }

  func testARestoreOfADeleteStillQueuedTakesItOutAndStillQueuesTheRestore() {
    let queue = CaptureQueueStore(file: file)
    queue.adopt(userId: "u1", from: nil)
    queue.addDelete("tx1")
    XCTAssertEqual(queue.take(userId: "u1").deletes, ["tx1"])
    queue.addRestore("tx1")
    XCTAssertEqual(queue.take(userId: "u1").deletes, [])
    XCTAssertEqual(queue.take(userId: "u1").restores, ["tx1"])
  }

  func testARestoreWhileARunHoldsTheDeleteSurvivesTheAck() {
    let queue = CaptureQueueStore(file: file)
    queue.adopt(userId: "u1", from: nil)
    queue.addDelete("tx1")
    let taken = queue.takeForRun(userId: "u1").deletes
    queue.addRestore("tx1")
    queue.ack(keys: [], confirms: [], deletes: taken)
    XCTAssertEqual(queue.take(userId: "u1").restores, ["tx1"])
  }

  func testARestoreOfADeleteAlreadyAppliedIsQueuedOnce() {
    let queue = CaptureQueueStore(file: file)
    queue.adopt(userId: "u1", from: nil)
    queue.addDelete("tx1")
    queue.ack(keys: [], confirms: [], deletes: ["tx1"])
    queue.addRestore("tx1")
    queue.addRestore("tx1")
    XCTAssertEqual(queue.take(userId: "u1").restores, ["tx1"])
  }

  func testADeleteTakesOutARestoreOfTheSameId() {
    let queue = CaptureQueueStore(file: file)
    queue.adopt(userId: "u1", from: nil)
    queue.addRestore("tx1")
    queue.addDelete("tx1")
    queue.addDelete("tx1")
    XCTAssertEqual(queue.take(userId: "u1").restores, [])
    XCTAssertEqual(queue.take(userId: "u1").deletes, ["tx1"])
  }

  func testAckRemovesAppliedDeletesAndRestores() {
    let queue = CaptureQueueStore(file: file)
    queue.adopt(userId: "u1", from: nil)
    queue.addDelete("tx1")
    queue.addDelete("tx2")
    queue.addRestore("tx3")
    queue.ack(keys: [], confirms: [], deletes: ["tx1"], restores: ["tx3"])
    XCTAssertEqual(queue.take(userId: "u1").deletes, ["tx2"])
    XCTAssertEqual(queue.take(userId: "u1").restores, [])
  }

  func testDeletesAndRestoresStayOnlyForTheSameOwner() {
    let queue = CaptureQueueStore(file: file)
    queue.adopt(userId: "u1", from: nil)
    queue.addDelete("tx1")
    queue.addRestore("tx2")
    XCTAssertTrue(queue.hasEdits(userId: "u1"))
    XCTAssertEqual(queue.take(userId: "u2").deletes, [])
    queue.adopt(userId: "u2", from: nil)
    XCTAssertEqual(queue.take(userId: "u2").deletes, [])
    XCTAssertEqual(queue.take(userId: "u2").restores, [])
    XCTAssertFalse(queue.hasEdits(userId: "u2"))
    queue.addDelete("tx3")
    queue.clear()
    XCTAssertEqual(queue.take(userId: "u2").deletes, [])
  }

  func testAFileWithoutDeletesStillReads() throws {
    try FileManager.default.createDirectory(
      at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
    try Data(#"{"items":[],"owner":"u1","confirms":["tx1"]}"#.utf8).write(to: file)
    let taken = CaptureQueueStore(file: file).take(userId: "u1")
    XCTAssertEqual(taken.confirms, ["tx1"])
    XCTAssertEqual(taken.deletes, [])
    XCTAssertEqual(taken.restores, [])
  }
}
