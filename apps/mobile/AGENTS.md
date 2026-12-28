# apps/mobile: the phone app (Flutter, Dart package `wambito`)

Android and iOS, both `com.wambito.app`. No Play Services or Firebase (`scripts/check-no-google.sh`);
deps pinned, free-licensed (`scripts/check-licenses.sh`). Setup, emulator, JDK 17:
`docs/mobile/setup.md`. Release and signing: `docs/mobile/release.md`; iOS: `docs/mobile/ios.md`.
iOS has no widgets; its automatic capture is Apple Pay payments through a Shortcuts action (see "iOS" below); its voice is the precise engine only.

## Dart entry points (`lib/`)

- `lib/main.dart` `bootstrap()`: `DeviceHints.read()`,
  settings, then `WambitoApp` (`lib/app.dart`). Router: `lib/router.dart` (go_router).
- One folder per feature (`lib/home/`, `lib/capture/`, `lib/budgets/`, …); Riverpod 3 providers
  sit next to their feature; tests override them.
- Interface icons: `LkIcon` (`lib/ui/lk_icons.dart`) draws `lib/ui/lk_icon_shapes.dart`, a copy of
  `docs/design/system/project/icons/icons.json` that `test/ui/lk_icon_test.dart` keeps equal to it;
  tests find them with `findIcon` (`test/support/icons.dart`). Brand logos: `LkBrandLogo` (`lib/ui/lk_brand_logo.dart`), a copy of `icons/brands.json` kept equal by `test/ui/lk_brand_logo_test.dart`. Emoji only for categories.
