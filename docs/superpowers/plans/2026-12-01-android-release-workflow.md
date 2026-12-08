# Android release from a tag: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a pushed `mobile-vX.Y.Z` tag builds, signs and publishes the Android GitHub release.

**Architecture:** an offline, tested preflight script (`release-preflight.sh`) checks the
release's inputs; a tag workflow in the environment `android-release` runs it, then `release.sh`
with the real key, then `gh release create`.

**Tech Stack:** bash (macOS bash 3.2 compatible, like `release-lib.sh`), `jq`, GitHub Actions, `gh`.

**Spec:** `docs/superpowers/specs/2026-12-01-android-release-workflow-design.md`

## Global Constraints

- Environment `android-release`; secrets `ANDROID_KEYSTORE_P12` (base64), `ANDROID_KEY_ALIAS`,
  `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_PASSWORD` (optional).
- Locales `es-419 es-ES en-US it-IT pt-PT`; changelogs `<base*10+1>.txt` and `<base*10+2>.txt`.
- Assets: `wambito-X.Y.Z-arm64-v8a.apk`, `wambito-X.Y.Z-armeabi-v7a.apk`, `wambito-arm64-v8a.apk`,
  `SHA256SUMS`, `ANDROID_CERT_SHA256.txt`; `--verify-tag --latest`.
- The key never in a log, artifact or cache; removed in an `always()` step.
- Never read or print a real secret while building this.

## Review Focus

- A tag that is not a release tag (`mobile-v1.0`, `mobile-v0.0.3`): preflight fails, nothing built.
- One locale missing one changelog: preflight names the file and fails.
- A voice model asset with the right name but a different digest or size: fails.
- `models_download.dart` pins that cannot be read (zero models parsed): fails, never passes vacuously.
- A re-pushed tag whose release exists: the workflow stops before building.

---

### Task 1: `release-preflight.sh` and its test

**Files:**
- Create: `apps/mobile/scripts/release-preflight.sh`, `apps/mobile/scripts/test-release-preflight.sh`
- Modify: `.github/workflows/ci.yml` (`mobile` job, beside `scripts/test-release.sh`)

**Interfaces:**
- Produces: `release-preflight.sh --tag <tag> --assets <json file> [--mobile <dir>]`; exit 0 fine,
  1 a check failed, 2 bad arguments. `--mobile` (default: the script's parent) is the app folder,
  so the test can point it at a throwaway copy holding `pubspec.yaml`,
  `fastlane/metadata/android/*/changelogs` and `lib/capture/models_download.dart`.

- [ ] **Step 1: write `test-release-preflight.sh`** (same `expect`/`expect_fail` style as
  `test-release.sh`), building a temp app folder with pubspec `1.0.7+10007`, changelogs
  `100071.txt`/`100072.txt` in all five locales, a models file with two `name:`/`bytes:`/`sha256:`
  entries after `voice-models-v2`, and matching assets JSON. Cases: all good passes; bad tag; pubspec
  mismatch; one missing changelog (message names it); asset missing; asset digest differs; asset size
  differs; models file with no pins.
- [ ] **Step 2: run it, see it fail** (script missing).
- [ ] **Step 3: write `release-preflight.sh`**, sourcing `release-lib.sh` for the tag, pubspec and
  version codes; pins parsed with awk from the lines after `voice-models-v2`, compared with
  `jq` against `.assets[] | {name, size, digest}` (`name` + `.zip`, `digest` = `sha256:<pin>`).
- [ ] **Step 4: run the test, see it pass**; also run it against the real repo state with the live
  `gh release view voice-models-v2 --json assets` for a tag matching nothing (expect the pubspec
  check to fail, the models check to pass).
- [ ] **Step 5: add it to CI's `mobile` job; commit** `feat(mobile): a preflight for release tags`.

### Task 2: the workflow and the docs

**Files:**
- Create: `.github/workflows/android-release.yml`
- Modify: `docs/mobile/release.md`, `apps/mobile/scripts/release.sh` (header comment only),
  `AGENTS.md` (CI section), `apps/mobile/AGENTS.md` if it lists release scripts, `docs/AGENTS.md`

**Interfaces:**
- Consumes: Task 1's script; `release.sh --out "$RUNNER_TEMP/dist"`.

- [ ] **Step 1: write the workflow**: checkout; stop if `gh release view "$GITHUB_REF_NAME"`
  succeeds; preflight with `gh release view voice-models-v2 --json assets`; JDK 17, pinned Flutter,
  `pub get --enforce-lockfile`, `fetch-sherpa-onnx.sh` (as `mobile-build`); decode the key under
  `umask 077`; `release.sh`; `always()` removal; notes file; `gh release create`.
- [ ] **Step 2: check it**: `actionlint` if available, else a YAML parse; the CI's existing
  `mobile-build` proves `release.sh` on the runner.
- [ ] **Step 3: docs**: release.md's rule, the one-time GitHub setup (environment, secrets from
  `base64 -i <keystore>`, deployment tag rule `mobile-v*`, a tag ruleset), the shortened procedure
  and the manual fallback; AGENTS.md CI list gains `android-release`.
- [ ] **Step 4: `pnpm lint` and the guards; commit** `feat(mobile): a mobile-v tag publishes the android release`.
