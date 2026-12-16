#!/usr/bin/env bash
# Tests for scripts/release-preflight.sh on a throwaway copy of the app's release inputs (pubspec,
# fastlane changelogs, the voice model pins) and made-up `gh release view --json assets` output. No
# network, no Android SDK; CI runs it in the `mobile` job.
#
#   apps/mobile/scripts/test-release-preflight.sh
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PREFLIGHT="$HERE/release-preflight.sh"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

LOCALES=(es-419 es-ES en-US it-IT pt-PT)
SHA_A="65bf6fb27f22c506b217d1847c2a61ad0d8a734eed6a6842d4e735dfed10776b"
SHA_B="f7f4d4f9a04ef10d77a99eb9ad3c1a616393c031cbf0232febfac51dc3bd937d"

failures=0
checks=0

# app <dir>: a release-ready copy for mobile-v1.0.7 (base code 10007).
app() {
  rm -rf "$1"
  mkdir -p "$1/lib/capture"
  printf 'name: wambito\nversion: 1.0.7+10007\n' >"$1/pubspec.yaml"
  for locale in "${LOCALES[@]}"; do
    mkdir -p "$1/fastlane/metadata/android/$locale/changelogs"
    for code in 100071 100072; do
      echo "Fixes." >"$1/fastlane/metadata/android/$locale/changelogs/$code.txt"
    done
  done
  cat >"$1/lib/capture/models_download.dart" <<DART
const _old = VoiceModel(
  name: 'vosk-model-small-es-0.42',
  bytes: 1,
  sha256: '09b239888f633ef2f0b4e09736e3d9936acfd810bc65d53fad45261762c6511f',
);
final preciseModelsReleaseUrl = Uri.parse(
  'https://github.com/slinqer/wambito/releases/download/voice-models-v2',
);
const _a = VoiceModel(
  locale: 'es',
  name: 'model-a',
  bytes: 150,
  unzippedBytes: 207,
  sha256: '$SHA_A',
);
const _b = VoiceModel(
  locale: 'it',
  name: 'model-b',
  bytes: 477,
  unzippedBytes: 670,
  sha256: '$SHA_B',
  minRamBytes: 5,
);
DART
}

# assets <file> <a size> <a digest> [b present: yes|no]
assets() {
  {
    printf '{"assets":[{"name":"model-a.zip","size":%s,"digest":"sha256:%s"}' "$2" "$3"
    if [ "${4:-yes}" = yes ]; then
      printf ',{"name":"model-b.zip","size":477,"digest":"sha256:%s"}' "$SHA_B"
    fi
    printf ']}\n'
  } >"$1"
}

# expect_ok <name> <args...> / expect_bad <name> <message part> <args...>
expect_ok() {
  local name="$1"
  shift
  checks=$((checks + 1))
  if ! out="$("$PREFLIGHT" "$@" 2>&1)"; then
    echo "FAIL $name: expected success, got: $out"
    failures=$((failures + 1))
  fi
}
expect_bad() {
  local name="$1" part="$2"
  shift 2
  checks=$((checks + 1))
  if out="$("$PREFLIGHT" "$@" 2>&1)"; then
    echo "FAIL $name: expected a failure"
    failures=$((failures + 1))
  elif [[ "$out" != *"$part"* ]]; then
    echo "FAIL $name: the message lacks '$part': $out"
    failures=$((failures + 1))
  fi
}

A="$WORK/app"
J="$WORK/assets.json"

app "$A"; assets "$J" 150 "$SHA_A"
expect_ok "all good" --tag mobile-v1.0.7 --assets "$J" --mobile "$A"
expect_bad "not a release tag" "Not a release tag" --tag mobile-v1.0 --assets "$J" --mobile "$A"
expect_bad "dev range tag" "Not a release tag" --tag mobile-v0.0.3 --assets "$J" --mobile "$A"
expect_bad "pubspec of another release" "1.0.8+10008" --tag mobile-v1.0.8 --assets "$J" --mobile "$A"

rm "$A/fastlane/metadata/android/it-IT/changelogs/100072.txt"
expect_bad "a missing changelog" "it-IT/changelogs/100072.txt" --tag mobile-v1.0.7 --assets "$J" --mobile "$A"

app "$A"; assets "$J" 150 "$SHA_A" no
expect_bad "a model missing from the release" "model-b.zip" --tag mobile-v1.0.7 --assets "$J" --mobile "$A"
assets "$J" 150 "$SHA_B"
expect_bad "a model with another digest" "model-a.zip" --tag mobile-v1.0.7 --assets "$J" --mobile "$A"
assets "$J" 151 "$SHA_A"
expect_bad "a model with another size" "model-a.zip" --tag mobile-v1.0.7 --assets "$J" --mobile "$A"

assets "$J" 150 "$SHA_A"
printf 'const nothing = 1;\n' >"$A/lib/capture/models_download.dart"
expect_bad "no pins to check" "no voice model pins" --tag mobile-v1.0.7 --assets "$J" --mobile "$A"

app "$A"
expect_bad "no assets file" "assets" --tag mobile-v1.0.7 --assets "$WORK/none.json" --mobile "$A"
expect_bad "no arguments" "usage"

if [ "$failures" -gt 0 ]; then
  echo "$failures of $checks checks failed"
  exit 1
fi
echo "release-preflight: $checks checks passed"
