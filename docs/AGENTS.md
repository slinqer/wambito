# docs

Human docs. Live docs are kept current; `superpowers/` is history.

## Map

- `docs/design/system/`: the design system. `docs/design/system/project/tokens.json` is the source
  of all tokens (regenerate: root `AGENTS.md`). `docs/design/system/project/README.md` is the
  brand book; `docs/design/system/project/components/` per-component guidelines and previews.
  `docs/design/system/project/icons/icons.json` holds the interface icons and `brands.json` beside
  it the one-colour logos of the AI apps and payment apps Settings shows; the web reads both, the
  phone keeps a Dart copy of each (`LkBrandLogo`: `apps/mobile/test/ui/lk_brand_logo_test.dart`
  fails when it drifts from `brands.json`).
- `docs/brand/`: raster brand art, files `wambi-*`; the app icon and logo as vectors fitted to the
  chosen concept, `wambito-icon.svg` (master, 1024), `-foreground`/`-monochrome` (Android adaptive,
  108 dp), `wambito-logo.svg` and `-logo-dark.svg` (wordmark as outlines), `wambito-icon-preview.png`.
  `docs/brand/tools/gen-icon.cjs` holds the one geometry and writes all of them plus the icon PNGs
  (`mipmap-*`, F-Droid `icon.png`, web `favicon.ico`/`apple-touch-icon.png`, the iOS
  `AppIcon.appiconset`: the 1024 light icon solid plum without alpha, the dark one on transparency,
  the tinted one the monochrome silhouette in white) and
  `drawable/ic_launcher_{foreground,monochrome}.xml`; never hand-edit those (usage in its header).
  `docs/brand/tools/gen-banner.cjs` writes the root README's `wambi-banner.png` (Wambi waving, the
  wordmark, the tagline) from the same sources; never hand-edit it.
  `docs/brand/tools/gen-email-images.cjs` writes the emails' `apps/web/public/email/*` (Wambi,
  the wordmark day/night, the fonts) from the landing's sprite and Fredoka; a changed image needs
  a new name (Gmail's proxy caches by URL).
  Colours: tokens `brand-plum`, `brand-gold`.
  Scenes `wambi-capture-step{1..5}.webp` are Codex-generated (`codex exec` image generation) from
  `wambi-pointing.webp` and checked by eye as one set on night and day; masters 1024 px. The apps
  ship byte-identical 512 px copies (`magick … -resize 512x512 -quality 90 -define
  webp:alpha-quality=100`) in `apps/web/public/wambi` and `apps/mobile/assets/wambi`. Make a new
  scene the same way and add it only if on-model (same face, gold, purple limbs, pink sneakers; no
  text, letters, numbers or logos). Exception, decided by the founder on 2026-11-22: the four
  `wambi-handshake-<app>` scenes (`<app>` = claude, chatgpt, lumo, grok) show the app's logo as a
  character; their app copies are `handshake-<app>.webp`.
  `wambi-store-{home,add,voice,review,budget,insights,feature}.webp`: Wambi's poses for the store
  listing images, made the same way; `apps/mobile/tool/store_shots/compose.cjs` uses them
  (`docs/mobile/play.md`).
  `docs/brand/e2e/wambi-e2e-step{1..5}.webp`: the end-to-end encryption scenes (same Codex method,
  1024 px masters), used by `docs/encryption.md`; `docs/brand/e2e/README.md` lists each scene and a
  Spanish caption for the apps.
- `docs/development.md`: running the dev stack, the web app and the tests (moved out of the root
  README). `docs/self-hosting.md`: the public guide to running your own install, with the prompt for
  a coding agent; it must stay true to `deploy/personal/` (its runbook has the details).
  `docs/encryption.md`: the end-to-end encryption explainer with the `brand/e2e` scenes.
- `docs/deploy/`: `personal.md` (private install, short; the runbook is
  `deploy/personal/README.md`), `landing.md` (Cloudflare landing), `api.md` (client addresses,
  rate limits), `switch-day.md` (E2E stage 5: the branch merges on the day, after its policy
  dates are filled and `scripts/check-switch-dates.sh` passes; the rehearsal on a restored copy,
  the production flags, the founder's migration (phone and assistant idle first), the rollback to
  plain from the browser console, deleting the test accounts, the Play data safety
  form, the later table-drop PR).
- `docs/privacy-policy.md`: the English draft of the live policy (`legal.privacy` in the web's
  site catalogs); keep the two saying the same.
- `docs/admin.md`: the admin panel: who is an admin (`ADMIN_USER_IDS`, `ADMIN_ALLOWED_IPS`), Ley 1581
  deadlines and procedures, the dry run.
- `docs/mobile/`: `setup.md` (toolchain, JDK 17, emulator, tests), `release.md` (signing, APK
  build, the `mobile-v*` tag workflow and its one-time GitHub setup; the founder copies its commands), `parity.md` (web/app visual parity ledger), `fdroid.md`
  (how Wambito is built on F-Droid), `play.md` (Google Play: account, Play App Signing, the Console
  forms' answers, each release), `ios.md` (App Store Connect: App ID, certificate, API key, the
  `app-store` secrets, TestFlight from a `mobile-v*` tag).

## History: `docs/superpowers/` (read only when needed, never edit after the fact)

- `specs/`: designs; `plans/`: implementation plans; `reports/`: rulings and spikes. The root
  `AGENTS.md` names which spec explains what. They keep the names they were written with.

## Rules

- `docs/mobile/release.md` keeps the signing key's alias (see root `AGENTS.md`), and the old key
  folder only in the steps that move it; `docs/mobile/setup.md` names the old AVD only to delete it.
