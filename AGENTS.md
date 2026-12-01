# Wambito: agent map

Wambito is a free, open-source personal finance app; Wambi is its mascot (the same drawing as the
old Lukas). Monorepo: pnpm 12 workspaces + turbo, Node 22 (`.nvmrc`), TypeScript, Flutter for the
phone. Read the `AGENTS.md` of the area you work in; read code only to confirm.

## Map

| Folder | What | Map |
|---|---|---|
| `apps/api` | Hono + Better Auth HTTP API, OpenAPI | `apps/api/AGENTS.md` |
| `apps/web` | React Router app: landing, signed-in app, demo, OAuth consent | `apps/web/AGENTS.md` |
| `apps/mcp` | MCP server for AI assistants, calls the API; opens encrypted accounts in memory | `apps/mcp/AGENTS.md` |
| `apps/mobile` | Flutter Android app + Kotlin side | `apps/mobile/AGENTS.md` |
| `packages/ai-assistant-tools` | MCP tools, prompts, instructions | `packages/ai-assistant-tools/AGENTS.md` |
| `packages/core` | shared domain: money, dates, budgets, quick-capture cases | `packages/core/AGENTS.md` |
| `packages/crypto` | end-to-end encryption: data key, record sealing, dedupe tags | `packages/crypto/AGENTS.md` |
| `packages/vault` | browser-free vault (web and MCP; the API for migration ids): store contract, memory stores, sync engine, local `/v1` backend, ids | `packages/vault/AGENTS.md` |
| `packages/db` | Drizzle schema, migrations, RLS | `packages/db/AGENTS.md` |
| `packages/importers` | CSV importers | `packages/importers/AGENTS.md` |
| `deploy/personal` | the VPS / home install: compose, Caddy, backups, auto-deploy | `deploy/personal/AGENTS.md` |
| `deploy/landing` | Cloudflare Worker for the landing | `deploy/landing/AGENTS.md` |
| `docs` | design system, deploy, mobile, admin panel guide (`docs/admin.md`), history | `docs/AGENTS.md` |
| `scripts` | repo guards (`scripts/check-old-name.sh`); `scripts/check-switch-dates.sh` (the switch day's policy dates, run by hand from `docs/deploy/switch-day.md`, not in CI) | here |
| `docker-compose.yml` | root dev stack: postgres, mailpit, api | here |

## Dev stack and commands (repo root)

- Install: `pnpm install --frozen-lockfile`.
- Dev stack: `cp .env.example .env` once, then `docker compose up -d` (API on :3000, Mailpit).
  Services only: `docker compose up -d postgres mailpit`. Stop with `docker compose stop`,
  never `down -v` (it deletes the dev database).
- Lint: `pnpm lint` (= `biome check .`); fix with `pnpm format` (`biome check --write .`).
- Typecheck: `pnpm typecheck` (turbo). Tests: `pnpm test` (Vitest; projects per package/app).
- Docker must run for API/DB/MCP tests (testcontainers); `WAMBITO_TEST_DB=local` uses a local
  `initdb`/`pg_ctl` instead.
- Web e2e needs the dev stack with the pinned clock (see `apps/web/AGENTS.md`).
- Flutter: `export PATH="$HOME/development/flutter/bin:$PATH"`.
- Gradle needs `JAVA_HOME` = JDK 17 (`docs/mobile/setup.md`).

## What CI runs (`.github/workflows/ci.yml`)

- `check`: install, Playwright chromium (`scripts/ci-install-chromium.sh`, browser only when
  apt cannot reach Ubuntu; tested by `scripts/test-ci-install-chromium.sh`), the guards (channels, Dockerfiles) and the
  old-name guard's test, `pnpm lint`,
  generated-file checks (web `tokens`, web and mcp `api:types` + `git diff --exit-code`),
  `pnpm typecheck`, `pnpm test`, then `deploy/personal/test-*.sh` (retention, r2, auto-deploy,
  caddy, compose-files, version, mcp-keys).
- `e2e`: root stack with `E2E_NOW=2026-10-21T15:00:00Z` and `NEW_USERS_ENCRYPTED=true` (plain-app
  specs seed plain users), then web `e2e`, `e2e:landing`,
  `e2e:landing-only`, `e2e:landing-only-app`, `e2e:landing-analytics`.
- `deploy-landing`: push to `main` after `check` + `e2e`; `wrangler deploy` from `deploy/landing`.
- `mobile` / `mobile-build` (only when mobile paths change; a change to the web's public catalogs
  `apps/web/app/i18n/messages/*.json` or the capture scenes runs only `mobile`, the Dart tests that
  compare with them, never the Android or iOS builds): pub get, analyze, tests without
  goldens and the `stack` tag, tokens and `apps/mobile/lib/api/gen` staleness, release self-tests, `build-native-deps.sh`
  `--abi` and `build-sherpa-onnx.sh` argument tests, F-Droid recipe and lock checks (`check-fdroid-recipe.sh`,
  `check-fdroid-lock.sh`, tested by `test-fdroid-checks.sh`), no-Google check, debug build, Gradle
  lock check, Gradle unit tests, native-switch test (`test-native-switch.sh`), release build.
- `mobile-e2e` (filter: the `mobile` paths plus `apps/api/**` and `packages/{crypto,core,db}/**`): Flutter,
  the root stack on the real clock with `NEW_USERS_ENCRYPTED=true`, then
  `apps/mobile/scripts/run-vault-e2e.sh`: the phone's vault (`test_stack/`, tag `stack`:
  `vault_e2e_test.dart` and `vault_3b_e2e_test.dart`, pairing, background capture and sync, device
  removal, a new recovery key; `phone_first_e2e_test.dart`, the first run without email, a merge, a
  recovery-key sign-in, a web QR approved) against the real API, and `psql` finds no plain text in
  `records` and no merged guest's user row.
