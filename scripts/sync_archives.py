#!/usr/bin/env python3
"""
Archive Synchronizer Script (Compatibility Wrapper)
Delegates to scripts/sync_sites.py.
"""

from sync_sites import sync_all_sites, sync_all_archives

if __name__ == "__main__":
    sync_all_sites()
