# Releasing the Android app

How the founder builds the signed APKs, what the version numbers mean, and what CI does. The signing key lives on the founder's Mac and, for releases from a tag, in the protected GitHub environment `android-release`: never in the repo, in another CI job, in an artifact or in a log (spec section 8; `docs/superpowers/specs/2026-12-01-android-release-workflow-design.md`). Toolchain setup is in `setup.md`.

## The version scheme

`versionName` comes from a `mobile-vX.Y.Z` tag. `versionCode` is derived from it, so each release is above the one before, and the two split APKs of a release differ:

| | |
|---|---|
| versionName | `X.Y.Z`, from the tag |
| base code | `X*10000 + Y*100 + Z` (X up to 9999, Y and Z up to 99; releases start at 0.1.0) |
| versionCode | `base * 10 + ABI digit`: 0 universal, 1 `armeabi-v7a`, 2 `arm64-v8a` |

For `mobile-v1.0.0`: base 10000, so `armeabi-v7a` is 100001 and `arm64-v8a` is 100002. Flutter's own scheme (`ABI * 1000 + code`) is switched off (`force-version-code-ignoring-abi` in `android/gradle.properties`) because it does not rise from one release to the next. The scheme lives in `scripts/release-lib.sh` (tested by `scripts/test-release.sh`) and in `android/app/build.gradle.kts`; `release.sh` reads each APK's manifest back and fails if the two disagree.

With no tag, `release.sh` makes a dev build: `0.0.0-dev.<commit>`, base code 1 (11 and 12 for the splits), below every release. `pubspec.yaml`'s `0.0.0-dev+1` is what any plain `flutter build` gets.

Pre-release suffixes (`-rc1`) are refused: tags are `mobile-vX.Y.Z` and nothing else.

## The signing key (once)

The keystore lives in `~/.wambito-signing/wambito-release.p12`. Its alias stays `lukitas`: the alias is written inside the key, and changing it means re-keying, which would stop every installed copy from updating.

Use JDK 17's `keytool` (setup.md puts it in `~/development/jdk`). The keystore goes outside every repository; keytool asks for the password, so it never touches a shell history. 
**Back it up before you hand out a single APK.** If the keystore or its password is lost, every installed copy of the app can never be updated: Android refuses an update signed with a different key, so people would have to uninstall (losing a guest's data on the phone's side) and install again, and `ANDROID_CERT_SHA256` and the passkeys tied to it would have to change. Nobody, including F-Droid, can recover it.

- Keep an encrypted copy of the `.p12` file and its password in your password manager (as an attachment and a note), and a second copy offline (an encrypted disk image on a USB drive that lives somewhere else).
- Test the copy once: `"$JAVA_HOME/bin/keytool" -list -keystore <copy> -alias lukitas` should ask for the password and print the key's `SHA256` fingerprint. Write that fingerprint next to the backup; it must match what `release.sh` prints.
- Never put the keystore, its password or a `key.properties` in the repository, a chat, an email or any CI place but the `android-release` environment's secrets (`apps/mobile/.gitignore` and `android/.gitignore` refuse `*.p12`, `*.pfx`, `*.jks`, `*.keystore` and `key.properties`, but keep it outside the checkout anyway).

```sh
export JAVA_HOME=~/development/jdk/jdk-17.0.21+9/Contents/Home
mkdir -p ~/.wambito-signing && chmod 700 ~/.wambito-signing
"$JAVA_HOME/bin/keytool" -genkeypair \
  -keystore ~/.wambito-signing/wambito-release.p12 -storetype PKCS12 \
  -alias lukitas -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=Wambito, O=<your name>"
chmod 600 ~/.wambito-signing/wambito-release.p12
```

### Moving a key made under the old folder name

A key made before the rename sits in `~/.lukitas-signing/lukitas-release.p12`. Move it once; it is the same key, so the backups in the password manager and offline stay as they are:

