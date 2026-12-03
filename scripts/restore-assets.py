#!/usr/bin/env python3
"""Restore the binary media assets from their base64-encoded copies.

The GitHub connector used for the initial push only handles UTF-8 text, so
the binary assets (module-cover and hero .webp images, Public Sans .woff2
fonts, app icon) are stored in this repo as .b64 files next to where the
real files belong. Run this once after cloning:

    python3 scripts/restore-assets.py

It decodes every *.b64 file in place (cover-counting.webp.b64 becomes
cover-counting.webp, and so on). The decoded binaries are git-ignored
build outputs; the .b64 files are the tracked source of truth. If you
later add the real binary files to the repo directly, delete the matching
.b64 file.
"""

import base64
import pathlib

root = pathlib.Path(__file__).resolve().parent.parent

restored = 0
for encoded in sorted(root.rglob("*.b64")):
    target = encoded.with_suffix("")
    target.write_bytes(base64.b64decode(encoded.read_bytes()))
    print(f"restored {target.relative_to(root)}")
    restored += 1

print(f"Done: {restored} asset(s) restored.")
