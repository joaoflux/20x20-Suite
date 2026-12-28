#!/usr/bin/env bash
# Host / CI runner script to build the native Arch Linux package (.pkg.tar.zst)
set -e

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${REPO_ROOT}"

RAW_VER="${1:-1.1.0}"
PKGVER="${RAW_VER#v}"

echo "==> Preparing Arch Linux build for version: ${PKGVER}"

if [ -f /etc/arch-release ]; then
    echo "==> Detected native Arch Linux environment."
    chmod +x "${REPO_ROOT}/scripts/package_arch_internal.sh"
    "${REPO_ROOT}/scripts/package_arch_internal.sh" "${PKGVER}"
else
    echo "==> Running Arch Linux build inside archlinux:base-devel container..."
    docker run --rm \
        -v "${REPO_ROOT}:/workspace" \
        -w /workspace \
        archlinux:base-devel \
        bash -c "
            set -e
            echo '==> Initializing Arch keyring and updating packages...'
            pacman-key --init || true
            pacman-key --populate archlinux || true
            pacman -Syu --noconfirm
            pacman -S --noconfirm python python-pip git gtk3 webkit2gtk-4.1 cairo pkgconf gobject-introspection zstd binutils fakeroot sudo
            
            echo '==> Configuring non-root build user...'
            id -u builder &>/dev/null || useradd -m builder
            echo 'builder ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/builder
            chown -R builder:builder /workspace
            
            chmod +x /workspace/scripts/package_arch_internal.sh
            su builder -c \"/workspace/scripts/package_arch_internal.sh '${PKGVER}'\"
            
            echo '==> Ensuring output artifacts are readable by host runner...'
            chmod -R a+rwX /workspace/20x20-suite-*-x86_64.pkg.tar.zst /workspace/20x20-suite.db /workspace/20x20-suite.files 2>/dev/null || true
            chmod -R a+rwX /workspace/packaging/arch 2>/dev/null || true
        "
fi

echo "==> Arch Linux build complete."
