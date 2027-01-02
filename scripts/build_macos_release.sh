#!/usr/bin/env bash
# Local macOS build & GitHub Release upload helper for 20×20 Suite.
# Useful when GitHub Actions hosted macOS arm64 runners are congested.
#
# Usage:
#   ./scripts/build_macos_release.sh                 # Build and upload to latest git tag
#   ./scripts/build_macos_release.sh v1.2.1          # Build and upload to specific release tag
#   ./scripts/build_macos_release.sh --no-upload     # Build 20x20-Suite-macOS.dmg locally only
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${REPO_ROOT}"

NO_UPLOAD=false
KEEP_TEMP=false
TAG=""

usage() {
    cat <<EOF
Usage: $(basename "$0") [OPTIONS] [TAG]

Builds 20x20-Suite-macOS.dmg locally using PyInstaller + hdiutil and uploads it
to the specified GitHub Release (defaults to the latest git tag).

Options:
  --no-upload    Build 20x20-Suite-macOS.dmg locally without uploading to GitHub
  --keep-temp    Keep build/, dist/, and temporary venv after finishing
  -h, --help     Show this help message

Examples:
  $(basename "$0")
  $(basename "$0") v1.2.1
  $(basename "$0") --no-upload
EOF
}

for arg in "$@"; do
    case "$arg" in
        --no-upload)
            NO_UPLOAD=true
            ;;
        --keep-temp)
            KEEP_TEMP=true
            ;;
        -h|--help)
            usage
            exit 0
            ;;
        -*)
            echo "Error: Unknown option '$arg'" >&2
            usage >&2
            exit 1
            ;;
        *)
            if [ -z "$TAG" ]; then
                TAG="$arg"
            else
                echo "Error: Unexpected argument '$arg'" >&2
                usage >&2
                exit 1
            fi
            ;;
    esac
done

if [ "$(uname -s)" != "Darwin" ]; then
    echo "Error: This script must be run on macOS." >&2
    exit 1
fi

if [ "$NO_UPLOAD" = false ]; then
    if ! command -v gh >/dev/null 2>&1; then
        echo "Error: GitHub CLI ('gh') is required for uploading. Install with: brew install gh" >&2
        exit 1
    fi
    if [ -z "$TAG" ]; then
        TAG="$(git describe --tags --abbrev=0 2>/dev/null || true)"
        if [ -z "$TAG" ]; then
            echo "Error: No release tag specified and no git tags found." >&2
            exit 1
        fi
    fi
    echo "==> Target GitHub Release tag: ${TAG}"
fi

# Pick the best available stable Python binary (prefer 3.11-3.14 for wheel compatibility)
PYTHON_BIN=""
for candidate in \
    /opt/homebrew/bin/python3.14 \
    /opt/homebrew/bin/python3.13 \
    /opt/homebrew/bin/python3.12 \
    /opt/homebrew/bin/python3.11 \
    /usr/local/bin/python3.14 \
    /usr/local/bin/python3.13 \
    /usr/local/bin/python3.12 \
    /usr/local/bin/python3.11 \
    python3.14 python3.13 python3.12 python3.11 python3; do
    if command -v "$candidate" >/dev/null 2>&1; then
        PYTHON_BIN="$(command -v "$candidate")"
        break
    fi
done

if [ -z "$PYTHON_BIN" ]; then
    echo "Error: No Python 3 interpreter found." >&2
    exit 1
fi

ARCH="$(uname -m)"
echo "==> Using Python: ${PYTHON_BIN} ($("${PYTHON_BIN}" --version)) on ${ARCH}"

VENV_DIR="/tmp/20x20-mac-build-venv"
CACHE_DIR="/tmp/pyinstaller-cache"
DMG_NAME="20x20-Suite-macOS.dmg"

cleanup() {
    if [ "$KEEP_TEMP" = false ]; then
        rm -rf "${REPO_ROOT}/build" "${REPO_ROOT}/dist" "${VENV_DIR}" "${CACHE_DIR}"
        if [ "$NO_UPLOAD" = false ]; then
            rm -f "${REPO_ROOT}/${DMG_NAME}"
        fi
    fi
}
trap cleanup EXIT

echo "==> Creating isolated build virtual environment..."
rm -rf "${VENV_DIR}" "${CACHE_DIR}"
"${PYTHON_BIN}" -m venv "${VENV_DIR}"

echo "==> Installing PyInstaller, pywebview, and Pillow..."
"${VENV_DIR}/bin/pip" install --quiet --upgrade pip
"${VENV_DIR}/bin/pip" install --quiet pyinstaller "pywebview[cocoa]" Pillow

echo "==> Building macOS application bundle (dist/20x20 Suite.app)..."
PYINSTALLER_CONFIG_DIR="${CACHE_DIR}" "${VENV_DIR}/bin/pyinstaller" 20x20-suite.spec --clean --noconfirm

echo "==> Creating ${DMG_NAME}..."
hdiutil create -volname "20x20 Suite" -srcfolder "dist/20x20 Suite.app" -ov -format UDZO "${DMG_NAME}"
ls -lh "${DMG_NAME}"

if [ "$NO_UPLOAD" = false ]; then
    echo "==> Uploading ${DMG_NAME} to GitHub Release ${TAG}..."
    gh release upload "${TAG}" "${DMG_NAME}" --clobber
    echo "==> Upload complete! Release URL:"
    gh release view "${TAG}" --json url --jq '.url'
else
    echo "==> Skipping upload (--no-upload). Local DMG ready at: ${REPO_ROOT}/${DMG_NAME}"
fi
