# Android release from a tag: design

Date: 2026-12-01. Status: approved by the founder.

## Intent

Pushing a `mobile-vX.Y.Z` tag publishes the Android release on its own: the signed APKs are built,
checked and uploaded to the tag's GitHub release, which the landing's "Descargar para Android"
(`releases/latest/download/wambito-arm64-v8a.apk`) then serves. Today the founder builds and signs on
the Mac with `apps/mobile/scripts/release.sh` and creates the release by hand
(`docs/mobile/release.md`); the iOS side already runs from the same tag (`ios-release.yml`).

## Goals

- A workflow on `mobile-v*` tag pushes that runs `release.sh` with the real app key and creates the
  release with the same assets as the manual procedure: both split APKs, the versionless
  `wambito-arm64-v8a.apk`, `SHA256SUMS`, `ANDROID_CERT_SHA256.txt`, marked `--latest`.
- Checks before the build, each stopping the run with nothing published: the tag's pubspec version,
  the `<versionCode>.txt` changelogs (both codes, all five locales), the `voice-models-v2` release's
  zips against the sizes and SHA-256 pinned in `apps/mobile/lib/capture/models_download.dart`, and
  no release on the tag yet.

## Non-goals

- The release commit (pubspec bump) and the changelogs: still the founder's, before tagging.
- Google Play (`release.sh --play` and the upload): a later phase, it needs a service account.
- F-Droid: unchanged, it reads the tag and builds itself.

## Anti-goals

- The key in any place but the protected environment: never in the repo, a log, an artifact or a
  cache. It is written to `$RUNNER_TEMP` with `umask 077` and removed in an `always()` step.
- A release published from a run whose checks failed, or a second release overwriting the first.

## Constraints

- The app key cannot be rotated: a leak means anyone can sign Wambito updates; a loss breaks every
  update and the passkeys (`ANDROID_CERT_SHA256`). So the environment `android-release` holds it,
  limited to `mobile-v*` tags, and a tag ruleset lets only the founder create those tags. Both are
  GitHub settings the founder makes once; the docs list them.
- `release.sh` already runs end to end on `ubuntu-latest` in CI's `mobile-build` (throwaway key), so
  the workflow reuses that job's setup: JDK 17, the pinned Flutter, `fetch-sherpa-onnx.sh`.

## Approaches

1. **Chosen: a tag workflow on GitHub's Linux runner, environment `android-release`, fully
   automatic.** Same build as CI's `mobile-build`, no machine of the founder's involved.
2. Same, with a required reviewer on the environment: safer against a stolen tag right, but the
   founder must click. Rejected by the founder for now (a ruleset protects tag creation instead).
3. A self-hosted runner on the founder's Mac, the key staying there: keeps the doc's old rule, but
   the Mac must be on and a runner on a personal machine runs whatever a tag's workflow says.
   Rejected.

## Design

- `.github/workflows/android-release.yml`: `on: push: tags: ["mobile-v*"]`, two jobs on
  `ubuntu-latest` (changed after the branch review): `build`, no secret, read-only token, no caches,
  `release.sh --build-only`; `publish`, `environment: android-release`, `contents: write` only
  there, signs the build's unsigned APKs with `release.sh --prebuilt`, so no build code runs while
  the key exists. `GH_TOKEN` only on the `gh` steps, checkout without persisted credentials.
- `apps/mobile/scripts/release-preflight.sh --tag <tag> --assets <json>`: the offline checks
  (tag, pubspec at HEAD, changelogs, voice model assets given as `gh release view voice-models-v2
  --json assets` output, compared with the pins it reads from `models_download.dart`). Tested by
  `apps/mobile/scripts/test-release-preflight.sh` in CI's `mobile` job, with fake JSON and a
  throwaway copy of the metadata.
- Secrets: `ANDROID_KEYSTORE_P12` (base64), `ANDROID_KEY_ALIAS`, `ANDROID_KEYSTORE_PASSWORD`,
  `ANDROID_KEY_PASSWORD` (optional, PKCS12 leaves it empty).
- Notes: the `en-US` arm64 changelog, which APK to pick, and the certificate's SHA-256.
- `docs/mobile/release.md`: the rule becomes "only in the protected environment", the one-time
  GitHub setup, and the manual steps shrink to the release commit and `git push origin <tag>`;
  the manual `gh release create` stays as the fallback.

## Left to the builder

The workflow's step order and wording, the preflight's messages, how the notes file is laid out.
