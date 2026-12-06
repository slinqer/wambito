# Delete from the capture notification: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a third button, "Eliminar", on every capture notification (Android and iOS) that deletes the movement without opening the app, and turns the notification into "Quitado: …" with "Deshacer".

**Architecture:** "Eliminar" and "Deshacer" ride the same road as "Bien": the native side adds the transaction id to the capture queue (two new lists, `deletes` and `restores`, beside `confirms`), the headless engine (`captureMain` → `runBackground`) applies them through the local backend (`DELETE /v1/transactions/{id}`, `POST /v1/transactions/{id}/restore`) and acks them, then syncs. The "Quitado" notice carries the original text, so "Deshacer" can post the original notification again without reading the vault.

**Tech Stack:** Kotlin (WorkManager, notifications), Swift (UserNotifications, WambitoNative package), Dart (background run, platform channel).

**Spec:** `docs/superpowers/specs/2026-12-06-capture-notification-delete-design.md`

## Global Constraints

- Encrypted (`preview`) accounts only. On Android a `plain` account's delete/restore worker ends with outcome `not preview` and changes nothing (no plain accounts remain).
- Persistent names, new and never renamed: Android tag `wambito.capture.removed`, work names `wambito.capture.delete.<id>` and `wambito.capture.restore.<id>`, queue keys `deletes` and `restores`; iOS action ids `wambito.capture.delete` and `wambito.capture.undo`, category `wambito.capture.removed`, notice id prefix `wambito.removed.`.
- The "Quitado" notice is outside what `keepOnly` cleans (Android: another tag, no group; iOS: an id not starting with `wambito.capture.`), so opening the app does not take it away. It stays until swiped away.
- Copy (Android `strings.xml` es/en/it/pt and iOS `Notices.strings` es/en/it/pt):
  - `capture_delete`: Eliminar / Delete / Elimina / Excluir
  - `capture_undo`: Deshacer / Undo / Annulla / Desfazer
  - `capture_removed` (amount, merchant): `Quitado: %1$s en %2$s` / `Removed: %1$s at %2$s` / `Rimosso: %1$s da %2$s` / `Removido: %1$s em %2$s` (iOS: `%@` placeholders).
- Commits: `feat(mobile): …`, stage by path, no Co-Authored-By line.

## Review Focus

1. Delete then Deshacer while offline/before any run: the restore cancels the queued delete; nothing reaches the vault, and the original notification comes back. (Task 2 and Task 4 queue tests.)
2. Deshacer after the delete was applied: restore runs; a restore of an id that is not deleted (404 or 409 from the backend) is acked and dropped, never retried forever. (Task 1 test.)
3. A delete of an id already gone (deleted on the web): 404 is acked, the "Quitado" notice still shows. (Task 1 test.)
4. Opening the app right after a delete: `keepOnly` must not remove the "Quitado" notice. (Task 3 `CapturePosterTest`.)
5. A sign-in of another account: queued deletes and restores of the account before are dropped, as confirms are. (Tasks 2 and 4 `adopt` tests.)

---

### Task 1: Dart, the background run applies deletes and restores

**Files:**
- Modify: `apps/mobile/lib/background/background_run.dart` (`runBackground`)
- Modify: `apps/mobile/lib/background/background_main.dart:113-131`
- Modify: `apps/mobile/lib/capture_auto/capture_platform.dart` (`takeQueued`, `ackQueued`, both implementations)
- Test: `apps/mobile/test/background/background_run_test.dart`, `apps/mobile/test/capture_auto/capture_platform_test.dart`, `apps/mobile/test/capture_auto/fakes.dart`

**Interfaces:**
- Produces: `takeQueued(String userId)` → `({List<QueuedCapture> captures, List<String> confirms, List<String> deletes, List<String> restores})`; missing `deletes`/`restores` in the channel answer read as `[]`.
- Produces: `ackQueued(List<String> keys, List<String> confirms, {List<String> deletes = const [], List<String> restores = const []})`, sent on the channel as `{keys, confirms, deletes, restores}`.
- Produces: `runBackground(..., List<String> deletes = const [], List<String> restores = const [], ack: Future<void> Function(List<String> keys, List<String> confirms, List<String> deletes, List<String> restores)?)`.

- [ ] **Step 1: Write the failing tests** in `background_run_test.dart`:
  - `deletes a queued id and acks it`: seed a transaction `tx-1`; `deletes: ['tx-1']`; after the run the store has `tx-1` deleted, outcome `changed`, ack's deletes `['tx-1']`.
  - `restores a queued id and acks it`: seed `tx-1` deleted; `restores: ['tx-1']`; after the run `tx-1` is live, ack's restores `['tx-1']`.
  - `acks a delete or restore of an unknown id`: `deletes: ['nope']`, `restores: ['nope2']` → both acked, outcome not `changed` by them.
  - `applies deletes before restores`: an id in both lists ends live.
  And in `capture_platform_test.dart`: `takeQueued reads deletes and restores, [] when missing`; `ackQueued sends deletes and restores`.
