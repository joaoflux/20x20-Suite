#!/usr/bin/env bash
# Internal script to build and package 20x20 Suite on Arch Linux
set -e

RAW_VER="${1:-1.1.0}"
PKGVER="${RAW_VER#v}"

echo "==> Building Arch Linux package for 20×20 Suite version: ${PKGVER}"

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${REPO_ROOT}"

# Update pkgver in PKGBUILD
sed -i "s/^pkgver=.*/pkgver=${PKGVER}/" packaging/arch/PKGBUILD

# Set up dedicated build venv
python -m venv /tmp/arch-build-venv
/tmp/arch-build-venv/bin/pip install --upgrade pip
/tmp/arch-build-venv/bin/pip install pyinstaller "pywebview[gtk]" Pillow

# Build standalone binary distribution on Arch
/tmp/arch-build-venv/bin/pyinstaller 20x20-suite.spec --clean

# Package using makepkg
cd packaging/arch
rm -f 20x20-suite-*-x86_64.pkg.tar.zst
makepkg -f --nodeps

# Generate Pacman repository database in a clean directory
rm -rf /tmp/arch-repo
mkdir -p /tmp/arch-repo
cp 20x20-suite-*-x86_64.pkg.tar.zst /tmp/arch-repo/
cd /tmp/arch-repo
repo-add 20x20-suite.db.tar.gz 20x20-suite-*-x86_64.pkg.tar.zst

# Copy package and dereferenced database files to repository root
# (GitHub Releases does not support symlinks created by repo-add)
rm -f "${REPO_ROOT}"/20x20-suite-*-x86_64.pkg.tar.zst "${REPO_ROOT}/20x20-suite.db" "${REPO_ROOT}/20x20-suite.files"
cp 20x20-suite-*-x86_64.pkg.tar.zst "${REPO_ROOT}/"
cp -L 20x20-suite.db "${REPO_ROOT}/20x20-suite.db"
cp -L 20x20-suite.files "${REPO_ROOT}/20x20-suite.files"

echo "==> Successfully created Arch package and Pacman repository database:"
ls -la "${REPO_ROOT}"/20x20-suite-*-x86_64.pkg.tar.zst "${REPO_ROOT}/20x20-suite.db" "${REPO_ROOT}/20x20-suite.files"