- `lib/settings/`: `/settings` is a menu (`SettingsScreen` in `settings_screen.dart`: the urgent block, `SettingsMenu` from `settings_menu.dart`, "Cerrar sesión", the version) and each of the six `SettingsCategory`s (`settings_categories.dart`) is a route `/settings/agents|account|preferences|capture|data|more` drawn by `SettingsCategoryScreen` (`category_cards.dart`, one screen file per category) inside `SettingsCategoryPage` (`category_screen.dart`, the frame with back to the menu). `webSectionsOnly` hides Captura and the phone-only cards. The rows are `SettingsGroup`, `SettingsGroupHead` and `SettingsRow` (`settings_parts.dart`; a long sentence goes in `semanticsHint`, read but not drawn), the web's `parts.tsx` twins. `/settings/agents` is "Mis agentes" (`AgentsScreen` in `assistants_section.dart`; `agents.dart` = the web's `agents.ts`: the four apps and `agentFor` (a grant with a domain matches by domain alone, at a label boundary; whole-word names only without a domain; other rows show "Desde <domain>"); `connect_agent_sheet.dart`: the connect sheet and `AddressField`): one `SettingsRow` per app (`RowButton` trailing) with every grant of an app revoked together, any other client after them, a refresh and a "quedó conectado" toast on resume. `/settings/account` is "Cuenta y seguridad" (`AccountScreen` in `account_screen.dart`: the email, then `PasskeysSection`, `SecuritySection` (encrypted accounts) and `DeleteAccountCard` as `SettingsGroup`s with a `SettingsGroupHead` (icon tile, title, one line) and one-line `SettingsRow`s: trash buttons keep their `settings.passkeys.remove.<id>` / `security.remove.<id>` keys, the rows `settings.passkeys.add`, `security.connect`, `security.newKey` (opens a sheet saying what a new key does, `security.newKey.continue`, then the screen lock), `security.changeKeys` and the red `settings.delete`; `deviceIconFor` picks `laptop` or `phone`). `/settings/capture` is Captura (`CaptureScreen` in `capture_screen.dart`, phone only): `SettingsGroup`s "Captura automática" (`AutoCaptureSection`: a `RowSwitch` row per source with its `LkBrandLogo`, "Activa" / "Apagada", keys `autoCapture.<wire>`; the `autoCapture.missing` notice row and `autoCapture.grant` "Dar acceso" row while a source is on with no access; `autoCapture.stuck`; `autoCapture.how`), "Voz" (models installed only: `settings.voicePrecise`, red `settings.deleteVoice`), "Avisos" (`settings.dueNotice`, `settings.guestNotice` for a plain account) and "Widget" (Android: `settings.addWidget` while none is placed, `settings.hideAmount`); vibration is in Preferencias. `/settings/preferences` is Preferencias (`PreferencesScreen` in `preferences_screen.dart`: "Apariencia" with Idioma and Tema as `RowChevron` value rows that open `ChoicesSheet` (`choice_sheet.dart`, today's `Choices`, closes on pick; keys `settings.language`, `settings.theme`, choices `settings.language.*`, `settings.theme.*`), "Sonido y tacto" (`settings.sound`, `settings.vibration` switch rows whose full sentence is their `semanticsHint`) and `TimeAndMoneySection` ("Hora y moneda": rows `settings.timezone.change` and `settings.currency.row` that open the zone search and the currency sheet, the locked line shown there)); `/settings/data` is Tus datos (`DataScreen`: `settings.import` chevron to `/import`, `settings.export` opens `ExportBlock` in a sheet via `openExportSheet`; a `preview` account has `settings.import.comingSoon` / `settings.export.comingSoon` rows with a "Próximamente" `RowChip`, the long wording as `semanticsHint`); `/settings/more` is Más (`MoreScreen`: `FeedbackSection` row `settings.card.feedback` opening the form sheet, `settings.roadmap`, `settings.web`, then `settings.server` (`RowCustom(ServerStatus(compact: true))`, the address as its line, opens the change-server form) and `settings.about` (the version), plus `settings.prfProbe` when `debugToolsProvider`). The offline first run keeps no menu, only `PreferencesGroups`. `leave_guard.dart` `mayLeaveSettings` is the guest warning before sign out and a server change. Tests reach a card through its category path (`pumpSettingsApp(location: '/settings/more')`).
- `lib/capture_auto/`: Settings → "Captura automática" (switch per source, notification-access
  state, restricted-settings steps). "¿Cómo funciona?" (`how_capture_works.dart`, demos in
  `capture_demos.dart`, twin of `apps/web/app/features/capture/`): five steps in an `LkSheet`
  `PageView`, shown on the first switch on (`askAccess: true`, ends with "Activar acceso", the
  prominent disclosure) and from the section's link (ends with "Entendido"); dots, Siguiente and
  the last step's disclosure and button sit in the sheet's stuck footer (that disclosure is the
  Play prominent disclosure). Scenes `assets/wambi/capture-step1..5.webp`, byte-identical to the
  web copies (`test/tooling/capture_scenes_test.dart`). Tests: `test/l10n/capture_copy_test.dart`
  (no language words; app copy equals web copy), parity pairs in
  `test/parity/capture_how_parity_test.dart`.
  On the iPhone (`status().iosMajor` set, `available` = `apple_wallet`) the section has one row, Apple Pay
  (`autoCapture.apple_wallet`, line "Configurada" / "Sin configurar" from `configured`), then `autoCapture.setup`
  ("Configurar en Atajos": `wallet_setup.dart` `showWalletSetup`, the four steps and `walletSetup.install` on iOS 27
  once `walletShortcutUrl` holds the iCloud link, else the hand-made guide `walletSetup.guide` and
  `walletSetup.openShortcuts`), `autoCapture.test` ("Probar": notice permission, then `testCapture(body)`, nothing
  saved) and, after switching it off, `autoCapture.remove` (opens Shortcuts); the how-it-works sheet takes
  `iphone: true` (the `autoCaptureIos*` words, ending with `autoCapture.setup.start`). When the shortcut is
  installable (`walletInstallable`: iOS 27 and `walletShortcutUrlProvider` not empty) the first switch on's last
  button reads "Instalar el atajo", opens the link straight away and leaves `showWalletFinish`
  (`walletSetup.finish`, "Falta un paso": open it, Edit, turn the automation on) for the return.
  `capture_platform.dart` wraps the `wambito/capture` channel (`autoCapturePlatformProvider`; no channel ⇒ `status()` null ⇒ the section
  hides); `SessionController.signOut`/`accountDeleted` call its `clearQueue()`, and every sign-in
  (`_signedIn`) and a start the server confirms call `sendQueued(userId)` (a 401 keeps the queue); a merge passes
  `from` (`sendQueued(userId, from:)`, Kotlin `CaptureQueue.adopt(userId, mark, from)`): the captures tagged `from`
  are re-tagged and its confirms kept, never dropped (`verifyCode(keepCapturesOf:)`, `returnToGuest`).
  `CaptureHandover` (`captureHandoverProvider`) keeps `{owner, from}` in secure storage `wambito.capture.handover`
  before the new token is written, so every hand-over of that session (a restart's, `previewSyncProvider`'s) passes
  `from` until one went through. A `preview` account has
  the same switches: `previewSyncProvider` hands the queue over with `sendQueued` (never `clearQueue`), and Android's
  `SendCapturesWorker` / `ConfirmCaptureWorker` run `captureMain` (no `CaptureApi`, no network constraint). Only a
  `done`/`changed` run changes the queue (Dart's `ackQueued`); any other outcome or `timeout` keeps it and retries up to
  8 runs, then `kept`. A capture a finished run leaves unacked is counted (`CaptureQueue.refuse`, apart from the items)
  and dropped at 8, never for an engine failure. Notifications are deduped by transaction id.
  Learned templates (spec `docs/superpowers/specs/2026-12-07-capture-templates-design.md`), Android, only for an
  account whose `GET /v1/me` has `captureTemplates`: `freshVaultAccountProvider` hands it to
  `wambito/capture_apps` `setTemplates` (`capture_apps.dart`, `CaptureAppsChannel.kt`), kept in
  `CaptureSettings.templates`; a sign-out (`setEncryptionMode` null) or an answer without it deletes everything
  learned and logged. Without it the section and the capture are the built-in sources only. With it
  `CaptureListener.handle` runs the built-in parser first (its expense is always saved), then `Learning.handle`:
  the phone's templates, else the notice waits sealed (24 h, 20 per app) and goes out masked at once
  (`LearnWorker`, no question asked). A template for a notice a parser saved is kept only if it reads the same
  money. «Avisos de tus bancos» (`showNoticeLog`, `autoCapture.log`) lists the last 7 days (at most 100, sealed):
  the masked text of what left, logged when the request goes out, and the notices that stayed. The words of the
  steps for such an account are `autoCaptureLearn*` (`learns: true`).
  Tests fake it with
  `test/capture_auto/fakes.dart`.
- API: `lib/api/client.dart` (Dio, `WambitoApi`); headers from `lib/api/device.dart`
  (`x-wambito-timezone`, `-locale`, `-client`: `ios` on an iPhone, `android` elsewhere, the API's word for the app; `-version`: `wambito/device` `appVersion`, sent only if it matches `^[A-Za-z0-9.+_-]{1,64}$`); `lib/api/seen.dart` (`SeenPing`, watched in `app.dart`) posts `/v2/me/seen` once per local day and account on start and resume, keeping the day only after a 2xx; a headless run never calls it; server defaults to `https://app.wambito.com`,
  override `--dart-define=WAMBITO_SERVER=…` (`lib/api/server_address.dart`) or in Settings.
- Android side of `wambito/device` (`MainActivity.kt`): `timeZone`, `openUrl`, `appVersion`, `excludeFromBackup`, and the widget card's `widgetInstalled`, `widgetPinSupported`, `pinWidget` (`lib/home/widget_pin.dart`; they use the manifest's receivers, `widget/WidgetPinning.kt`, tested by `WidgetPinningTest`).
- Storage: secure storage for session and settings; widget snapshot JSON under
  `wambito.widget.snapshot` in `HomeWidgetPreferences` (`lib/home/widget_snapshot.dart`).
- `lib/home/widget_card.dart`: home's "Anota sin abrir la app" card (`WidgetCard`, key `home.widgetCard`, right after `ReviewHomeRow`). Shows on Android only, with at least one movement (on screen, or in an older month via `hasTransactionsProvider`), no Wambito widget on a home screen (`widgetOnHomeProvider`, asked again on the next app resume after a pin) and not put away ("Ahora no" keeps `wambito.widgetCard.closed` in secure storage). "Añadir widget" asks the launcher (`WidgetPin`), or opens the three-step sheet when it cannot; Settings has the same "Añadir widget" row (`settings.addWidget`) until a widget exists. Tests: `FakeWidgetPin` (`test/home/fakes.dart`, installed by default in `pumpHome` and `pumpSettingsApp`, so no card shows unless a test asks).
- `lib/review/`: the inbox of transactions detected from notifications (`needsReview`). `reviewProvider`
  (`review_controller.dart`, read once, invalidated by home on refresh/resume) feeds home's
  "N gastos por revisar" row (`ReviewHomeRow`) and `/review` (`ReviewScreen`): Bien and Confirmar
  todos call `ReviewRepository.confirm` (POST /v1/transactions/review, all or nothing); Cambiar opens
  the add sheet's edit flow, whose save adds `needsReview: false` (`TransactionPatch.confirming`) so it
  confirms and teaches in one PATCH. Rows carry the mark "por revisar · de Revolut" (`reviewMarkOf`).
  Tests fake the server with `test/review/fakes.dart` (`pumpHome`/`pumpSettingsApp` override it).
- `lib/crypto/`: the Dart port of `packages/crypto`, one file per TS file (`crypto.dart` exports them), on
  `cryptography` (pure Dart in tests) and `cryptography_flutter` (native, registers itself). The device private
  key is raw 32 bytes. `test/crypto/vectors_test.dart` must pass `packages/crypto/test-vectors.json`
  byte for byte; a format change needs a new `enc_v` and vectors on both sides. `prfSalt` lives in `wraps.dart`.
- `lib/core/`: the Dart port of `packages/core` (money, dates, budgets, summaries, movement search, reports).
  Shared-fixtures rule: the Dart tests read the TypeScript side's fixtures by relative path and never
  copy them (`packages/core/fixtures/*.json`, `reports/cases.json`, `quick-capture/cases.json`,
  `packages/crypto/test-vectors.json`); a change to a fixture changes what Dart must return, and a
  Dart-only expectation is a bug in one of the two.
- `lib/local/`: the phone's end-to-end encryption, each file the twin of one in `apps/web/app/local/`
  (`prf.dart` = `prf.ts`: the passkey PRF over the `wambito/passkeys` channel, on iOS 18+ and Android).
  `store.dart` + `memory_store.dart` (`FinanceStore`; the shared contract is `test/local/store_contract.dart`,
  run by every store), `db.dart` + `sqlite_store.dart` (`SqliteStore.open(userId)`: the vault, file
  `wambito-vault-<userId>.db` in the `vault` folder of the app support directory (Android `files/vault`), one table per record type plus `outbox`,
  `meta`, `quarantine`; schema version 2 (`vaultSchemaVersion`; `_upgrade` in `db.dart` migrates a
  real user's file in place, never by recreating it: v2 added `bodiless` to the records tables, set
  on every v1 tombstone); a local write updates record and outbox in one SQLite transaction, all
  operations go through one queue; SQLite's own `busy_timeout` is short (`vaultBusyTimeout`, 100 ms) and the
  store waits up to 5 s in Dart between tries, as on Android every connection of the process shares sqflite's
  native threads; once that wait fails, the app's store (not a `background` one) asks
  `closeOrphanVaultConnections` (`sqflite_native.dart`: under the vault lease, or the `app` lease this engine already holds (its own sync, `leaseHeldHere`), rolls back and closes the
  `singleInstance: false` connections of its vault that a destroyed headless engine left open in sqflite's
  process-wide map) and tries once more; device test `integration_test/vault_lock_test.dart`; keys are not in
  it, they live in secure storage; tests use
  `sqflite_common_ffi` in a temp dir via the `directory`/`factory` arguments). `backup.dart` keeps the
  vault folder out of backups: iOS via `excludeFromBackup` on `wambito/device`, Android via
  `res/xml/backup_rules.xml` + `data_extraction_rules.xml` (the `vault` folder and the secure storage
  prefs, `FlutterSecureStorageConfiguration:FlutterSecureStorage` included, and the finance prefs: the widget's,
  the due list and the capture queue `wambito.capture.queue`; tested by `BackupRulesTest`). Move the vault folder and the XML paths change together.
  `lib/debug/prf_probe_screen.dart` is the PRF probe, `/debug/prf`, registered only when `kDebugMode`: it
  creates a passkey and evaluates its PRF on a real phone, to check that the platform gives one.
  `ids.dart` = `ids.ts` (`uuidv7`, `uuidv5`; `seedNamespace`), `captures.dart` (`merchantRecordId`, `createCaptureSchema`; the save and the merchant memory of `POST /v1/captures` live in `backend.dart`, twin of the API's `services/captures.ts`: 10-minute duplicate window, learned on review and on a PATCH that confirms a `capture` row), `backend.dart` = `backend.ts` (`createLocalBackend`: the `/v1`
  finance routes over a `FinanceStore`, one store transaction per request, 422 `validation_failed`,
  403 `demo_unavailable` for `localUnavailable`; `handle` returns null for a path it does not serve) and
  `backend_interceptor.dart` (the Dio interceptor that answers those routes, `GET`/`PATCH /v1/me` and the
  quick capture's `/v1/transactions/batch` and `batch-delete` included, and sends the rest, `DELETE /v1/me`
  among it, to the network; the web's backend has no batch routes, so those are tested by hand) `test/local/backend_shapes_test.dart` compares each
  scenario (answer and the store's records after a write) of `test/fixtures/local_backend/scenarios.json` over `seed.json` with the `<scenario>.json`
  the web's backend recorded: after a change to `backend.ts` or a scenario, run
  `pnpm --filter @wambito/web record:local-backend` and keep the diff.
  `sync.dart` = `sync.ts` (`createSyncEngine`: push the outbox, pull `/v2/sync`; one run per account in
  the process; triggers: start, `AppLifecycleListener` resume, a minute in the foreground, and
  `afterLocalWrite`, which the session wires to the interceptor's `afterWrite`; tests port `sync.test.ts`
  over the fake `/v2` in `test/local/fake_sync.dart`) and `vault_session.dart` = `vault-session.ts`
  (`openVaultSession`: store, keys, local backend and sync in one session per account, exactly one
  `SqliteStore` per account in the process; `forgetVault(userId, storage)` deletes the vault file and
  every key, waiting at most `vaultCloseWait` in all for the store to close; `seedIfEmpty` makes the first
  settings and suggested categories after a complete first sync, skipped with `OpenVaultOptions.seed: false`
  when a carry fills the new vault; a device wrap stays linked to the session that first PUT it and a removal
  ends only that one, so with `OpenVaultOptions.sessionOwner` (the gate passes `sessionOwnerOf(token)`) a kept
  vault opening under a session not yet in `wambito.vault.<userId>.boundSession` runs `keys.dart`
  `bindDeviceWrap` before its first sync: `GET /v2/keys`, its own wrap PUT back unchanged (the server links it to
  this session), or, gone, the vault and keys wiped as a removed device's (`VaultOpenError(deviceRemoved)`), never
  for a held vault; a fresh open only records the owner; offline or any failure is silent and retried at the next open). `merge.dart` (`carryRecords(from, into, mode:, intoUserId:)`, one
  `into.transaction`, idempotent: `adopt` copies every live record, settings re-keyed to the new user's seed id
  with `recoveryKeySavedAt` null and no `revokedDevices`; `merge` drops a phone category or `account` that
  matches the account's by `foldedName` (trim, lower case) and kind (not archived), renames same name other
  kind `"<name> 2"`, keeps the account's settings, a phone budget only where the account has none for that
  category; both re-key merchants to `merchantRecordId(intoUserId, key)` (the target's wins). `adopt` keeps every other
  id; `merge` gives each carried record `mergedId(targetUserId, oldId)` (`uuidv5(mergeNamespace, '<target>:<old>')`,
  ruling P17: the server's record ids are global and the guest already owns the old ones) and rewrites `categoryId`,
  `accountId`, `recurrenceId` through the same map; an occurrence of a carried rule is re-derived as
  `uuidv5(newRuleId, '<month>:<rev>')`, as the backend derives it; `mergedIdsOf` lists those ids; tombstones stay behind except a deleted occurrence of a carried
  rule, carried as a tombstone so the rule does not make it again; `currencyOf` for the currency stop).
  `stale_vaults.dart` =
  `stale-vaults.ts` (`deleteStaleVaults(keep)`: every other account's vault file under `vault/`, its
  `wambito.vault.<id>.*` and `wambito.encryption.<id>`, and `wambito.account` when not `keep`'s;
  `inUse` is asked again before each delete, so an account that signed in meanwhile keeps its vault;
  `holdOf` skips a vault whose `meta.hold` is set (or unreadable), see Traps).
  `rotate.dart` = `rotate.ts` (`rotateKeys`: rotates the data key, which only "Change keys" does now (`remove: []`;
  removing a device deletes its wrap and keeps the keys); this phone never removes itself and its own wrap is always
  posted; `commit()` posts, keeps `dk.<n>` + `current` and `revokedDevices`, then
  a fresh recovery key's verifier; also `newRecoveryKey`, `checkRecoveryKey`); `rotate.dart` imports `keys.dart`,
  not the other way;
  `recovery_verifier.dart` holds the verifier hashes (pure crypto) and `keys.dart` `putRecoveryVerifier` sends them.
  `pairing.dart` = `pairing.ts` (the `/v2/pairing` relay, D21: both devices show the same 6-digit number): the new
  phone's `startPairing` (`NewDevicePairing`: id, 8-character code, QR `wambito://pair?id=…&key=…`, `number()`,
  `finish()` which enrolls the phone, `cancel()`) and the approver's `findPairing` by code or QR (`ApproverPairing`:
  `number()`, `approve()` refuses with a plain `StateError` until the number was shown). Polls every 1.5 s, stops at the
  relay's `expiresAt` capped at 10 minutes from its own start, and on `cancel()`; the ephemeral private keys and the
  opened DK are zeroed; nothing secret is logged. `PairingClock` is the test seam; `pairingOpenFromPairing` and
  `pairingSealToDevice` record what the crypto handed out. `test/local/pairing_test.dart` ports `pairing.test.ts` over
  a fake relay. Both relays share `relay.dart` (= `relay.ts`: `RelayClient` with `send`/`get`/`post`/`poll(path,
  step over the decoded body)`/`setDeadline`/`restart`/`check`/`cancelled`, errors made by the caller's type;
  `sameBytes`, `key32`, `relayCodePattern`; with `backOffTooMany` a 429 waits its `retry-after`, else 5 s doubling
  to 30 s, never asks again at once; a wait that would reach the deadline is `expired` at once) and `relay_clock.dart` (`PairingClock`, `RealPairingClock`; `pairing.dart`
  re-exports `PairingClock`; `relay.dart` never imports `pairing.dart`). `signin_approval.dart` is the phone's half
  of `signin.ts` (phone-first spec 8.1): `findSigninRequest(options, code:|qr:)` (QR exactly
  `wambito://signin?id=<uuid>&key=<43>`, `isSigninQr`; pins the commitment, a QR's key must hash to it; posts
  nothing; `fromLink:` a QR that came in a link) → `SigninApproval` (`label`, `expiresAt`, `typed`, `fromLink`,
  `comparesNumber` = typed or from a link; `approve()` posts `A.pub` (409 → `tampered`), polls `GET /v2/signin/{id}`
  for the browser's key and checks it, returns the 6 digits when `comparesNumber` (null only for the in-app
  scanner's QR); `seal()` is a `StateError` then until `approve()` returned, checks the deadline, seals like
  pairing (`WrapContext(device, userId, keyV)`, `sealForApprover` over the `pairingSealToDevice` seam), waits for
  the pickup's 404 (after the seal is out, anything else is `unconfirmed`); `cancel()` zeroes `A`). `SigninError`
  codes `bad_code`, `expired`, `tampered`, `offline`, `server`, `cancelled`, `unconfirmed`. Its 2 minutes
  (`signinTtl`) run on the phone's clock from the read, never on the server's `expiresAt`. Seam
  `signinGenerateDeviceKeyPair`; tests `test/local/signin_approval_test.dart` over `fake_signin.dart`.
  `db.dart` `pendingChangesInVault` counts a kept vault's unsent changes from its file (Unlock and
  Locked sign out through the unsynced sheet without "Sync and sign out"). `install_marker.dart`: `clearKeysAfterReinstall` runs first in `bootstrap()` and deletes
  every `wambito.vault.*` / `wambito.encryption.*` item and the kept `wambito.account` when
  `wambito.installed` (Application Support) is missing, since the iOS Keychain outlives a reinstall;
  it then marks the session that survived (`wambito.reinstalledSession`), whose home cache and saves
  no longer prove the account `plain`.
- `lib/background/`: the headless engine's Dart side. `syncMain` / `captureMain` (in `lib/main.dart`, D22) call
  `backgroundMain(kind)` (`background_main.dart`: real deps, D14 headers `x-wambito-background: 1`), which runs
  `runBackground` (`background_run.dart`) and ends with `wambito/background` `finished {outcome, captured}`
  (`background_channel.dart`). A run: token, account (`preview` only), keys, lease, background store, the queued
  captures (`POST /v1/captures`, `Idempotency-Key` = the queue's `key`; 201 and 200 are both acked) and confirms
  (`POST /v1/transactions/review`; 404 acked) through the local backend, one sync on the lease the run holds, the
  widget and due effects (each best effort: one that throws skips neither the other nor the ack), then `ack` last
  (a crash leaves the queue; the next run merges). A run has a deadline (`BackgroundDeps.deadline`: 20 s on iOS,
  8 min on Android, inside the native budgets): past it the sync stops at its next fence, the effects are skipped,
  what was saved is acked and the lease released; `cutAtDeadline` cancels the network at it. A sync refused with
  401 `user_deleted` ends `userDeleted` (no effects, no hold, nothing adopted: only the app adopts, Review Focus 2;
  Android's `SyncWorker` retries it like `failed`); a removed device (`deviceRemoved`) ends `signedOut`. `queued_capture.dart`
  reads Kotlin's items; `AutoCapturePlatform.takeQueued/ackQueued` are on `wambito/capture`. Tests: `test/background/`.
  The vault lease (`lib/local/vault_lock.dart`, `tryLease` / `waitLease`) is what lets the app and a headless engine
  share one vault file: a lock file `wambito-vault-<userId>.db-lock` in the vault folder, holder `app` or `background`,
  TTL 10 minutes (renewed by the sync), taken over atomically once expired; the app waits at most `appLeaseWait`
  (2 s, `vault_session.dart`) for it and reports `busy` (retried like `offline`; a known phone opens, a fresh vault's
  open fails `busy` and the gate shows it as offline), a headless run that cannot take it ends `busy` and touches nothing. Tests give each phone its own folder, so its own lock.
  Native, Android `background/`: `SyncScheduler` (`wambito.sync.periodic` every 6 h with network, `wambito.sync.now`, KEEP: while an ask waits or runs, a second is dropped, so the widget's refresh jobs never chain engines;
  `AccountMode.write(mode, owner)` schedules for `preview` and cancels for `plain`/none), `SyncWorker` (runs
  `syncMain`; `busy`/`failed`/`timeout` retry up to 3 times, then `gave up`; after `done`/`changed` a non-empty
  capture queue gets `CaptureScheduler.enqueueSend`); the capture workers also send `vaultChanged` on `changed`, `HeadlessRunner` (a `FlutterEngine`
  with no activity, 9 min budget, destroyed in every case; `HeadlessHooks.runner` replaces it in tests) and
  `BackgroundChannel` (`finished` from the headless Dart; `vaultChanged` to the app's engine, D7, which
  `vaultChangedProvider` in `vault_providers.dart` turns into `VaultSession.externalChange()`).
  `capture/CaptureQueueChannel.kt` is the headless engine's `wambito/capture` (`takeQueued`, `ackQueued`): it only
  answers from the queue and removes acked keys, so a failed run keeps everything. iOS `Background/`: `SyncTask`
  (BGAppRefreshTask `wambito.sync`, registered in `didFinishLaunching`; reschedules first, 4 h, only for `preview`
  via `SyncPlan` in `WambitoNative`; a `plain` account has none waiting) runs `HeadlessRunner` (`syncMain` in a
  headless engine, 25 s budget; destroyed once on `finished` (on the next main-queue turn, never inside its own
  handler), budget or `expirationHandler`, all on the main thread) and ends with `setTaskCompleted` once (`TaskOnce`
  in `WambitoNative`: an expiration before the start keeps the engine from starting); `BackgroundChannel` hands `finished`'s outcome to it and sends
  `vaultChanged` to the app's engine (`BackgroundChannel.app`). `setEncryptionMode {mode, owner}` schedules or
  cancels it (`AccountMode.owner`, `wambito.encryption.owner`). iOS's capture queue is `Capture/` (below); it sends nothing natively either: `captureMain` does.
- `lib/vault/`: the gate on screen. `vault_gate.dart` is `vault-gate.ts` (state machine over injected
  deps), `vault_providers.dart` wires it (`vaultGateProvider`, `vaultSessionProvider`,
  `unlockPasskeyOfferedProvider`, `forgetVaultProvider`, `staleVaultsProvider`), `encryption_mode.dart`
  holds the account and its mode, stale-while-revalidate (`vaultAccountProvider`: what was kept for
  the session, `keptVaultAccountProvider`, at once; then `GET /v1/me`, `freshVaultAccountProvider`,
  which wins when it differs and sweeps the other accounts' vaults on each answer; with nothing kept
  the start waits for the server. A home cache or a pending-saves queue of this session proves the
  account `plain` (`VaultAccount.inferred`: routing and the offline path only; `knownPlainProvider`
  stays false, so its finance calls wait for the server's answer). The router reads
  `currentVaultAccountProvider`, never the mode provider's value). The welcome (`/welcome`) is decided by `SessionState.onboardingPending`: for a `plain` account the server's
`onboardingCompletedAt` (`AccountStanding`, at sign-in and at every start's `_refresh`); for a `preview` one its vault's,
as the web's `LocalOnboardingRoute` (the welcome's `PATCH /v1/me` stamps only the sealed settings record, so the server's
copy stays empty): `vaultOnboardingProvider` (`lib/vault/vault_onboarding.dart`) reads the local `GET /v1/me` once the
vault is open and hands it to `SessionController.onboardingFromVault`, which keeps it (a cold widget link reads it before
the vault opens); `_refresh` never takes the server's flag over a known one for an encrypted account, and the router
keeps an open vault on the loading route (`VaultRoute.loading`) until that answer is in (always set, even when keeping it
fails). A cold `wambito://` link of an encrypted account waits for the same (`LaunchLinks.vaultWait`, 10 s; dropped if the
vault needs Unlock). A guest never has it. `vault_screen.dart` (route `/unlock`) switches over the gate state:
  `recovery_key_setup_view.dart` (Copy, Share through `wambito/files`, four-character check),
  `unlock_view.dart` (twin of the web's `Unlock.tsx`: one of three layouts from `unlock_layout.dart`
  `unlockLayout(noPrfHere:, passkeyWrap:, passkeysSupported:, canPair:)`, the web's `unlock-layout.ts`, fed by the
  gate's `Unlock.noPrfHere` / `passkeyWrap`, `unlockPasskeyOfferedProvider` and the pairing: the recovery key first
  with the no-PRF line, "Open with my passkey" first, or "Add this phone from another device" first; the rest under
  "More options" (`vault.more`), closed at first, opened by a tap (the key field takes the focus) or by itself when the
  leading passkey fails with `no_prf` / `no_passkey_wrap` (the error is a live region), or at once for the sign-in
  key's error; no passkey prompt without a tap; sign out last; while `unlockPasskeyOfferedProvider` has not answered,
  `passkeysLoading` keeps the passkey's place with its button waiting, and pairing waits too while the passkey could
  still lead, so no tappable button changes place; the recovery key is
  `recovery_key_input.dart`'s `RecoveryKeyField`, the web's `recovery-key-input.ts`: one field, `RecoveryKeyFormatter`
  over `groupRecoveryKeyEdit` (upper case, a dash after every fourth character, at most 27, O/I/L kept, other
  characters dropped, a paste regrouped, the caret kept, never a composing range back; the keyboard is
  `visiblePassword` in capitals, no suggestions or autocorrect), "Paste" reads the clipboard, submit enables on
  `isFullRecoveryKey` and `parseRecoveryKey` stays the judge), `locked_view.dart` (why, a retry when one helps, and
  sign out), `pair_new_device_view.dart` (the `Pairing` gate state: QR with `qr_flutter`, the code in two
  groups of four, the number once known; `GatePairing` is what the gate watches, `startPairing()` / `leavePairing()`;
  a finished pairing opens like a recovery unlock, and a left, failed, expired or disposed one is cancelled, so it
  stops polling); Checking, Opening and Committing show a loading line. The gate has no guest branch (phone-first
  accounts): every `preview` account with wraps elsewhere, with or without email, gets Unlock (`LockedKind` is
  `error`, `offline`, `unsupported`; `PairingFrom` only `unlock`), while `prepareAccount(guest: isAnonymous)` still
  sets an account without email up with no key shown. The welcome (`lib/entry/entry_screen.dart`) is Wambi,
  "Start" (`entry.start`, `POST /auth/sign-in/anonymous`) and "I already have an account" (`entry.haveAccount`, a
  link to `/entry/email`). Offline, "Start" (`SessionController.startGuest`, ruling 8) opens a provisional vault
  only when new users are known to be encrypted (`newUsersEncryptedProvider` in `lib/api/server_url.dart`: the
  build define `WAMBITO_NEW_USERS_ENCRYPTED`, `newUsersEncryptedByBuild` in `server_address.dart`, or
  `wambito.server.<host>.newUsers` = `encrypted`, written when `GET /v1/me` first says an anonymous user is
  `preview`); else `NeedsConnection` (`lib/entry/needs_connection.dart`, keys `entry.needsConnection`,
  `entry.tryAgain`) and nothing is made. Provisional (`SessionState.provisional(localId)`, `SessionStatus.provisional`,
  no token: the jobs, the widget and capture see it signed out; no sign-in, the entry routes go home) the screens'
  `/v1` is the vault of `lib/local/provisional.dart` (`openProvisionalVault`: id `local-<uuidv7>`, held
  `provisional`, seeded from the hints; no keys, no sync; `provisionalVaultProvider`, a `FinanceGuard` after it), and
  Settings shows only the preferences and a line (`settings.provisional`: `provisionalWaiting`, or
  `ProvisionalBlock.plainServer` / `noGuests`). `promoteProvisional` (app.dart's first hook: start, resume, every
  minute) is `adoptVaultIntoNewUser(localId, …)` with its token under `session.provisionalToken` and the app's vault
  stopped before the carry: `adopted` signs the new anonymous user in (captures re-tagged from the local id);
  `plainUser` deletes that empty user (`DELETE /v1/me`, else a sign-out), keeps `newUsers` = `plain <build> <day>`
  (no new probe that day by that build), keeps the vault held and is tried again only at the next start; a 403 is
  `noGuests`. A kill after the carry forgot the vault but before the sign-in: `openProvisionalVault` never remakes a
  missing file while `session.provisionalToken` is kept (`ProvisionalVaultGone`), and the next promotion only signs in. Signed out, the email screen links (`entry.useRecoveryKey`) to the recovery-key sign-in
  (`lib/entry/recovery_sign_in_screen.dart`, route `/entry/recovery`, signed out only; keys `recovery.input`,
  `recovery.submit`, `recovery.paste`; the field is Unlock's): `SessionController.signInWithRecoveryKey` parses the text as Unlock does
  (`keysParseRecoveryKey`; one that does not parse is `bad_recovery_key`, nothing sent), posts only `recoveryVerifier`'s
  `lookup`/`auth` (`AuthApi.recoverySignIn`, zeroed once sent; 401 `recovery_key_invalid`, 429 `retryAfter`), then
  holds the parsed 16 bytes in `signInRecoveryKeyProvider` (`SignInRecoveryKey`: memory only, one take, zeroed by a
  failed sign-in, a sign-out or an expiry; never a `String`). The gate takes it at every check
  (`VaultGateDeps.takeSignInRecoverySecret`) and tries it once through `keys.unlockWithRecoverySecret` on an account
  with wraps and no keys here, before Unlock, zeroing it either way; a failure shows `Unlock(error: …)`. Opened that
  way, the vault marks `recoveryKeySavedAt` when it was null. A passkey sign-in (`signInWithPasskey`,
  `signInWithAvailablePasskey`) asks for the PRF too (`prf.dart` `withPrfExtension`, read back with `prfOfAssertion`):
  the PRF waits in `signInPrfProvider` (`lib/vault/sign_in_prf.dart`, `SignInPrf`: memory only, for the account the
  server named, one take, zeroed by another account's take, a failed sign-in, a sign-out or an expiry, wherever
  `signInRecoveryKeyProvider` is cleared, and by `vaultGateProvider` once the account is known to be `plain`: no vault
  to open), and the gate's `takeSignInPrf` tries it on the account's passkey wrap before
  Unlock. A passkey touch here (that sign-in, or Unlock's button limited to the account's passkey ids) that gives no
  PRF notes `UnlockHint` (`lib/vault/unlock_hint.dart`, pref `wambito.unlock.no_prf.<userId>`, a boolean; cleared when
  a passkey's PRF opens the data, kept by a sign-out, forgotten by Delete account). `Unlock` carries `noPrfHere` (that
  hint) and `passkeyWrap` (`keys.hasPasskeyWrap`, true when the wraps cannot be read); going back to Unlock from an
  open vault (`removed`, `unverified`) shows it at once with the last known means and refines them; pairing's back
  (`leavePairing`) shows the last known means, which a `no_prf` touch on Unlock sets to `noPrfHere` and a passkey that
  opens the data clears. The other side of a pairing is
  `lib/settings/security/approve_device_screen.dart` (`ApproveDeviceScreen({pairing, onStartAgain, onDone})`, twin of
  `ApproveDevice.tsx`, titled "Approve a new device"): the confirmation only. Its entry is
  `connect_device_screen.dart` (`ConnectDeviceScreen`, Settings → Security → "Connect another device", below), which
  takes the code or a Scan (`lib/scanner/qr_scanner.dart`: `QrScanner` over `wambito/scanner`, `qrScannerProvider`;
  `isAvailable`, `scan({prefixes})` → the first QR with one of `prefixes` (channel argument `prefixes`; default
  `[pairQrPrefix]`; "Connect another device" asks both, the link-opened sign-in screen `[signinQrPrefix]`; the native
  sides know only those two), or null for a close or a refused permission) and hands the found `ApproverPairing`
  here; then the number, then "They match"; "Start again" goes back to the entry. It cancels its `ApproverPairing` (the ephemeral private key) on Cancel, "They do not match", a
  failure, back and dispose; only a finished approval lets go of it. The camera and its permission open only inside
  `scan`. Settings → Security (`lib/settings/security/`, `preview` accounts only, the same section with or without email):
  `security_api.dart` (`SecurityApi`, `liveSecurity`, `securityApiProvider` (null without an open vault), `securitySnapshotProvider`:
  wraps, own id, revoked, verified, unreadable), `security_model.dart` (`deviceRows`, `passkeyRows`, `hasPasskeyWrap`, `anyPasskeyWrap`),
  `security_section.dart` (devices, Remove, "Connect another device" `security.connect`, "Clave de recuperación" `security.newKey`,
  "Change keys" `security.changeKeys`),
  `connect_device_screen.dart` (`ConnectDeviceScreen`: one entry for a web sign-in and a device to approve; one scan
  takes `wambito://pair?` and `wambito://signin?` and goes by the prefix; a typed code is looked up with
  `findSigninRequest` first (it posts nothing) and, on `bad_code` only, with `findPairing`; neither shows
  `connectDeviceBadCode`, offline and the rest are said under the field; then it shows `ApproveSigninScreen(found:)`
  or `ApproveDeviceScreen(pairing:)`, whose "Start again" comes back; registered in `openSigninApprovalsProvider`
  while open; a request found after it went away is cancelled),
  `approve_signin_screen.dart` (`ApproveSigninScreen({qr, found, onStartAgain})`, also at `/settings/signin?qr=` for
  a link (with its own code field and Scan for "Start again"), or handed a found request by "Connect another device": "Sign in on
  **{label}**?", "Only scan a code you see on **{host}**" (`serverUrlProvider`'s host), Approve/Cancel, the number and
  "They match" after a typed code or for a link-opened QR (ruling P18: any app can send the link, so it is
  unauthenticated intent; it also shows `signin.fromLink`); the host line is the trust signal, the label is quoted
  and muted; Approve is off for `signinApproveDelay` (1 s) after a request appears; a seal whose pickup cannot be
  seen shows "Sent"; through `SecurityApi.findSigninRequest`; registered in `openSigninApprovalsProvider` while
  open; cancels on every way out; with no open vault it only says so), `remove_device_sheet.dart` (confirm only: `SecurityApi.removeDevice`
  = `DELETE /v2/keys/{id}`, a 404 counts as removed, `offline`/`failed` keep the sheet; a toast "{name} no longer has access",
  or, with `suggestChangeKeys`, a done step suggesting "Change keys"), `change_keys_sheet.dart` (`ChangeKeysSheet.open`: the
  web's "Change keys", `rotate(remove: [])` with the typed key or a new one through `RecoverySetupPage`),
  `recovery_setup_page.dart` (the new key's setup screen: shown and checked before `commit()`, no way out after a failed save).
  `signin_notice.dart` (phone-first spec 8.3, ruling 16): `newDevices`, `SeenDevicesStore` (`wambito.vault.<userId>.seenDevices`),
  `showSigninNotice`, and `SigninNoticeHost` (in `app.dart`'s `builder`, last of the start and resume hooks): with the vault Ready and
  home free it says "A session was opened on {label}" for any device wrap not this phone's and not in the last look, browsers and
  phones added by pairing alike, and the approving phone too (no special case: the first look records silently). "That wasn't me"
  asks `confirmSensitive` (with `noKeyYet` from `noKeyToTypeYet`, as Remove), then opens `RemoveDeviceSheet` for one device (`suggestChangeKeys`: its done step opens
  `ChangeKeysSheet`), or pushes `/settings` for several; "OK" and "That wasn't me"
  record the look, closing the sheet any other way does not. A `plain` account has no `SecurityApi`, so no `/v2/keys` call.
  Remove, "Change keys" and "New recovery key" (making it and showing it) ask `confirmSensitive` first, a guest who never saved a key
  with `noKeyYet` (`security_section.dart` `noKeyToTypeYet`: never asked for a key they never saw) (D17: no key is made or shown before it passes;
  "Change keys" from a removal's done step rides on that removal's lock); approving a device is not guarded. After a rotation
  commit the session's `reloadKeys()` runs; a commit that fails is retried on the same `PreparedRotation` (never a new one); a
  prepared rotation or new key the person gives up is `forget()`ten (zeroes the held DK / verifier hashes). The passkeys card says
  "Opens your data" per passkey, offers "Turn on" (`evaluatePrf` + `addPasskeyWrap`) and adds a new passkey with its wrap
  (`SettingsPasskeys.add(prf:)`: PRF from the registration, else a second touch; `PasskeyPrfUse.onNoPrf` is told when
  the passkey itself gave none, never for a cancelled second touch or a wrap that failed to save, and the card then says
  `settingsPasskeysAddNoPrf` at once as text that stays, `settings.passkeys.addNoPrf`, the passkey kept). `router.dart`: `VaultRoute` (`vaultRouteOf`): a signed-in `preview` account whose
  gate is not Ready goes to `/unlock` from every route except `/auth/verify`, `/entry*` and `/debug/*`;
  while the mode is unknown (nothing kept) the `/loading` route; a mode nobody could tell is
  Locked(offline) with a retry. Sign-out and a deleted account (`session.dart`) wipe the vault
  (`forgetVault`), the kept account and mode, before the token goes; Settings asks
  `confirmUnsyncedSignOut` (`unsynced_sheet.dart`) first, at a sign-out and before changing server.
  Before ending the session, `signOut` deletes this phone's own device wrap (`AuthApi.deleteDeviceWrap`,
  `DELETE /v2/keys/{deviceWrapId}`, so Settings → Devices keeps no leftover row): only a `preview` account
  with a kept wrap id whose vault is not held; both calls share one `signOutWait` budget and every failure is
  ignored (the wrap stays). A 401 / `sessionExpired` never deletes it. Tests: `test/api/session_vault_test.dart`.
  A 401 is told apart by its code (phone-first spec 10, `lib/api/unauthorized.dart`: `Unauthorized`
  `deviceRemoved`, `userDeleted`, `expired` = `unauthenticated` or anything else; `unauthorizedOf(code)`,
  `unauthorizedOfError(dio)`). `GET /v1/me` at start (`AuthApi.standing(token, userId:)`), in
  `freshVaultAccountProvider` and in the gate's `sessionUserId` sends `x-wambito-user` with the account kept for
  the session (ruling 17), so a deleted user answers `user_deleted`; the sync's 401 (`SyncProblemCode.userDeleted`,
  `deviceRemoved` with status 401, else `unauthorized`) and `/v2/keys`'s (`KeysError` `device_removed`,
  `user_deleted`, `unauthenticated`, status 401) carry it too, and `OpenVaultOptions.onUnauthorized(kind)` hands it
  on. Everything ends in `SessionController.sessionEnded(token:, kind:)` (`_refresh` at start, the gate's
  `signInAgain(kind)`): `expired` is `sessionExpired` (the session ends only: the vault, its keys and the kept
  account stay for the same account's next sign-in, which pushes the outbox; another account's sign-in sweeps
  them, and so does a signed-out start unless they are the account kept last, `_sweepSignedOut`);
  `deviceRemoved` wipes the vault, the home cache and the widget's figures, then signs out; `userDeleted` adopts
  the vault into a new anonymous user (`lib/local/adopt.dart`, below). A `plain` account (or one whose mode was
  never kept for the session) gets `sessionExpired` whatever the code. Only a sign-out, a removed device and an
  empty deleted account's vault wipe the vault.
  `lib/local/adopt.dart`: `adoptVaultIntoNewUser(oldVaultId, AdoptDeps)` → `AdoptStep` (`adopted`, `plainUser`,
  `waiting`), the routine Task 11 reuses: the new user's token kept first (`AdoptDeps.keptToken/keepToken`; a kept
  one is reused, so a crash never makes a second user), the hold's target = the new id, `plainUser` stops there,
  `prepareAccount(guest: true)` (a hidden recovery wrap; the nudges start over), then under the old vault's lease and
  with the app's writes into it stopped (`stopWrites` closes its open session) `carryRecords(adopt)` into the new
  user's vault (opened on its own: nothing seeded), then the old vault forgotten; offline (or a 5xx) before the carry
  is `waiting`. `adoptOrphan(oldUserId, deps)` → `AdoptOutcome` (`adopted`, `wiped`, `waiting`): holds the vault
  `orphaned` first; no data (ruling 18: no live transaction, recurrence, budget or merchant, and no capture still
  queued for that user: `hasQueuedCaptures` = `AutoCapturePlatform.hasQueued` over `takeQueued` on the app's
  `wambito/capture`, read only; a `PlatformException` counts as captures, no Android side as none) and no adoption
  under way wipes it and signs out (`onWiped`); else the routine, then `onAdopted` (the session becomes the new user's,
  taking the deleted user's queued captures over: `captureHandoverProvider.keep` then `_signedIn(capturesFrom:)`)
  and the kept token goes. `resumeAdoption(deps)` (`adoptionResumeProvider`, watched in `app.dart` before the
  merge's: at start and on resume) goes on with every `orphaned` hold of `listVaultHolds` when `mayResume` allows
  (signed out, or still in that account's session); a vault in `unreadable` is left alone. `adoptDepsProvider`
  (tests override it); adoptions run one after the other, never one in place of another
  (`SessionController._adoption`), and a 401's adoption queued behind another runs only while the session is
  still that dead token. `onAdopted` waits for `sendQueued(newUserId, from: oldUserId)` itself, so the queue is
  never left tagged to the deleted user. The gate never opens a vault held `orphaned` (`refuseAdopted`, before and
  after `openVaultSession`, through `vaultHoldReaderProvider`): it asks the adoption to go on and shows Locked
  `offline` (`adopting`), or `LockedKind.plainServer` (`vaultLockedPlainServer*`) when the adoption stopped at a
  `plain` new user (`adoptionNeedsEncryptedServer`, kept in `adoptionNeedsEncryptedServerProvider`, whose change makes
  a Locked gate check again by itself). Tests: `test/local/adopt_test.dart`. A 423 `vault_locked` save
  is retried (`canRetrySave`), never dropped. Tests of screens that are not about the vault pass
  `plainAccount()` (`test/support/plain_account.dart`) so the account is `plain`.
  What stays out for a `preview` account (export, import) shows `ComingSoonNotice` ("Próximamente con cifrado",
  `comingSoonWithEncryption`; `isPreviewProvider`, `preview.dart`) and sends or fetches nothing (`localUnavailable`
  in `local/backend.dart`). The assistants work as for a `plain` account: `/v1/me/assistants*` is not served by the
  vault and goes to the server with the session's bearer and `x-wambito-user` (`assistantsRepositoryProvider`); a
  revoke refused with 409 `session_changed` revokes nothing and calls the gate's `sessionChanged()`.
  `preview_sync.dart` (`previewSyncProvider`, watched in `app.dart`) writes the mode where native code
  reads it (`wambito/notices` `setEncryptionMode {mode, owner}`, keys `wambito.encryption.mode`: `plain`, `preview`,
  `unknown` while the account is not known, and `wambito.encryption.owner`: the user id; both cleared on sign-out; untouched while the session loads),
  tells `WidgetSync` (`modeChanged`; `vaultOpened`/`vaultChanged` follow the open `VaultSession`, `session.backend`,
  and the widget is drawn from the vault by `home/vault_widget.dart` `writeVaultWidget`: 2 s after each commit, the
  snapshot carries `owner` = the user id; until the vault is open a `preview` widget is the signed-out one, no line).
  The headless run draws it too (`background/widget_effect.dart`, even offline). `RefreshWorker` for `preview` calls
  no API: it asks `SyncScheduler.now` (`sync asked`), and a snapshot whose `owner` is not `AccountMode.owner` becomes
  the signed-out one (`owner mismatch`). `HomeWidgetPreferences.xml` and `wambito.notice.duelist.xml` are excluded
  from backups (`backup_rules.xml`, `data_extraction_rules.xml`). It also calls the capture
  channel's `clearQueue()` once. Native: Android `account/AccountMode.kt` (prefs `wambito.encryption`),
  asked first by `SendCapturesWorker`, `ConfirmCaptureWorker`, `CaptureListener`, `RefreshWorker` and
  `DueWorker` (`preview` or `unknown` ⇒ no API call (`RefreshWorker` asks the headless sync); absent = an install from before the vault ⇒ as
  before); iOS `AccountMode.swift` in `WambitoNative` (UserDefaults), asked by `DueTask`. Tests of such
  screens pass `previewOpen()` (`test/support/preview_account.dart`).
- Feel (spec `2026-11-26-hide-amounts-design.md`, Haptics): `lib/feedback/feedback_event.dart` holds every event's
  pattern; phone-only ones besides the ＋/🎤 presses: `pageChanged` (the month picker's arrows), `accountPressed`,
  `segmentChanged` (inside `SegmentedControl`, only on a person's pick), `swipeBounced` and the blinds.
  `hapticProvider` / `context.haptic(pattern)` plays a pattern that is not a fixed event: the swipe's crown. A swiped
  row (`lib/ui/swipe_row.dart`, numbers in `swipe_rules.dart` `SwipeFeel`) clicks once per `detent` (20 px) of travel,
  firmer toward the threshold (`detentScale`), never closer than `detentGap` (25 ms, by the pointer events' time), rolls
  back through the notches on the spring home (underdamped `rowHomeDamping`, its overshoot felt once as
  `swipeBounced`); neither side runs its action by itself any more (`rowRelease` only opens Borrar, Editar or Pagado; a
  tap runs it). Tests: `test/ui/swipe_feel_test.dart`, `test/support/feel.dart` (`pumpFelt`, `feltEvents`).
- `lib/privacy/`: home's eye (spec `2026-11-26-hide-amounts-design.md`). `hide_amounts.dart`: `amountsHiddenProvider`
  (`HideAmounts`, secure-storage key `setting.app.hideAmounts`, read into `InitialSettings.hideAmounts` before the first
  frame; one per phone, survives sign-out). `masked_money.dart`: `hiddenAmount` (`••••`), `shownMoney(hidden, …)`,
  `hiddenAmountsOf(context)` and `HiddenAmountsScope` (at the app's root, in `app.dart`'s builder and the test harnesses):
  `Money` masks itself and every on-screen amount inside a sentence goes through `shownMoney` (chart axis ticks are
  blank and the thousands hint dropped while hidden); typed amounts, the capture preview, the currency sample and the demos
  never mask. `hide_amounts_button.dart`: the eye after home's hero figure (`home.hideAmounts`), with the
  `amountsHidden` / `amountsShown` blinds. Tests: `test/support/amounts.dart` (`expectNoAmounts`, `closeEye`) and a
  closed-eye test in each screen's own test file. The widget's eye is apart (below, `widget/`).
- `lib/protect/`: "Protect your data" (phone-first spec 5.2) for a `preview` account without email. `protect_status.dart`:
  `ProtectStatus` (`recoveryKey`, `passkey`, `passkeyOffered`, `passkeyWithoutPrf`, `done`, `protected`) and
  `protectStatusProvider` (null unless `preview`, anonymous and the vault open; read again on every vault commit);
  step 1 is the synced settings field `recoveryKeySavedAt` (`packages/core` `records.ts` and `lib/core/records.dart`,
  read straight from the vault with `recoveryKeySavedAt(store)`), step 2 a passkey wrap (`anyPasskeyWrap`), never the
  passkey row. `protect_actions.dart`: `protectWithRecoveryKey` (screen lock, then `newRecoveryKey` on the same key
  version, no rotation: it replaces the guest's hidden recovery wrap; `rotated_elsewhere` reloads the keys and makes
  the key again; `canLeave: false` keeps `RecoverySetupPage` until saved) then `markRecoveryKeySaved` (settings record
  in one store transaction, then a sync; Settings → Security's "New recovery key" marks it too);
  `protectWithPasskey` (`SettingsPasskeys.add(prf:)`; with `onNoPrf`, a passkey that itself gave no PRF is kept and
  the caller says `settingsPasskeysAddNoPrf` (home's card in a toast), not the "added" toast). `afterClaim(context, ref)` (spec 7.1, ruling 20): after a
  `preview` guest's claim, `protectWithRecoveryKey(canLeave: false)` when the settings record's `recoveryKeySavedAt`
  is null (read from the vault, never `protectStatusProvider`, which is null once the account has an email), then
  `SessionController.offerPasskey()` (`offerPasskeyFor` when `PasskeyOffer.dueFor` says so): the only passkey offer
  after a claim, `confirmClaim` offers nothing. The key is owed (`KeyAfterClaimMarks`, secure storage
  `wambito.protect.<userId>.keyAfterClaim`, written just before `confirmClaim`, cleared once the key is saved): a key
  that could not be made (lock refused, offline) stops there, no offer; a kill on its page, or that, brings the page
  back when the vault opens with home there (`resumeKeyAfterClaim`, from `HomeScreen`). For a `preview` account with
  its vault open the offer page makes the passkey with `protectWithPasskey` (PRF wrap; a passkey that gave no PRF
  is `PasskeyOfferOutcome.addedWithoutPrf`: the offer shows `settingsPasskeysAddNoPrf` as text that stays and "Seguir",
  `offer.continue`; a PRF whose wrap failed still toasts `protectPasskeyNoPrf` on the way home); otherwise `registerPasskey`. The email screen runs it under `claimFinishingProvider`, which keeps
  `/entry/email` open past the router's "no email screen once there is an email" (`sessionRedirect(finishingClaim:)`).
  A `preview` guest's email_taken asks `askMerge`; yes is `MergeController.begin` then `sendCode(replaceGuest: true)`,
  the code is `verifyCode(keepCapturesOf: guestUserId)`, and backing out of it ("Usar otro correo", back) is
  `MergeController.cancel()`; no changes nothing. The preview `/progress` says what an email adds
  (`protectEmailTitle`, `protectEmailLead`, `progressPreviewBody`) and has no passkey section. A `plain` guest's claim
  and email_taken are today's. Tests: `test/entry/claim_preview_test.dart`. `confirmSensitive(noKeyYet:)`: with no screen lock and no
  saved key there is nothing to type, so it goes on (ruling 3). Settings has no "Protect your data" block: a `preview` guest's ways back (passkeys,
  recovery key, email) are in Cuenta y seguridad, whose menu row (`settings.menu.account`) says
  `settingsMenuAccountUnprotected` ("Sin proteger") while `protectStatusProvider` says nothing is done; a `preview`
  guest has no `settings.saveProgress`; home's menu has `home.createAccount` ("Crear tu cuenta", to `/progress`) instead
  of `home.saveProgress` (this replaced ruling 21's "nothing in the menu"). Tests: `test/protect/`
  (`fakes.dart`: `FakeVault` on a memory store).
  `protect_card.dart`: home's nudge (`ProtectCard`, key `home.protectCard`, the last card of home's carousel:
  `NudgeCarousel` in `home_widgets.dart`, key `home.nudges`, dots `home.nudges.dot.<i>`; its cards, in order, are
  `home.nudge.capture` (`captureNudgeProvider` in `home/nudges.dart`: Android until a source is on with notification
  access, the iPhone until `configured`; none without the capture channel; opens `/settings/capture`),
  `home.nudge.import` (no movements at all) and `home.nudge.agents` (ChatGPT, Claude and Grok logos;
  `agentsNudgeProvider`: a guest, or no grant listed; opens `/settings/agents`, whose guest view has
  `settings.agents.createAccount` to `/progress`), each put away by "Ahora no" (`Nudge`, `home.dismissed.<user>.<id>`),
  asked again on resume and back from its screen); `WidgetCard` waits while it shows; buttons `protect.cardGo` = a passkey where the phone has them (`protectWithPasskey`: "Activar Face ID" on the iPhone,
  "Activar huella" elsewhere), else the recovery key, then `protect.cardLater`). `protectCardProvider` is true while
  `protectStatusProvider` says no step is done and `protectCardDue` says so: first after 7 days since `firstOpen`
  (written at the first evaluation) or 10 live transactions in the vault, then 14 days after the first "Not now",
  30 after the second, every 30 after that. State (`ProtectCardState`: `firstOpen`, `lastDismissed`, `dismissals`)
  is JSON in secure storage `home.protect.<userId>` (`ProtectCardStore`; tests use memory). `leaving_warning.dart`:
  `warnUnprotectedLeaving` (keys `unprotected.protectFirst`, `unprotected.signOutConfirm`, `unprotected.serverConfirm`),
  used by Settings' sign out and server change for a `preview` guest with neither step done ("Protect first" opens
  the recovery key and leaves nothing); with a step done there is no warning; with the passkey wraps unreadable
  (offline) the sheet adds a note instead of claiming there is no passkey. A `plain` guest keeps `warnGuestLeaving`.
- `lib/merge/`: merging this phone's anonymous `preview` account into an existing email account (phone-first spec
  7.2). `merge_offer.dart` `askMerge(context, email)` (the question and "this phone's recovery key stops working",
  `merge.yes`); `merge_controller.dart` `MergeController` (`mergeControllerProvider`, states `MergeIdle`,
  `MergeSigningIn`, `MergeWaitingUnlock`, `MergeCurrencyStop(phone, account)`, `MergeUploading(pending)`, `MergeDone`,
  `MergeFailed(code, carried)`): `begin(email)` keeps the anonymous token (`wambito.vault.<anonId>.mergeToken`) and
  holds its vault `merging` (target = the email) before any code is sent; the caller then signs in with
  `replaceGuest: true`. `run()` (once the account's vault is Ready, `mergeTargetProvider`, read through `ref.container`: it watches
  the controller, so a `ref.read` is riverpod's debug-mode dependency loop): currency check
  (`currencyOf`; a difference stops before any write), `carryRecords(mode: merge)` under the old vault's lease, then
  `meta.mergeCarried` in the old vault (never carried twice: one of `mergedIdsOf`'s ids already in the account's vault
  also counts as carried, so a crash before the mark never reruns it), sync until `pendingChanges() == 0`, every carried record with a
  server version (`VaultSession.serverVersion`; one refused for good, `id_taken` or given up, is `MergeFailed('refused')`
  and nothing is deleted), then `AuthApi.deleteUser` (`DELETE /v1/me` with the kept token; 401 = done),
  `forgetVault(anonId)` and the token key. The email sign-in finds the merge through `mergeSignInProvider` and keeps the
  guest's queued captures (`MergeController.guestUserId`).
  The old vault is read on its own connection (`SqliteStore.open(id, background: true)`, no keys). `cancel()`
  (ruling 10): after the sign-in `SessionController.returnToGuest(token, guestUserId:)` (the guest session written
  first, then the email account's vault forgotten by the id learned for that session, then its server sign-out, not
  waited for), then the hold goes; refused once carried. `keepAccountOnly()` marks `meta.mergeDiscard` in the old vault,
  then deletes the anonymous user and its vault and carries nothing (a later run finishes it the same way). `mergeResumeProvider` (watched
  in `app.dart` before the seen ping) resumes from `listVaultHolds` at start, on account changes and on resume (a
  hold whose file is unreadable, or without its token, is left alone); still in the phone's own session the hold
  stays (the email's link may come). `mergeBlocksAppProvider` keeps the router on `/merge` (`MergeScreen`:
  progress, the currency stop with `merge.cancel` and `merge.keepAccount` + `merge.keepAccountConfirm`) while it
  waits for the account's vault, at the currency stop and after a failure before the carry; Unlock shows
  `unlock.mergeWaiting` and its sign-out calls the merge off. Tests: `test/merge/`.
- `lib/search/`: `/search` (`SearchScreen`, twin of `apps/web/app/features/search/`), opened by the
  magnifier in home's header (`home.search`). `searchControllerProvider` (`search_controller.dart`)
  holds the filters and results: text debounced 300 ms, kind, categories and status searched at once,
  only the latest request lands, `loadMore` waits for a pending debounce, `retry` repeats what failed
  (a page or the first page/refresh); text capped at 100 characters, categories at 20.
  `SearchRepository` (`search_repository.dart`) is `GET /v1/transactions` with `totals=true`; the
  totals line hides when the server sends none. Its day headings carry the month, and the year when it
  is not this one (`formatDayInMonth`: results run across months). The screen uses home's categories (archived too),
  loads the next page when the end is near, and after `openEditSheet` (replaceable in tests with
  `searchOpenEditProvider`) calls `refresh()`. Tests: `test/search/` (fake repository through the provider).
- Deep links `wambito://{add,capture,due,progress,home,review,signin}` (`lib/launch/launch_links.dart`);
  `wambito://review` and `wambito://review/<id>` (one segment, `launchReviewIdOf`) push `/review` or
  `/review/<id>` over home, which opens that transaction in the editor. `wambito://signin?id=…&key=…`
  (`LaunchAction.signin`, `launchSigninQrOf`: the exact QR) pushes `/settings/signin?qr=` over home only while
  `securityApiProvider` is non-null (an open `preview` vault) and no approval screen is open
  (`openSigninApprovalsProvider`); locked, `plain`, malformed or during an approval, it is dropped (rulings 14, P18).

## Android (`android/app/src/main/kotlin/com/wambito/app/`)

- `MainActivity.kt`: a `FlutterFragmentActivity` (`local_auth`'s prompt needs a `FragmentActivity`, so request codes
  must fit 16 bits: all do) that takes the launch link. The themes (`styles.xml`, `values-v31`) inherit
  `Theme.AppCompat.NoActionBar`, as `local_auth_android` asks for Android 8 and below. The screen lock is Dart only:
  `lib/security/screen_lock.dart` (`ScreenLock`, `LocalAuthScreenLock`, `screenLockProvider`, `confirmSensitive`:
  lock passed → true, closed → false, no lock → a sheet asking the current recovery key through `checkRecoveryKey`);
  `USE_BIOMETRIC` comes from `local_auth_android` and is required by `check-permissions.sh`, `USE_FINGERPRINT` is declared with
  `maxSdkVersion="28"` (androidx.biometric on Android 8 and 9, R16); iOS has `NSFaceIDUsageDescription`. Channels:
  `wambito/*`, registered in `MainActivity.kt`; names match the Dart constants (rename both at once).
- `scanner/`: `wambito/scanner` (`isAvailable`, `scan`): `ScannerChannel` asks the `CAMERA` permission at scan time
  only (a refusal answers null) and starts `ScannerActivity` (not exported): CameraX `Preview` + `ImageAnalysis`
  (keep-only-latest) feeding `decodeQr` (ZXing core on the Y plane, `QrDecodeTest`); the first text `acceptsQr`
  for the call's `prefixes` (`ScannerPrefix.kt`: `qrPrefixesOf` keeps only `wambito://pair?` and
  `wambito://signin?`, the pairing one by default; `ScannerPrefixTest`) goes back, via `EXTRA_PREFIXES`. CameraX 1.6.2 (camera2, lifecycle) and ZXing core 3.5.4 are pinned exactly; no `camera-view` (it brings media3
  and Guava): the preview is a `TextureView` fed by a hand-written `SurfaceProvider`; never `camera-mlkit-vision`, ML Kit or
  `mobile_scanner` (`check-no-google.sh`). camera-core's bundled libyuv has its BSD-3 notice in About. Its two words are `scanner_hint` / `scanner_close` in `strings.xml`.
- `widget/`: Glance widgets via home_widget; the widget's own hide choice is `WidgetChoice.kt` (keys
  `wambito.widget.hideAmount` and the mirrored vibration switch `wambito.widget.vibration` in `HomeWidgetPreferences`;
  Dart's `lib/home/widget_choice.dart` `WidgetPrefsFlagStore` copies the old secure key `setting.widget.hideAmount` once,
  unreadable = hidden), written by Settings' switch and by the widget's eye (`ToggleHideAmount.kt`, a Glance
  `ActionCallback`: flips it, plays `haptics/Blinds.kt` through `haptics/Haptics.kt` unless vibration is off, redraws;
  `test/tooling/blinds_android_test.dart` keeps the blinds equal to Dart's); every snapshot writer reads the key at
  write time and the app reloads it on resume (`widgetChoiceReloadProvider`); the figure is a bitmap in home's hero face (`FigureBitmap.kt`:
  Fredoka 700 read from the APK's `flutter_assets`, bold system face if missing, white and tinted `ink`, shrunk to
  `figureRoom` then cut); ＋ and 🎤 are `LedgeButton`s (the `widget_button` shape tinted `brand` over a `brandEdge`
  ledge; icons `ic_widget_add`/`ic_widget_mic` are `icons.json`'s `plus`/`mic`, kept equal by
  `test/tooling/widget_icons_test.dart`); the picker previews `res/drawable-nodpi/widget_preview_{small,medium}.png`
  are drawn by `WidgetPreviewsTest` (Robolectric native graphics) and copied by `scripts/gen-widget-previews.sh`:
  run it after any change to the widget's look, never hand-edit them; `notices/`: WorkManager `DueWorker`/`GuestWorker`,
  local notices only. The 45-day guest warning is a `plain` guest's: for a `preview` account `NoticeSync` cancels it,
  `GuestWorker` posts nothing and Settings hides its switch (an encrypted guest is kept 12 or 24 months). A `preview` account's "Hoy vence…" is computed in Dart from the vault
  (`lib/notices/due_list.dart`: the app's `NoticeSync` and the headless `due` effect, `lib/background/due_effect.dart`)
  and handed over as `scheduleDueList {zone, language, owner, days}` (14 days, replaced whole);
  `DueList` keeps it in prefs `wambito.notice.duelist` (excluded from backups) with its owner, and `DueWorker`
  posts today's entry at 9:00 without asking the API, but nothing (and clears the list) when that owner is not
  `AccountMode.owner` or either is null; iOS schedules one `UNCalendarNotificationTrigger` per day
  (`DueSchedule`, ids `wambito.due.<date>`) and `cancelDue` removes them; `capture/`: the queue of captures parsed from bank notifications
  (`CaptureQueue`: each item tagged with the account id it was captured for, the prefs' `owner`
  then; `adopt(userId)` drops the items of another account or of none, old untagged items included;
  only the owner's items are sent, and only while the session mark matches `ownerMark`, which
  `sendQueued` stores), `CaptureApi` (`POST /v1/captures`, confirm; 408, 429 and 426 are retried, as are a capture's 403 and 404) and WorkManager `SendCapturesWorker`
  (`CaptureHooks` replaces the session and the notifier in tests). The notification text is never
  queued, sent or logged. `CaptureListener` (a `NotificationListenerService`) reads only the packages
  enabled in `CaptureSettings` (prefs `wambito.capture.sources`), hands them to `BankParsers` (`RevolutParser`
  and `GoogleWalletParser`, expenses only in pt, it, en and es; `ActivoBankParser`, in pt: money sent and payments
  from the title ("Enviou", "Pagou") as expenses, a transfer received ("Transferência recebida", its amount
  in the text, "euros" as a word) as income, merchant "ActivoBank": none of them names who paid or got it); one strict line per language and
  payment kind, sharing `Money` (comma or point decimal, any thousands separator); each line says
  where it comes from: seen on our phone (pt), another project's capture or tests (it, en) or nothing
  yet (es), so a new language needs a real sample; income returns null until samples exist (ActivoBank's transfer received is the first); a parser
  that throws drops the notification) and queues
  the result; `CaptureChannel` is `wambito/capture`: `status`,
  `setSource`, `openAccessSettings`, `openAppInfo`, `clearQueue` (on sign-out: items and owner),
  `sendQueued` (`{userId}`, after a sign-in: `adopt` + send), `dismiss` (`{ids}`, confirmed in the
  app) and `keepOnly` (`{ids, before}`: `reviewProvider` sends every read under a full page; capture
  notifications of other ids posted before `before` go, so confirms on the web or by an assistant clear too). `CapturePoster` (the
  default `CaptureHooks.notifier`) posts the silent notification per detected transaction (title "Wambi", small icon
  `ic_notice` = Wambi's face cut from `ic_launcher_monochrome.xml`) on channel
  `wambito.capture` (LOW; id = `notificationId(transactionId)`, so a merged answer updates it, and one
  already confirmed (`needsReview` false) is `dismiss`ed instead; a group
  summary from 2): "Bien" is an immutable broadcast to the non-exported `ConfirmReceiver` →
  `CaptureScheduler.enqueueConfirm` → `ConfirmCaptureWorker` (one unique job per transaction,
  `wambito.capture.confirm.<id>`, KEEP; POST review, then cancels the notification; a 4xx other than
  401/408/429, 404 included, drops it; at most `MAX_ATTEMPTS` = 8 runs, then the notification stays
  for another tap), "Cambiar" opens `wambito://review/<id>` through the launch alias. On an encrypted
  account "Eliminar" (`RemoveReceiver`, actions `…capture.DELETE`/`UNDO`) queues the id in
  `CaptureQueue.deletes` and swaps the notification for "Quitado: …" (tag `wambito.capture.removed`, no
  group, so `keepOnly` and the summary leave it) with "Deshacer", which posts the capture again, takes
  a waiting delete out and always queues a restore (a run may already hold the delete);
  `EditCaptureWorker` (`wambito.capture.delete.<id>` / `.restore.<id>`) runs `captureMain`, which
  applies deletes, then restores, then confirms (`runBackground`). Words in
  `CaptureText` (strings `capture_*`, language from `NoticeSettings`). Voice: Vosk, never Android's SpeechRecognizer
  (`voice/VoiceChannel.kt`, `wambito/voice` + `wambito/voice/events`; models kept per process by
  `ModelCache`: `VoiceModels` for Vosk, `PreciseModels` for the precise model keyed `path#language`: Canary for es/en, Parakeet for it/pt,
  told apart by its `joiner.int8.onnx` (`kindOf`)). With
  `precisePath`/`language` in the listen args the recording is kept in memory (`PcmBuffer`, 30 s max,
  never on disk, sent or logged) and `Refine` re-transcribes it on release (waits ≤ 3 s for a loading
  model): events `refining`, then `refined {text}` or `refine_failed {code: timeout|failed}`, between
  Vosk's `result`s and `done`; methods `deviceQualifies({minRamBytes?})` (Parakeet asks 5 GiB, else 3), `warmUp`/`isWarm` with `precisePath`/
  `language`, `releaseModels` frees both. `CanaryRecognizer` and `ParakeetRecognizer` are in `src/precise` only. Passkeys: androidx.credentials.

## iOS (`ios/`)

- `ios/Runner/`: one Swift folder per channel, all registered in `AppDelegate.swift`
  `registerChannels(messenger:)` (called from `didInitializeImplicitFlutterEngine`); names match the
  Dart constants, as on Android. The app uses a UIScene `SceneDelegate` (a `FlutterSceneDelegate`),
  so a link arriving on a scene reaches Dart through `LaunchSceneHandler` (in `Launch/`), not
  through `AppDelegate`.
  - `Device/`: `wambito/device` (`timeZone`, `openUrl`, `appVersion`, `excludeFromBackup`, and `widgetInstalled`/`widgetPinSupported`/`pinWidget`, always false); `Haptics/`: `wambito/haptics` (`vibrate`);
    `Sounds/`: `wambito/sounds` (`preload`, `play`); `Launch/`: `wambito/launch` (`take`, the
    `wambito://` links and the Universal Links of `app.wambito.com`); `Files/`: `wambito/files`
    (`pick`, `save`, `share`, `clearShared`: CSV import and export, share sheet);
    `Scanner/`: `wambito/scanner` (`isAvailable`, `scan`: `AVCaptureMetadataOutput` for `.qr`, full screen;
    `QrPrefix.of` / `QrPrefix.accepts` in WambitoNative take the call's `prefixes` as Android does;
    `CameraAccess.state` in WambitoNative maps the permission; `NSCameraUsageDescription` in `InfoPlist.strings`);
    `Passkeys/`: `wambito/passkeys` (`isSupported`, `get`, `getAvailable`, `create`:
    AuthenticationServices); `Notices/`: `wambito/notices` (`scheduleDue`, `scheduleDueList`, `cancelDue`,
    `scheduleGuest`, `cancelGuest`, `permission`, `requestPermission`), local notices only
    (`UNUserNotificationCenter`; `KeychainSession` reads the session `flutter_secure_storage` keeps);
    `Voice/`: `wambito/voice` + `wambito/voice/events`, the same names as Android (`VoiceChannel`;
    `VoiceRecorder` taps the mic, `PreciseRecognizer` runs Canary/Parakeet, `VoiceRun` is one
    take; `SherpaOnnx.swift` is k2-fsa's Swift API for the C library, vendored, Apache-2.0). iOS has
    only the precise model: Dart's `PreciseEngine` (`lib/capture/engine/precise_engine.dart`) is the
    engine there, `modelStoreProvider` is the precise store, the precise offer and switch are off,
    voice needs `preciseEligibleProvider`, and the licences list only what iOS ships.
  - `Capture/` (spec `2026-11-22-ios-wallet-capture-design.md`): `LogWalletPaymentIntent` ("Anotar pago de
    Wallet", iOS 17+, in `WambitoShortcuts: AppShortcutsProvider`; parameters `amount` (`IntentCurrencyAmount`),
    `merchant`, `card`; words in `{es,en,it,pt}.lproj/Localizable.strings`, the default table: the Shortcuts editor reads only that one) queues the payment
    (`WalletPayment.read` → `CaptureQueueStore`, `wambito.capture.queue.json` in Application Support, readable after
    first unlock, out of backups; an item queued with no session goes to the next sign-in) unless the switch is off
    (`CaptureSettings`, UserDefaults `wambito.capture.sources`, unset = on; `wambito.capture.configured`), then
    `CaptureRun.send` runs `captureMain` in `HeadlessRunner` (one run at a time; a finished run refuses what it left,
    8 times then dropped) and `CaptureNotices` posts the silent "¿bien?" (category `wambito.capture`, actions
    `wambito.capture.ok` = Bien, confirmed in the background by `NoticeTaps`, `wambito.capture.change`, and
    `wambito.capture.delete` = Eliminar, which swaps it for "Quitado: …" (category `wambito.capture.removed`, id
    `wambito.removed.<txId>`, action `wambito.capture.undo` = Deshacer); `CaptureQueueStore` keeps `deletes` and
    `restores` beside `confirms`; id `wambito.capture.<txId>`). `CaptureChannel` is the app's `wambito/capture` (`status` with `available`,
    `configured`, `iosMajor`; `setSource`, `sendQueued`, `clearQueue`, `takeQueued`, `ackQueued`, `dismiss`,
    `keepOnly`, `test`, `openShortcuts`), `CaptureQueueChannel` the headless engine's; `SyncTask` sends the queue
    after each sync. Pure parts (`WalletPayment`, `CaptureQueueStore`, `CaptureMoney` = Android's `formatMoney`,
    `CaptureAnswer`) live in `WambitoNative` with tests.
  - Words of the notices: `{es,en,it,pt}.lproj/Notices.strings`, generated from the Android
    `strings.xml` by `dart run scripts/gen-ios-strings.dart` (CI fails when stale; the scanner's two words too), so both phones say
    the same words. `InfoPlist.strings` are the permission texts. `PrivacyInfo.xcprivacy` and
    `Runner.entitlements` (Associated Domains for passkeys and links) live beside them.
  - Adding a channel: a Swift file per area under `ios/Runner/`, one `private var` and one line in
    `registerChannels`. The Runner target is not a synchronized folder group: add every new file by
    hand to `ios/Runner.xcodeproj/project.pbxproj` (file reference, group per area, build file, the
    Sources or Resources phase), IDs unique (grep first).
- `ios/WambitoNative/`: Swift package with the logic that needs no UIKit (`NoticeTimes`, `DueToday`, `DueSchedule`,
  `LaunchLinks`, `ExternalLinks`, `FileTransfer`, `HapticSpec`, `WebAuthnJSON`, and for voice
  `AudioLevel`, `PcmBuffer`, `LiveSchedule`, `LiveText`, `MemoryRule`, `ModelCache`, `ZipExtract`,
  `VoiceSession`/`SessionStep`); the Runner imports
  it. Put new pure logic here with a test in `Tests/WambitoNativeTests/` (`swift test`); a channel
  file stays a thin wrapper. Dart twins (`launch_links.dart`, notice times) are pinned by the same
  cases.
- Signing: the team id lives only in `ios/Flutter/Signing.xcconfig` (git-ignored; copy
  `Signing.xcconfig.example`), never in the pbxproj: `scripts/check-ios-signing.sh` (tested by
  `scripts/test-check-ios-signing.sh`) fails on a team id there or a tracked `Signing.xcconfig`.
  `ios/ExportOptions.plist` is for the release; `.github/workflows/ios-release.yml` builds on a
  `mobile-v*` tag and uploads to App Store Connect (`docs/mobile/ios.md`).
- Native channels on both phones: `scripts/check-channels.sh` (repo root; CI `check`) fails when a
  channel or method Dart calls is missing from the Kotlin or the Swift side; what one phone cannot
  have is listed with a reason in `.github/channel-allowlist.txt` (`ios-impossible`, `android-only`).
- iOS lacks, by design: reading other apps' notifications (capture is Apple Pay through Shortcuts only),
  widgets (the setting is hidden on iOS), and Vosk's live voice (iOS has the precise engine only). Dart hides them when the channel
  or platform is absent.
- sherpa-onnx for iOS: `scripts/build-sherpa-onnx-ios.sh` (macOS, cmake on PATH; run once by hand)
  builds `sherpa-onnx-ios-2.0.1.zip` with upstream's `build-ios.sh`; it lives in the release
  `ios-sherpa-onnx-2.0.1`. `scripts/fetch-sherpa-onnx-ios.sh [--from <zip>]` checks its pinned
  SHA-256 and installs it in `ios/third_party/sherpa-onnx` (git-ignored); run it before any build,
  `swift test` aside (CI and `ios-release.yml` do). `scripts/test-fetch-sherpa-onnx-ios.sh` (CI)
  tests it offline. Runner and RunnerTests link through per-SDK `FRAMEWORK_SEARCH_PATHS` into the
  xcframework slices `ios-arm64` and `ios-arm64_x86_64-simulator`: those names must match what the
  build script produces. A Run Script phase fails the build naming the fetch script when the folder
  is missing.
- Real voice models on iOS (local only, skipped without the variable): from `ios`,
  `TEST_RUNNER_WAMBITO_VOICE_MODELS=<folder with the unzipped voice-models-v2 Canary and Parakeet>
  xcodebuild test -workspace Runner.xcworkspace -scheme Runner -destination 'platform=iOS
  Simulator,name=iPhone 17' -only-testing:RunnerTests/VoiceModelTests`.
- `ios/**` is in `analysis_options.yaml`'s excludes (Flutter writes it on every `pub get` once `ios/`
  exists; keep it committed). Do not run `flutter create` again.

## Generated

- See root `AGENTS.md` (`lib/api/gen`, `tokens.g.dart`, l10n). `scripts/gen-api.sh` needs root
  `pnpm install`, JDK 17, Flutter. ARBs `lib/l10n/app_{es,en,it,pt}.arb`, es is the template.

## Commands (from `apps/mobile`, `export PATH="$HOME/development/flutter/bin:$PATH"`)

- `flutter pub get --enforce-lockfile`, `flutter analyze`, `flutter test --exclude-tags golden,stack` (CI).
- Goldens: `flutter test --tags golden` (`--update-goldens`); on macOS without PingFang set
  `PARITY_PINGFANG` to a `PingFang.ttc` (see `test/support/parity.dart`). CI skips goldens.
- Parity (`docs/mobile/parity.md`, list `test/parity/parity.json`): `pnpm --filter @wambito/web
  parity:fixtures|parity:shots [id]`, `flutter test --update-goldens test/parity`,
  `dart run tool/parity/compose.dart --max 2 [id]`. Known difference: the phone's signed-out email step
  (`signin-*` masters) ends with the "Sign in with my recovery key" link; the web's story gets it with the web
  delivery of phone-first accounts.
- Kotlin: `cd android && JAVA_HOME=<JDK 17> ./gradlew :app:testDebugUnitTest --console=plain`.
- On a real phone that has the store app: `flutter build apk --debug --android-project-arg=wambito.dev=true` builds
  `com.wambito.app.dev` ("Wambito Dev"), which installs next to it (a debug build cannot update a release, and
  uninstalling would delete that phone's vault); with `adb reverse tcp:3000 tcp:3000` and
  `--dart-define=WAMBITO_SERVER=http://localhost:3000` it uses the local stack. Never set by CI or the release scripts.
- iOS (macOS, Xcode): `swift test --package-path ios/WambitoNative`; unsigned build `flutter build ios
  --release --no-codesign`; `scripts/check-ios-signing.sh`, `scripts/test-check-ios-signing.sh`;
  `dart run scripts/gen-ios-strings.dart` after changing a notice string; `../../scripts/check-channels.sh`.
  CI's `ios` job fetches sherpa-onnx, runs the signing guard, `swift test` and the unsigned build. On a device: set
  `Signing.xcconfig`, then `xcodebuild … -destination id=<device> -allowProvisioningUpdates build`.
- Integration tests (emulator + root dev stack): `scripts/run-integration-tests.sh`.
- The vault against the real API (no emulator; root dev stack up with `cp -n .env.example .env;
  NEW_USERS_ENCRYPTED=true docker compose up -d`, and `--build api` after the API code changed: a stale image
  404s the newer routes): `scripts/run-vault-e2e.sh` first checks that a new guest's `/v1/me` says `preview`
  (else it stops: "start the stack with NEW_USERS_ENCRYPTED=true"), then runs three stack tests one after the
  other. The first two share the seeded account, each after `seed:e2e-preview` in the api container:
  `test_stack/vault_e2e_test.dart` (tag `stack`: sign in with the Mailpit
  code, set up through `VaultGate`, add a movement, sync, a second empty phone unlocks with the recovery key) and
  `test_stack/vault_3b_e2e_test.dart` (stage 3b: phone B, signed in on its own session, pairs through `/v2/pairing` (`startPairing`, `findPairing` +
  `approve`); `runBackground` on A saves a queued capture with its `Idempotency-Key` and B syncs and reads it; A
  removes B with `DELETE /v2/keys/{id}` (no rotation): B's wrap is gone and B's next call is 401 (`unauthenticated`, since the seeded account is a plain user let into preview; `device_removed` is for encrypted users); `newRecoveryKey` + `commit` signs in on `/v2/recovery/sign-in` and the old key gets 401
  `recovery_key_invalid`; then, on the same account and phone A, a new phone C pairs, a delete on A is restored
  on C through `POST /v1/transactions/{id}/restore` and A sees it live, and an old client's delete (pushed with
  `body: null`) is `not_found` on C; last, a phone D pairs on session 1, signs in again on session 2 with its vault
  kept, opens (its wrap bound to session 2), and A's removal makes D's next call 401). The third, `test_stack/phone_first_e2e_test.dart`, makes its own users
  (`phone-first-<run>@wambito.test`, new each run): a guest (`startGuest`) protects (`newRecoveryKey`, its
  verifier signs in) and claims an email; a guest of its own merges into an email account through
  `MergeController` in a `ProviderContainer` over the stack (the held vault survives the sweep, no id the guest
  owns is pushed, the carried deleted occurrence goes as a new tombstone, the guest's token then gets 401);
  phone C signs in with A's recovery key typed loosely; A approves a web QR for `WebSignin` (the browser's
  stand-in), which opens A's data key with `openFromPairing`. Its tests 3 and 4 reuse test 1's phone A (fewer
  email codes): run the whole file. It writes its users' ids to `WAMBITO_E2E_REPORT`. `test_stack/support.dart`
  holds the shared phone (`Phone(token, dir, account:, storage:)`), gate, sign-in, `startGuest`,
  `signUpWithEmail`, `authApi()` (each auth request from its own `x-forwarded-for`: Better Auth allows 3
  sign-ins per address in 10 seconds) and `WebSignin`; a vault session is one per process and account, so only
  one phone has its session open at a time. After each it checks with `psql` that the accounts have records
  (> 0), no rows in `transactions` / `categories`, and that no `records.body` holds the test's words
  (`almuerzo`, `panaderia`, `cafeteria`, `mercado`) in the clear (must print 0; a byte search, as a sealed body
  is not UTF-8); after the third, that the merged guest's `user` row is gone. The first two sign in with an email
  code and the API allows 5 per address in 10 minutes (in memory): after a third run, `docker compose restart
  api`. CI's `mobile-build` fails when a release APK
  lists `libsqlite3.so` (sqflite uses the system SQLite; the ffi dev dependency must stay out). `test_stack/` is outside `test/`, so `flutter test`
  never runs it; CI's `mobile-e2e` job does.
- Store listing images (emulator + root dev stack; `docs/mobile/play.md`): `tool/store_shots/run.sh`, then
  `node tool/store_shots/compose.cjs`.
- F-Droid (`docs/mobile/fdroid.md` explains the whole build):
  - `scripts/build-native-deps.sh --vosk-src <dir> --jna-src <dir> --ndk <NDK 28.2.13676358>
    [--abi <one ABI>] [--work <dir>]` builds Vosk and JNA from source (Linux x86_64 only, a
    linux/amd64 container on a Mac; 46 min with `--jobs 4`, about half with `--abi`) into
    `android/third_party/m2` (git-ignored). `scripts/test-build-native-deps-args.sh` (CI) tests
    its arguments.
  - The switch `-Pwambito.nativeFromSource=true` (`flutter build apk -P ...`, or, for `gradlew` and the check scripts,
    `env 'ORG_GRADLE_PROJECT_wambito.nativeFromSource=true' scripts/check-no-google.sh`; the name has
    a dot, so `export` and a bare `NAME=value` prefix do not work) takes
    those artifacts. ARM only, so off for the x86_64 emulator. `scripts/test-native-switch.sh`
    (CI) tests it.
  - The precise model on F-Droid (arm64-v8a only): `scripts/build-sherpa-onnx.sh --ndk <NDK 28.2.13676358>
    [--srclibs <dir>] [--work <dir>]` builds onnxruntime 1.28.2 and sherpa-onnx 2.0.1's JNI library
    from 24 pinned git checkouts (no network; about 80 min emulated) into
    `android/third_party/sherpa-onnx-src` (`jniLibs/`, the AAR's Kotlin API in `kotlin/`, `SOURCES`).
    `-Pwambito.preciseFromSource=true` (only with `wambito.nativeFromSource`) compiles and packs them
    with `src/precise` instead of `src/noPrecise`; no artifact, so the lockfiles do not change.
    `scripts/test-build-sherpa-onnx-args.sh` (CI) tests its arguments and pins; `test-native-switch.sh`
    the switch.
  - `scripts/package-canary.sh [--model canary|parakeet] [--check]` builds a precise model's zip for the voice-models-v2 release from sherpa-onnx's archive (not committed; prints its size and SHA-256; publish the zip from one run and pin that hash, `--check` proves reproducibility on one machine).
  - sherpa-onnx 2.0.1 (the precise voice model's runtime) for the Play and GitHub builds:
    `scripts/fetch-sherpa-onnx.sh` downloads its AAR, checks the pinned SHA-256 and installs it in
    `android/third_party/m2`; run it before any Gradle or `flutter build` (CI and `release.sh` do).
    `scripts/test-fetch-sherpa-onnx.sh` (CI) tests it offline. Code that uses `com.k2fsa.sherpa.onnx`
    goes in `android/app/src/precise/kotlin`, never in `src/main`: the F-Droid armeabi-v7a build swaps
    that folder for `src/noPrecise/kotlin` (stand-ins), and both define `voice.PreciseRuntime.linked`. Adds ~31 MB
    to the arm64 APK. `docs/mobile/setup.md` has the details.
  - Recipe: `fdroid/com.wambito.app.yml` is the source of truth, copied to fdroiddata when
    submitting; one build per ABI, srclibs in `fdroid/srclibs/*.yml`, natives built in `build:`
    (after F-Droid's source scan). Change it together with the revisions in `build-native-deps.sh`
    and `build-sherpa-onnx.sh` (`scripts/check-fdroid-recipe.sh`, CI, fails on drift from them and
    `.flutter-version`; the arm64-v8a entry lists the 24 sherpa-onnx sources, three of them
    fdroiddata's own srclibs). After
    submission fdroiddata's copy is the live one: such changes need their own fdroiddata merge
    request before tagging (`docs/mobile/fdroid.md`).
    `UpdateCheckData` reads `pubspec.yaml`'s version at a `mobile-v*` tag (`docs/mobile/release.md`).
    The text for the merge request is `fdroid/MERGE_REQUEST.md`.
  - `scripts/fdroid-build-local.sh <commit> [--version X.Y.Z] [--abi <one ABI>]` runs `fdroid
    lint`, `fdroid build` and `fdroid scanner` in F-Droid's buildserver image against a scratch
    copy of that commit (Docker, about an hour per ABI on 4 emulated cores; nothing is pushed).
  - Gradle locks: `android/app/gradle.lockfile`, and `gradle-fdroid.lockfile` for the switch.
    After changing a dependency, rewrite the first with `./gradlew :app:dependencies --write-locks`
    and the second with the `sed` in `docs/mobile/setup.md` ("Dependency locks"; no native build; it also drops
    the sherpa-onnx line),
    and commit both. `scripts/check-gradle-locks.sh` (CI) checks the first; `scripts/check-fdroid-lock.sh`
    (CI, text only) checks that the second is the first with the two `-src` substitutions and no sherpa-onnx line.
  - The Gradle wrapper jar is committed: the official one for the version in
    `gradle-wrapper.properties`.
- Release from a tag: `.github/workflows/android-release.yml` runs `scripts/release-preflight.sh --tag <tag>
  --assets <voice-models-v2 assets json>` (tested by `scripts/test-release-preflight.sh`), then
  `release.sh --build-only` with no secret; a second job in the `android-release` environment signs those
  APKs with `release.sh --prebuilt` (no build while the key exists) and publishes the GitHub release.
- Release self-tests: `scripts/test-release.sh`, `scripts/check-fastlane.sh` (the five listings: texts,
  changelog ≤500 bytes with the same version codes in all, screenshots and feature graphic), `scripts/check-permissions.sh`.
- Google Play: `scripts/release.sh --play` also builds `wambito-<version>.aab` (versionCode base × 10 + 0),
  signed with `jarsigner` by the upload key (`WAMBITO_UPLOAD_KEYSTORE`, `_KEY_ALIAS`, `_KEYSTORE_PASSWORD`,
  `_KEY_PASSWORD`), never the app key (refused); read back with `aapt2` (the base module
  as a proto APK, `release_aab_base_apk`). Play App Signing holds the app key (handed over once with PEPK), so the
  Play build shares the APK's signature. Console forms and steps: `docs/mobile/play.md`.

## Traps

- Vault holds: `meta.hold` in a vault file (`VaultHold`: `provisional`, `orphaned`, `merging`;
  `SqliteStore.hold()/setHold()`, read-only `vaultHoldOf`, `listVaultHolds` for resumes: returns `(holds:, unreadable:)`, a vault file whose hold cannot be read is listed in `unreadable`, never dropped; `hold()` throws on a malformed hold). The
  stale-vault sweep skips a held vault, file and keys; clear the hold when the work is done.
- `wambito.vault.<anonId>.mergeToken` (secure storage): the anonymous session's token while its vault is merged
  into an email account (swept with that vault's keys); and meta keys `mergeCarried` (the carry committed) and
  `mergeDiscard` (only the account's data kept) in that vault; `wambito.capture.handover` (secure storage, the
  captures a new session takes over from another account); the merge namespace `mergeNamespace` in
  `lib/local/merge.dart` (merged ids derive from it).
- `recoveryKeySavedAt` on the synced `settings` record (`packages/core` and `lib/core/records.dart`; the web reads
  it too) says step 1 of "Protect your data" is done; renaming it re-nags every account on every device. The
  scanner channel's argument `prefixes` (`wambito/scanner` `scan`) is read by Kotlin and Swift: rename all three.
- `wambito.seen.<userId>` (secure storage) is the last local day the app pinged `/v2/me/seen` for that account.
- `wambito.vault.<userId>.seenDevices` (secure storage) is the JSON list of device wrap ids the sign-in notice last looked at; it goes with `KeyStorage.deleteAll`. Renaming it would make every phone's next look silent.
- `session.provisional` (secure storage, `SessionStore.provisionalKey`): the offline first run's local vault id,
  written before its vault is made (a restart reopens it, never a second); `session.provisionalToken`
  (`provisionalTokenKey`): the token of the user it is being promoted into, kept until the session is that user's;
  `wambito.server.<host>.newUsers` (`newUsersKeyOf`): `encrypted` once this phone saw that server make a `preview`
  anonymous user, `plain <build> <yyyy-mm-dd>` once a promotion found a `plain` one; per host, so every port of a
  host shares it. Persistent names.
- `wambito.adopt.token` (secure storage, `adoptTokenKey`): the token of the new anonymous user a deleted account's
  vault is adopted into, kept from its sign-up until the session is that user's. Outside `wambito.vault.*` on
  purpose: the old vault's keys go before the session changes, and a sweep must never take it.
- See root `AGENTS.md`: money slang, the signing key's alias, secrets (the keystore too). Here
  the slang lives in `lib/capture/parser/`, `lib/capture/engine/`, `lib/money/format.dart` and the ARBs.
- Persistent state on phones: prefs file names, WorkManager unique names (`wambito.widget.refresh`,
  `wambito.widget.midnight`, `wambito.notice.due`, `wambito.notice.guest`, `wambito.capture.send`,
  `wambito.capture.confirm.<id>`, `wambito.capture.delete.<id>`, `wambito.capture.restore.<id>`, the
  notification tag `wambito.capture.removed` and the queue keys `deletes`, `restores`; secure-storage key `setting.app.hideAmounts`; widget prefs keys
  `wambito.widget.hideAmount` and `wambito.widget.vibration`; the old shared `wambito.capture.confirm` chain is only cancelled,
  at every Bien; prefs `wambito.capture.queue`, `wambito.capture.sources`; secure-storage keys `wambito.widgetCard.closed`, `home.protect.<userId>` and `wambito.protect.<userId>.keyAfterClaim` and `wambito.vault.<userId>.seenDevices`; channel
  `wambito.capture`; listener class `com.wambito.app.capture.CaptureListener`), widget receiver classes
  (renaming removes placed widgets), the snapshot key. Changing any needs a migration. Stage 3b added:
  Dart entry points `syncMain` / `captureMain`; channels `wambito/background` and `wambito/scanner`;
  WorkManager works `wambito.sync.periodic` and `wambito.sync.now`; iOS task id `wambito.sync`
  (`BGTaskSchedulerPermittedIdentifiers`) and pending notice ids `wambito.due.<yyyy-MM-dd>`; prefs file
  `wambito.notice.duelist`; key `wambito.encryption.owner` in `wambito.encryption`; key `confirms` in
  `wambito.capture.queue`; the snapshot's `owner` field; the lock file `wambito-vault-<userId>.db-lock`; the
  merchant record id `uuidv5(uuidv5(seedNamespace, userId), "merchant:<key>")`.
- The due list (`lib/background/due_effect.dart`) belongs to the headless run for a `preview` account (14 days at
  9:00 local, written to `wambito.notice.duelist`; `DueWorker` / iOS `DueTask` only read it and never call the API),
  and the widget snapshot belongs to the vault (`writeVaultWidget`, `widget_effect.dart`), never to the `/v1` caches.
- No `gradlew` is tracked; Kotlin-only runs can skip the Flutter compile with `-x compileFlutterBuildDebug`.
- Never block on a WorkManager future (`.get()`) in code a Worker runs: deadlocks in tests.
- sqflite keeps connections in a map for the whole process and never closes them when an engine detaches; its
  threads take any connection's task. A long `busy_timeout` or a headless engine destroyed mid-transaction
  blocks the other engine (see `lib/local/sqflite_native.dart`). Raising `androidThreadCount` does not help.
- `test/tooling/*` reads Android files; `widget_android_test.dart` there pins Dart = Kotlin.
- `manifest_test` counts `android:host="due"` once (only `wambito://` links).
- Launch host `signin` is the one `wambito://` link on the exported `MainActivity` (its own BROWSABLE filter, so
  the system camera opens a web sign-in QR); every other host stays on the not-exported `LaunchLinkAlias`.
  `LaunchLinks.linkOf` takes `signin` from any sender (it only opens the approval), the rest from the alias only;
  `manifest_test` counts `android:host="signin"` once. iOS `LaunchLinks.swift` takes `signin` with its query only.
- About 55 goldens already fail on the founder's Mac: compare with the base first. Regenerated
  parity fixtures change millisecond timestamps: keep only the intended diff.