- `ios` (same filter; macOS runner): pub get, `fetch-sherpa-onnx-ios.sh` (tested by
  `test-fetch-sherpa-onnx-ios.sh`; needs the release `ios-sherpa-onnx-2.0.1`), the signing guard and its test
  (`apps/mobile/scripts/check-ios-signing.sh`), `swift test` on `ios/WambitoNative`,
  `flutter build ios --release --no-codesign`.
- `iOS release` (`ios-release.yml`, on a `mobile-v*` tag, environment `app-store`): archive, export
  and upload to App Store Connect for TestFlight (`docs/mobile/ios.md`).
- `Android release` (`android-release.yml`, on a `mobile-v*` tag, environment `android-release`, the
  app key's only CI home): `release-preflight.sh` (tested by `test-release-preflight.sh` in `mobile`),
  `release.sh --build-only` with no secret, then a second job signs with `--prebuilt` and the real key
  and creates the tag's GitHub release, marked latest (`docs/mobile/release.md`).

## Guards (all in CI `check`, before lint)

- Old name: `scripts/check-old-name.sh` fails on the old app or mascot name outside
  `.github/name-allowlist.txt` (`<pathspec>  # <reason>[, <reason>]`; reasons `money`, `history`,
  `docs-rule`, `key-alias`). It also fails on a line with no reason or another one (tested by
  `scripts/test-check-old-name.sh`). A new legit hit: add the file there with its reason, never a
  folder glob.
- Channel guard (`ci.yml` `check`): `scripts/check-channels.sh` fails when a `wambito/*` channel or a
  method Dart calls is missing from `apps/mobile` Kotlin or Swift, unless `.github/channel-allowlist.txt`
  has `<channel>  # <reason>` (`ios-impossible`, `android-only`); tested by
  `scripts/test-check-channels.sh`. Fix the missing native side, never widen the allowlist.
- Dockerfile guard (`ci.yml` `check`): `scripts/check-dockerfile-workspaces.sh` fails when a
  `workspace:` dependency (transitive) of `apps/api` or `apps/mcp` is not copied in its
  `Dockerfile.prod` (its `package.json` before the install, its sources before the build); tested by
  `scripts/test-check-dockerfile-workspaces.sh`. CI never builds those images, the VPS does.
- Personal-name guard (`ci.yml`): a `git grep` for the founder's name outside `docs/superpowers`.
  Never write personal names, emails or paths into the repo.

## Cross-cutting rules

- Names: app = Wambito, mascot = Wambi. Packages are `@wambito/*`, headers `x-wambito-*`,
  stored keys `wambito.*`, deep links `wambito://`, channels `wambito/*`.
- Money slang is never renamed: «lukas/luka/palo» in the capture parser, copy and tests,
  `lukasHint`, the money words of the landing. A global search-and-replace of the old name breaks
  them; check each hit.
- The signing key's alias stays `lukitas` (reason `key-alias`): it is inside the key, and
  re-keying breaks every update (`docs/mobile/release.md`).
- Persistent names on phones (prefs files, WorkManager unique names, widget receivers, snapshot
  key) need a migration to change.
- Never read `deploy/personal/.env`, the root `.env`, `~/.cloudflared/*.json`, the signing keystore
  (or `MCP_WK_PRIVATE_KEY`, in any env) or any other secret. Use the `.env.example` files.
- Money is an integer number of cents, never a float. Fixtures are invented, never real data.
- Generated files are regenerated, never hand-edited:
  - `apps/web/app/styles/tokens.css`: `pnpm --filter @wambito/web tokens`;
  - `apps/mobile/lib/theme/tokens.g.dart`: `dart run scripts/gen-tokens.dart` (in `apps/mobile`);
    both from `docs/design/system/project/tokens.json`;
  - `apps/web/app/api/schema.d.ts`: `pnpm --filter @wambito/web api:types --file`;
  - `apps/mcp/src/api/schema.d.ts`: `pnpm --filter @wambito/mcp api:types`;
  - `apps/mobile/lib/api/gen`: `apps/mobile/scripts/gen-api.sh`;
  - `apps/web/public/email/*` (email images, fonts): `node docs/brand/tools/gen-email-images.cjs`;
  - `apps/web/public/og-{es,en,it,pt}.png` (the landing's share images, from `landing.hero.headline`
    and `landing.hero.description`): `pnpm --filter @wambito/web og`, again whenever the hero's
    copy changes, with `landing.meta` (`apps/web/AGENTS.md` traps);
  - `apps/web/public/landing/*` (the landing's phone screen: the insights screen and its donut, per
    language and theme) and `apps/web/app/features/landing/app-screen.gen.ts`:
    `pnpm --filter @wambito/web landing-screens` with the web dev server up; run it again when the
    insights screen changes;
  - Flutter l10n (`app_localizations*.dart`, git-ignored): `flutter pub get`.
  - `apps/mobile/android/app/src/main/res/drawable-nodpi/widget_preview_*.png` (the widget picker's previews):
    `apps/mobile/scripts/gen-widget-previews.sh`, again whenever the widget's look changes.
- Write the failing test first. Everything in English.
- A change to the API or the MCP (routes, fields, errors, auth, scopes, tools, prompts, limits) adds
  a line under "Unreleased" in the root `CHANGELOG.md`, the server's changelog; a server release
  raises the root `package.json` version and moves those lines under it (`chore: version X.Y.Z`).
- Commits: Conventional Commits, repo style `feat(area): …`, `fix(android): …`, `docs: …`, a
  lowercase sentence. Never a `Co-Authored-By` line. Stage by path, never `git add -A`.
- Whoever changes an area's structure, commands or conventions updates its `AGENTS.md`.
- Screens map in Figma: <https://www.figma.com/design/hx1vS9HGI9zzeaOdAcyiif> ("Wambito — pantallas
  y flujo"), one page each for web, mobile and the admin panel, screens joined by flow arrows. Whoever
  adds, removes or changes a screen, a route or the flow between screens (web, phone or admin) updates
  that file in the same change, with the Figma MCP (`use_figma`); if Figma is not connected, say so
  in the PR so someone updates it.

## Production

- The VPS serves `app.wambito.com` directly (no tunnel), `direct` mode via `COMPOSE_FILE` in its
  `.env`. It deploys `main` by itself once CI passes (`deploy/personal/auto-deploy.sh`).
  Merging to `main` is deploying.
- Assistants on encrypted accounts need the MCP's key pair in the VPS `.env` (`MCP_WK_PUBLIC_KEY` for
  the API, `MCP_WK_PRIVATE_KEY` for the MCP), made once with `deploy/personal/gen-mcp-keys.sh`.
  Losing the private key disconnects every encrypted account's assistants; plain accounts are
  unaffected. Design: `docs/superpowers/specs/2026-11-16-e2e-stage-4-mcp-design.md`.
- The landing `wambito.com` is the Cloudflare Worker (`deploy/landing`), deployed by CI.

## History: `docs/superpowers/**` (read only when needed, never edit)

- Part 1, URLs and direct mode: `docs/superpowers/specs/2026-11-02-wambito-urls-design.md`; part 2a
  rename: `docs/superpowers/specs/2026-11-02-wambito-part-2a-rename-design.md`; part 2b, the
  infrastructure names and the end of the transition:
  `docs/superpowers/specs/2026-11-03-wambito-part-2b-infrastructure-design.md`.
- Others (product, web, mobile, MCP, i18n): `ls docs/superpowers/specs`; plans in `plans/`.