- [ ] **Step 2: Run** `cd apps/mobile && flutter test test/background/background_run_test.dart test/capture_auto/capture_platform_test.dart`. Expected: FAIL (unknown named parameters).
- [ ] **Step 3: Implement.** After the confirms loop: for each delete, `backend.handle('DELETE', '/v1/transactions/$id', …)`; 204 counts as a change and is acked, 404 is acked; then for each restore, `POST /v1/transactions/$id/restore`; 200 counts and is acked, any 4xx is acked (dropped). Count both in the `changed` condition. Update `background_main.dart` to pass them, and the fake platform.
- [ ] **Step 4: Run** the same tests and `flutter analyze`. Expected: PASS, no issues.
- [ ] **Step 5: Commit** `feat(mobile): the background run deletes and restores queued movements`.

### Task 2: Android, the queue and its channel carry deletes and restores

**Files:**
- Modify: `apps/mobile/android/app/src/main/kotlin/com/wambito/app/capture/CaptureQueue.kt`, `CaptureQueueChannel.kt`
- Test: `apps/mobile/android/app/src/test/kotlin/com/wambito/app/capture/CaptureQueueTest.kt`, `CaptureQueueChannelTest.kt`

**Interfaces:**
- Produces: `CaptureQueue.deletes(): List<String>`, `restores(): List<String>`, `addDelete(id)`, `addRestore(id): Boolean` (false when it only cancelled a queued delete: nothing for the engine to do), `ack(keys, confirms, deletes = emptyList(), restores = emptyList())`.
- Produces: `takeQueued` answers `{captures, confirms, deletes, restores}`; `ackQueued` reads optional `deletes`, `restores`.

- [ ] **Step 1: Write the failing tests:** `addDelete then addRestore cancels both and returns false`; `addRestore of an applied delete queues it and returns true`; `addDelete removes a queued restore of the same id` (and queues the delete); `ack removes acked deletes and restores`; `adopt by another account drops deletes and restores`; `clear drops them`; channel: `takeQueued includes deletes and restores`, `ackQueued without deletes keeps them`.
- [ ] **Step 2: Run** `cd apps/mobile/android && ./gradlew :app:testDebugUnitTest --tests '*CaptureQueue*'`. Expected: FAIL.
- [ ] **Step 3: Implement** with two JSON-array prefs keys `deletes` and `restores`, read like `readConfirms`, under the same `LOCK`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile): the android capture queue keeps deletes and restores`.

### Task 3: Android, the "Eliminar" button, the "Quitado" notice and "Deshacer"

**Files:**
- Create: `apps/mobile/android/app/src/main/kotlin/com/wambito/app/capture/RemoveReceiver.kt` (one non-exported receiver; extra `action` = `delete` | `undo`)
- Modify: `CapturePoster.kt` (third action; `showRemoved(context, id, removedText, notedText)`; `showNoted(context, id, notedText)` for undo), `CaptureText.kt` (`deleteLabel`, `undoLabel`, `removed(context, answer, language)`), `CaptureWorkers.kt` (`enqueueDelete`, `enqueueRestore`, `EditCaptureWorker`), `AndroidManifest.xml`, `res/values{,-en,-it,-pt}/strings.xml`
- Test: `CapturePosterTest.kt`, `CaptureWorkersTest.kt`, `CaptureTextTest.kt`

**Interfaces:**
- Consumes: Task 2's `addDelete`, `addRestore`, `deletes()`, `restores()`, `ack`.
- Produces: `CaptureScheduler.deleteName(id) = "wambito.capture.delete.$id"`, `restoreName(id) = "wambito.capture.restore.$id"`; `EditCaptureWorker` with input `ID`, `KIND` (`delete` | `restore`), outcomes `deleted`, `restored`, `cancelled`, `not preview`, `kept`, `gave up`.

Behaviour:
- The delete intent carries `transactionId`, the "Quitado" text and the original text, all computed when the notification is posted. On tap: cancel the capture notification (tag `wambito.capture`), post the removed notice under tag `wambito.capture.removed`, same id, no group, `setAutoCancel(false)`, one action "Deshacer" whose intent carries the id and the original text; then `enqueueDelete`.
- On "Deshacer": cancel the removed notice, post the original notification again (three actions, as `show` does), then `addRestore`; only when it returns true, `enqueueRestore`.
- `EditCaptureWorker` mirrors `confirmInVault`: `plain` → `done("not preview")`; otherwise run `captureMain`, and the id gone from the list means applied. Unique work per id, `ExistingWorkPolicy.KEEP`, `MAX_ATTEMPTS` as confirm.

- [ ] **Step 1: Write the failing tests:** poster: `a capture notification has Bien, Cambiar and Eliminar`; `showRemoved posts under the removed tag with Deshacer and no group`; `keepOnly leaves the removed notice`; `undo posts the original text with three actions`. Workers: `delete on a plain account changes nothing`; `delete in the vault is done once the id left the list`; `restore that only cancelled a delete enqueues nothing`. Text: the four languages of `deleteLabel`, `undoLabel`, `removed`.
- [ ] **Step 2: Run** `./gradlew :app:testDebugUnitTest --tests '*Capture*'`. Expected: FAIL.
- [ ] **Step 3: Implement** as above; register `RemoveReceiver` in the manifest with `android:exported="false"`, as `ConfirmReceiver`.
- [ ] **Step 4: Run** the tests, then `flutter build apk --debug` from `apps/mobile`. Expected: PASS and a build.
- [ ] **Step 5: Commit** `feat(mobile): delete a capture from its android notification, with undo`.

### Task 4: iOS, the queue store carries deletes and restores

**Files:**
- Modify: `apps/mobile/ios/WambitoNative/Sources/WambitoNative/CaptureQueueStore.swift`
- Test: `apps/mobile/ios/WambitoNative/Tests/WambitoNativeTests/CaptureQueueStoreTests.swift`

**Interfaces:**
- Produces: `State.deletes`, `State.restores` (decoded with `?? []`); `addDelete(_:)`, `addRestore(_:) -> Bool` (same meaning as Android); `take`/`takeForRun` return `(captures, confirms, deletes, restores)`; `ack(keys:confirms:deletes:restores:)` with the last two defaulting to `[]`; `hasEdits(userId:) -> Bool` (confirms, deletes or restores waiting).

- [ ] **Step 1: Write the failing tests:** the same cases as Task 2, plus `a file without deletes still decodes`.
- [ ] **Step 2: Run** `cd apps/mobile/ios/WambitoNative && swift test --filter CaptureQueueStoreTests`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the same. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mobile): the ios capture queue keeps deletes and restores`.