```sh
export JAVA_HOME=~/development/jdk/jdk-17.0.21+9/Contents/Home
mkdir -p ~/.wambito-signing && chmod 700 ~/.wambito-signing
cp ~/.lukitas-signing/lukitas-release.p12 ~/.wambito-signing/wambito-release.p12
chmod 600 ~/.wambito-signing/wambito-release.p12
"$JAVA_HOME/bin/keytool" -list -keystore ~/.wambito-signing/wambito-release.p12 -alias lukitas
```

Only when that prints the same `SHA256` fingerprint as the one written next to the backup, remove the old folder: `rm -r ~/.lukitas-signing`.

## Building the first APK

`release.sh` reads four environment variables and nothing else. They are never printed (tracing is switched off in the script, the signing tool gets the passwords through its environment and not its arguments, and anything it prints is scrubbed of them), and Flutter and Gradle never see them: the APKs are built unsigned and then signed with `apksigner`.

| Variable | |
|---|---|
| `WAMBITO_KEYSTORE` | path of the keystore |
| `WAMBITO_KEY_ALIAS` | the key's alias (`lukitas` above) |
| `WAMBITO_KEYSTORE_PASSWORD` | the keystore's password |
| `WAMBITO_KEY_PASSWORD` | the key's password; leave it unset for a PKCS12 keystore like the one above (same as the keystore's) |

Do the key move below (its own section) once, before the first build from these instructions. Until the Mac folder is moved, `cd` into the current checkout instead of `~/projects/wambito`.

