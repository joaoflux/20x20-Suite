# -*- mode: python ; coding: utf-8 -*-
"""
PyInstaller Specification for 20×20 Suite.
Builds standalone desktop applications for macOS (.app), Windows (.exe), and Linux.
"""

import sys
import os
import glob

block_cipher = None

# Determine platform icon
if sys.platform == 'darwin':
    app_icon = 'assets/icon.icns'
elif sys.platform.startswith('win'):
    app_icon = 'assets/icon.ico'
else:
    app_icon = 'assets/icon.png'

# Data files and directories to bundle with the app (core app only, excluding user data)
datas = [
    ('css', 'css'),
    ('js', 'js'),
    ('assets', 'assets'),
    ('templates', 'templates'),
    ('scripts', 'scripts'),
]

for html_file in glob.glob('*.html'):
    datas.append((html_file, '.'))

if os.path.exists('favicon.ico'):
    datas.append(('favicon.ico', '.'))

# Bundle small starter sample talk if available
if os.path.exists('events/SAMPLE_TALK'):
    datas.append(('events/SAMPLE_TALK', 'events/SAMPLE_TALK'))

# Hidden imports that PyInstaller might not detect statically
hiddenimports = [
    'scripts',
    'scripts.serve',
    'scripts.workspace_config',
    'scripts.importer_engine',
    'scripts.language_detector',
    'scripts.sftp_publisher',
    'scripts.sync_sites',
    'webview',
    'bottle',
    'urllib',
    'urllib.request',
    'urllib.parse',
    'http.server',
    'socketserver',
    'ftplib',
    'ssl',
    'threading',
    'json',
]

if sys.platform == 'darwin':
    hiddenimports.extend([
        'webview.platforms.cocoa',
        'objc',
        'AppKit',
        'WebKit',
        'Foundation',
    ])
elif sys.platform.startswith('win'):
    hiddenimports.extend([
        'webview.platforms.edgechromium',
        'webview.platforms.winforms',
    ])
else:
    hiddenimports.extend([
        'webview.platforms.gtk',
        'webview.platforms.qt',
    ])

a = Analysis(
    ['app.py'],
    pathex=['.'],
    binaries=[],
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=['tkinter', 'matplotlib', 'numpy', 'scipy'],
    win_no_prefer_redirects=False,
    win_private_assemblies=False,
    cipher=block_cipher,
    noarchive=False,
)

pyz = PYZ(a.pure, a.zipped_data, cipher=block_cipher)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name='20x20-Suite',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=app_icon,
)

coll = COLLECT(
    exe,
    a.binaries,
    a.zipfiles,
    a.datas,
    strip=False,
    upx=True,
    upx_exclude=[],
    name='20x20-Suite',
)

if sys.platform == 'darwin':
    app = BUNDLE(
        coll,
        name='20x20 Suite.app',
        icon=app_icon,
        bundle_identifier='com.joaoflux.suite20x20',
        info_plist={
            'CFBundleDisplayName': '20×20 Suite',
            'CFBundleName': '20x20 Suite',
            'CFBundleIdentifier': 'com.joaoflux.suite20x20',
            'CFBundleVersion': '1.0.0',
            'CFBundleShortVersionString': '1.0.0',
            'NSHighResolutionCapable': True,
            'LSMinimumSystemVersion': '10.15',
            'NSRequiresAquaSystemAppearance': False,
            'LSApplicationCategoryType': 'public.app-category.productivity',
            'NSHumanReadableCopyright': 'Copyright © 2026 20×20 Suite. All rights reserved.',
        },
    )