### Task 5: iOS, the "Eliminar" action, the "Quitado" notice and "Deshacer"

**Files:**
- Modify: `apps/mobile/ios/Runner/Capture/CaptureNotices.swift`, `CaptureRun.swift` (guard uses `hasEdits`), `CaptureQueueChannel.swift` and `CaptureChannel.swift` (`takeQueued`/`ackQueued` carry the two lists), `apps/mobile/ios/Runner/AppDelegate.swift` (`NoticeTaps`), `ios/Runner/{es,en,it,pt}.lproj/Notices.strings`

**Interfaces:**
- Consumes: Task 4's store API; Task 1's channel shape.
- Produces: `CaptureNotices.deleteAction = "wambito.capture.delete"`, `undoAction = "wambito.capture.undo"`, `removedCategory = "wambito.capture.removed"`, `removedId(_ id:) = "wambito.removed.\(id)"`; `CaptureNotices.delete(_:removed:noted:done:)` and `undo(_:noted:done:)`.

Behaviour: the capture category gets the third action (`options: [.destructive]`, no `.foreground`). `userInfo` of a capture notice adds `removed` and `noted` texts. On "Eliminar": remove the capture notice, post the removed one (`removedCategory`, action "Deshacer", `userInfo` with the id and `noted`), `addDelete`, `CaptureRun.send`. On "Deshacer": remove the removed notice, post the original again, `addRestore`; send only when it returned true. Call `done` when the work is over, as `confirm` does.

- [ ] **Step 1: Implement** (the Runner target has no unit tests; the store logic is tested in Task 4).
- [ ] **Step 2: Build** `cd apps/mobile && flutter build ios --release --no-codesign`. Expected: success.
- [ ] **Step 3: Check on the simulator:** "Probar" is untouched (no buttons); post a capture with the debug tools, tap Eliminar, then Deshacer; the movement disappears and comes back in the app.
- [ ] **Step 4: Commit** `feat(mobile): delete a capture from its ios notification, with undo`.

### Task 6: Docs and the whole check

**Files:**
- Modify: `apps/mobile/AGENTS.md` (where it describes Bien/Cambiar), the in-app copy `autoCaptureHowDecideBody` in `lib/l10n/app_{es,en,it,pt}.arb` ("Bien y Cambiar" → "Bien, Cambiar y Eliminar"), and the web catalogs if a Dart test compares them.

- [ ] **Step 1:** Update the docs and copy; `flutter gen-l10n` via `flutter pub get`.
- [ ] **Step 2: Run** `flutter analyze`, `flutter test --exclude-tags stack`, `./gradlew :app:testDebugUnitTest`, `swift test` in `ios/WambitoNative`, `pnpm lint` from the root. Expected: all pass.
- [ ] **Step 3: Commit** `docs(mobile): the capture notification can delete`.