**Precondition for any `mobile-v*` tag: the Canary model must be published.** Eligible phones download it from the release `voice-models-v2`, so that release must exist with `sherpa-onnx-nemo-canary-180m-flash-en-es-de-fr-int8.zip` (es/en) and `sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8.zip` (it/pt), each built by ONE run of `apps/mobile/scripts/package-canary.sh` (`--model parakeet` for the second), whose sizes and SHA-256 equal the values pinned in `apps/mobile/lib/capture/models_download.dart` (Canary: 150137764 bytes, SHA-256 `65bf6fb27f22c506b217d1847c2a61ad0d8a734eed6a6842d4e735dfed10776b`; Parakeet: 477666406 bytes, SHA-256 `f7f4d4f9a04ef10d77a99eb9ad3c1a616393c031cbf0232febfac51dc3bd937d`). Otherwise every eligible phone gets a 404 (or a failed check) on the precise model. Check it before tagging: `gh release view voice-models-v2 --repo slinqer/wambito` (each asset's size, and its digest against the SHA-256 above). If a rebuilt zip differs, the pins change in the app first, never the other way round.

Before this, on `main`: for each release after `mobile-v1.0.0`, add and commit the new `<versionCode>.txt` changelogs (both codes, all five locales, `scripts/check-fastlane.sh` checks them) and push `main`. The release commit below is cut from `main`, and F-Droid reads the changelogs at the tag, so they must already be there.

```sh
cd ~/projects/wambito
git checkout main && git pull
git checkout --detach                  # the release commit sits on top of main, never merged into it
sed -i '' 's/^version: .*/version: 1.0.0+10000/' apps/mobile/pubspec.yaml   # X.Y.Z+<base code>
git commit -m "chore(mobile): release 1.0.0" -- apps/mobile/pubspec.yaml
git tag mobile-v1.0.0                  # the release; the script builds the commit the tag points at
                                       # (push the tag once the APK is checked: F-Droid reads tags)
export PATH="$HOME/development/flutter/bin:$PATH"
export WAMBITO_KEYSTORE=~/.wambito-signing/wambito-release.p12
export WAMBITO_KEY_ALIAS=lukitas
printf 'Keystore password: '; read -rs WAMBITO_KEYSTORE_PASSWORD; echo; export WAMBITO_KEYSTORE_PASSWORD
apps/mobile/scripts/release.sh
```

(The F-Droid changelogs in `apps/mobile/fastlane/metadata/android/*/changelogs` are named for `mobile-v1.0.0`'s version codes, 100001 and 100002. For another first version, rename them; `release.sh` warns when a tagged build has none. For each later release, add `<versionCode>.txt` for both codes in all five locales, on `main`, before the release commit.)

Once the APK is checked, publish the tag (it is local until then): `git push origin mobile-v1.0.0`. For the first F-Droid submission, push the tag before opening the fdroiddata merge request (`apps/mobile/fdroid/MERGE_REQUEST.md`), which needs it to exist upstream. For a later release, if Flutter, the NDK, the SDK platform, a srclib revision or `build-native-deps.sh`'s flags changed since the last one, open a merge request on fdroiddata with the updated recipe first: its copy is the live one and auto update only bumps versions (`docs/mobile/fdroid.md`, "Changing the recipe after F-Droid publishes").

What it does: `flutter clean`, an unsigned `flutter build apk --release --split-per-abi --target-platform android-arm,android-arm64` with `--build-name` and `--build-number` from the tag, then for each ABI: checks the alignment (4 bytes, and 16 KB for the native libraries), signs with `apksigner`, verifies the signature (v2 at least, not the debug key, the same certificate for both APKs), compares the manifest's version with the scheme, and runs `check-permissions.sh` on the signed APK. It compares the certificate with the one `keytool` reads from the keystore, and writes everything to `apps/mobile/dist/<versionName>/` (git-ignored):

```
wambito-1.0.0-arm64-v8a.apk   wambito-1.0.0-armeabi-v7a.apk   SHA256SUMS   ANDROID_CERT_SHA256.txt
```

The tagged commit, and only it, carries the release's version in `apps/mobile/pubspec.yaml`: `version: X.Y.Z+<base code>` (`1.0.0+10000` for `mobile-v1.0.0`). F-Droid's `checkupdates` finds a new `mobile-v*` tag and reads the version from that line (`UpdateCheckData` in `apps/mobile/fdroid/com.wambito.app.yml`); `release.sh` refuses a tag whose pubspec says anything else. `main` keeps `0.0.0-dev+1` (`scripts/test-release.sh` checks it), so go back with `git checkout main` after the release.

A tagged build needs a clean working tree (`--allow-dirty` overrides); `--tag` names the tag to build and must point at HEAD; `--no-clean` skips `flutter clean` while iterating; `--out` changes `dist`.

The last line it prints is the certificate's SHA-256 as `ANDROID_CERT_SHA256` takes it, uppercase pairs with colons, 32 of them:

```
ANDROID_CERT_SHA256=AB:CD:...:EF
```

Put it in `deploy/personal/.env`, run `deploy/personal/up.sh`, then `deploy/personal/smoke.sh` (see `deploy/personal/README.md`, "The Android app"). The web container writes `/.well-known/assetlinks.json` from it, which is what lets the app open magic links and use passkeys; the API derives the passkey origin (`android:apk-key-hash:...`) from the same value. When F-Droid signs its own build later, list both fingerprints, comma-separated.

Install on a phone: `adb install apps/mobile/dist/1.0.0/wambito-1.0.0-arm64-v8a.apk` (nearly every phone since 2017; `armeabi-v7a` is for 32-bit ARM phones). Each APK is about 30 MB; the universal APK would be about 60 MB, about 19 MB of it Vosk's native library for ABIs no phone needs here.

## Releases from CI

Pushing the tag is the release: `.github/workflows/android-release.yml` runs on every `mobile-v*` tag (beside `ios-release.yml`). It stops when the tag already has a release, runs `apps/mobile/scripts/release-preflight.sh` (the tag, the pubspec at the tag, both `<versionCode>.txt` changelogs in all five listings, and the `voice-models-v2` zips against the sizes and SHA-256 pinned in `models_download.dart`; run it by hand before tagging with `gh release view voice-models-v2 --repo slinqer/wambito --json assets > /tmp/vm.json` and `--assets /tmp/vm.json`), then, in a job with no secret and a read-only token, builds the unsigned APKs (`release.sh --build-only`, no caches). A second job, the only one in the `android-release` environment, takes those APKs, signs them with the real key (`release.sh --prebuilt`: no Gradle, Flutter or pub code runs while the key is on the machine), removes the key, and creates the release with the assets and notes below, marked latest. The token can write only in that job, and only the `gh` steps get it. So a release is: the changelogs on `main`, the release commit and its tag (above), then `git push origin mobile-vX.Y.Z`. Building on the Mac first is optional, to check an APK on a phone before pushing the tag.

One-time setup on GitHub (Settings of `slinqer/wambito`), by the founder:

1. Environments → New environment `android-release`. Deployment branches and tags: "Selected branches and tags", "Add deployment branch or tag rule", **Ref type: Tag**, pattern `mobile-v*` (a branch rule by mistake would hand the key to any branch named `mobile-v…`). Nothing else may use the key.
2. Its secrets: `ANDROID_KEYSTORE_P12` = the output of `base64 -i ~/.wambito-signing/wambito-release.p12` (pipe it into `pbcopy`, never into a file in a checkout), `ANDROID_KEY_ALIAS` = `lukitas`, `ANDROID_KEYSTORE_PASSWORD`; `ANDROID_KEY_PASSWORD` only for a keystore whose key has a password of its own (not the PKCS12 one above).
3. Rules → Rulesets → New tag ruleset, target `refs/tags/mobile-v*`, restrict creations, updates and deletions, with the founder (repository admin) in the bypass list: only the founder can make the tag that reaches the key.

If the workflow fails before "Publish the release", nothing is published: fix the cause, delete the tag (`git push --delete origin mobile-vX.Y.Z`), tag again and push. If it fails during it, `gh` may leave a draft release, which stops the next run ("already has a release"): delete the draft (`gh release delete mobile-vX.Y.Z --repo slinqer/wambito`) and re-run the workflow, or publish by hand as below. Push tags in version order: each release is marked latest, so an older tag pushed last would move the landing's download back to it.

### Publishing by hand

The fallback, from the repo root, after `release.sh` on the Mac (the landing's "Descargar para Android" links to the release):

```bash
d=apps/mobile/dist/X.Y.Z
cp $d/wambito-X.Y.Z-arm64-v8a.apk $d/wambito-arm64-v8a.apk   # the landing's versionless link
gh release create mobile-vX.Y.Z --repo slinqer/wambito --verify-tag --latest \
  --title "Wambito X.Y.Z (Android)" --notes-file <notes.md> \
  $d/wambito-X.Y.Z-arm64-v8a.apk $d/wambito-X.Y.Z-armeabi-v7a.apk $d/SHA256SUMS $d/ANDROID_CERT_SHA256.txt \
  $d/wambito-arm64-v8a.apk
```

The notes are the `en-US` arm64 changelog, which APK to pick, and the certificate's SHA-256. The landing needs no change: "Descargar para Android" is `releases/latest/download/wambito-arm64-v8a.apk` (`apps/web/app/features/landing/links.ts`), so the arm64 APK must also be uploaded under that versionless name, as above. Mark only `mobile-v*` releases as latest: create every other release (`voice-models-*`, `ios-sherpa-onnx-*`) with `--latest=false`, or the landing's download breaks.

## The Play bundle

Google Play takes an Android App Bundle (AAB), not APKs. `release.sh --play` builds it in the same run, after the APKs, from the same commit:

| | |
|---|---|
| file | `apps/mobile/dist/<versionName>/wambito-<versionName>.aab`, listed in `SHA256SUMS` |
| versionCode | `base * 10 + 0`, the scheme's universal digit: `100010` for `mobile-v1.0.1` |
| signed by | the **upload key**, with `jarsigner` (`apksigner` does not sign bundles) |

Play App Signing re-signs what Play installs with the app key (alias `lukitas`), which the founder hands to Play once, encrypted with Play's PEPK tool (`docs/mobile/play.md`). So a phone with the APK from GitHub and a phone with the Play build carry the same signature, `ANDROID_CERT_SHA256` needs no new fingerprint for Play, and someone who installed the APK can later update from Play. The AAB's code is below its own release's split APKs (`100011`, `100012`) and above every earlier release's, so that move happens with the next release.

The upload key is a second key, never the app key: `release.sh --play` refuses a bundle signed with the same certificate as the APKs (`the bundle is signed with the app key`). A lost or leaked upload key can be reset by the Play account owner; the app key cannot. Make it once, like the app key, and back it up the same way (password manager and offline copy):

```sh
export JAVA_HOME=~/development/jdk/jdk-17.0.21+9/Contents/Home
"$JAVA_HOME/bin/keytool" -genkeypair \
  -keystore ~/.wambito-signing/wambito-upload.p12 -storetype PKCS12 \
  -alias upload -keyalg RSA -keysize 4096 -validity 10000 \
  -dname "CN=Wambito upload, O=Slinqer S.A.S."
chmod 600 ~/.wambito-signing/wambito-upload.p12
```

The build, in a real terminal (the `read -rs` lines keep the passwords out of the history), on the tagged release commit as above:

```sh
export PATH="$HOME/development/flutter/bin:$PATH"
export WAMBITO_KEYSTORE=~/.wambito-signing/wambito-release.p12
export WAMBITO_KEY_ALIAS=lukitas
printf 'Keystore password: '; read -rs WAMBITO_KEYSTORE_PASSWORD; echo; export WAMBITO_KEYSTORE_PASSWORD
export WAMBITO_UPLOAD_KEYSTORE=~/.wambito-signing/wambito-upload.p12
export WAMBITO_UPLOAD_KEY_ALIAS=upload
printf 'Upload keystore password: '; read -rs WAMBITO_UPLOAD_KEYSTORE_PASSWORD; echo; export WAMBITO_UPLOAD_KEYSTORE_PASSWORD
apps/mobile/scripts/release.sh --play
```

`WAMBITO_UPLOAD_KEY_PASSWORD` is the upload key's own password, left unset for a PKCS12 keystore. The four upload variables are never printed, like the app key's. Without `--play` nothing changes: no bundle, and the upload variables are not needed.

What `--play` adds: an unsigned `flutter build appbundle --release --target-platform android-arm,android-arm64` with the tag's version; `jarsigner` signs it and verifies it; the bundle's certificate must be the upload keystore's and not the APKs'; `aapt2` reads back the package, versionCode and versionName from the bundle's base module (repackaged as a proto-format APK, no bundletool needed), and its permissions go through `check-permissions.sh`. It writes `UPLOAD_CERT_SHA256.txt` next to the bundle: the upload certificate Play Console shows under App integrity must be this one.

The first release built with `--play` is `mobile-v1.0.2`: `mobile-v1.0.0` and `mobile-v1.0.1` were tagged before it existed, so Play starts at 1.0.2 (`play.md`).

CI runs `release.sh --play` too, with two throwaway keys, after the plain run, and checks that the same key for both is refused.

## Reproducible builds

`scripts/check-reproducible.sh` builds the unsigned release APKs twice from clean on the same commit and compares them with `sha256sum` (and `diffoscope`, if installed, when they differ); `--also-at <new dir>` adds a build from a fresh clone at another path. The result and what it means for F-Droid are in `fdroid.md`.

## CI

`.github/workflows/ci.yml`, on pull requests that touch `apps/mobile` or what its generated code depends on (the `mobile-changes` filter). The jobs `mobile` and `mobile-emulator` are not required checks yet.

- `mobile`: `flutter analyze`; `flutter test --exclude-tags golden`; the generated-code checks; `check-no-google.sh` and its probes; a debug build; the Kotlin unit tests (`./gradlew :app:testDebugUnitTest`, Robolectric); `test-release.sh`; `check-fastlane.sh`; a release build with `check-permissions.sh` and `check-licenses.sh`; and finally `release.sh` itself with a throwaway key made on the runner.
- `mobile-emulator`: the dev stack from compose, on the real clock (no `E2E_NOW`: the emulator's clock is real and every test makes its own data from the device's today) and `scripts/run-integration-tests.sh` on an x86_64 API 36 emulator (`reactivecircus/android-emulator-runner`, AOSP image, KVM), with the AVD and Gradle caches kept between runs.
- Signed releases are built only by `android-release.yml`, on a `mobile-v*` tag, in the `android-release` environment ("Releases from CI" above); `mobile` runs `test-release-preflight.sh`.

The integration tests locally: see "Integration tests against the dev stack" in `setup.md`, or `apps/mobile/scripts/run-integration-tests.sh` once an emulator is running.
