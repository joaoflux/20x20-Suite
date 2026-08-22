#!/usr/bin/env python3
"""
PechaKucha Importer Server runner.
"""

import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS_DIR = os.path.dirname(os.path.abspath(__file__))

if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

try:
    from scripts.serve import run, PORT
except ModuleNotFoundError:
    from serve import run, PORT

if __name__ == '__main__':
    port = PORT
    if len(sys.argv) > 1:
        arg = sys.argv[1]
        if arg in ('-h', '--help'):
            print("Usage: python3 scripts/importer_server.py [PORT]")
            print("Default port is 8000. If occupied, auto-selects the next free port.")
            sys.exit(0)
        try:
            port = int(arg)
        except ValueError:
            print(f"Invalid port: {arg}, using default {PORT}")
    run(port)
