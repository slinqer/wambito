#!/usr/bin/env bash
# Checks a release tag's inputs before anything is built or published (docs/mobile/release.md); the
# android-release workflow runs it first, and it can be run by hand before tagging:
#   - the tag is a release tag, mobile-vX.Y.Z (scripts/release-lib.sh);
#   - pubspec.yaml carries the tag's version, X.Y.Z+<base code>;
#   - every listing has both changelogs, <versionCode>.txt for armeabi-v7a and arm64-v8a;
#   - the voice-models-v2 release has each precise model's zip with the size and SHA-256 pinned in
#     lib/capture/models_download.dart (otherwise eligible phones get a 404 or a failed check).
# The release's assets come as a file, the output of
#   gh release view voice-models-v2 --repo slinqer/wambito --json assets
# so the script needs no network and the test (test-release-preflight.sh) feeds it made-up ones.
#
#   apps/mobile/scripts/release-preflight.sh --tag mobile-vX.Y.Z --assets <json> [--mobile <app dir>]
#
# Exit codes: 0 fine, 1 a check failed, 2 bad arguments or a missing tool.
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=release-lib.sh
source "$HERE/release-lib.sh"

LOCALES=(es-419 es-ES en-US it-IT pt-PT)
ABIS=(armeabi-v7a arm64-v8a)
USAGE="usage: release-preflight.sh --tag mobile-vX.Y.Z --assets <json> [--mobile <app dir>]"

tag=""
assets=""
mobile="$(cd "$HERE/.." && pwd)"
while [ $# -gt 0 ]; do
  case "$1" in
    --tag) tag="${2:-}"; shift 2 || break ;;
    --assets) assets="${2:-}"; shift 2 || break ;;
    --mobile) mobile="${2:-}"; shift 2 || break ;;
    *) echo "$USAGE" >&2; exit 2 ;;
  esac
done
if [ -z "$tag" ] || [ -z "$assets" ]; then
  echo "$USAGE" >&2
  exit 2
fi
if [ ! -r "$assets" ]; then
  echo "release-preflight: cannot read the assets file '$assets'" >&2
  exit 2
fi
command -v jq >/dev/null || { echo "release-preflight: needs jq" >&2; exit 2; }

failed=0
fail() {
  echo "release-preflight: $1" >&2
  failed=1
}

# The tag and the pubspec.
if ! release_version_name "$tag" >/dev/null; then
  exit 1
fi
release_check_pubspec "$tag" "$mobile/pubspec.yaml" || failed=1

# The changelogs F-Droid reads at the tag.
for abi in "${ABIS[@]}"; do
  code="$(release_version_code "$tag" "$abi")"
  for locale in "${LOCALES[@]}"; do
    file="fastlane/metadata/android/$locale/changelogs/$code.txt"
    [ -s "$mobile/$file" ] || fail "missing changelog $file (docs/mobile/release.md)"
  done
done

# The voice models: each `name:`, `bytes:` and `sha256:` after the voice-models-v2 URL.
pins="$(awk '
  /voice-models-v2/ { on = 1; next }
  !on { next }
  /^[[:space:]]*name:/   { gsub(/.*name:[[:space:]]*\x27|\x27.*/, ""); name = $0 }
  /^[[:space:]]*bytes:/  { gsub(/[^0-9]/, ""); bytes = $0 }
  /^[[:space:]]*sha256:/ { gsub(/.*sha256:[[:space:]]*\x27|\x27.*/, ""); print name ".zip " bytes " " $0; name = bytes = "" }
' "$mobile/lib/capture/models_download.dart" 2>/dev/null)"
if [ -z "$pins" ]; then
  fail "no voice model pins found after voice-models-v2 in lib/capture/models_download.dart"
fi
while read -r zip bytes sha; do
  [ -n "${zip:-}" ] || continue
  have="$(jq -r --arg n "$zip" '.assets[] | select(.name == $n) | "\(.size) \(.digest)"' "$assets")"
  if [ -z "$have" ]; then
    fail "voice-models-v2 has no $zip"
  elif [ "$have" != "$bytes sha256:$sha" ]; then
    fail "voice-models-v2's $zip is '$have', the app pins '$bytes sha256:$sha'"
  fi
done <<<"$pins"

if [ "$failed" -ne 0 ]; then
  exit 1
fi
echo "release-preflight: $tag is ready (pubspec, changelogs, voice models)"
