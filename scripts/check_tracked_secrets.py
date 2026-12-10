#!/usr/bin/env python3
"""Fail CI when tracked files contain a Google API-key-shaped value."""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
# Split the provider prefix so the check does not match itself in tracked source.
PROVIDER_PREFIX = b"AI" + b"za"
KEY_PATTERN = re.compile(re.escape(PROVIDER_PREFIX) + rb"[A-Za-z0-9_-]{30,45}")


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dist", action="store_true", help="also scan the generated dist/ output")
    args = parser.parse_args()
    result = subprocess.run(
        ["git", "ls-files", "-z"], cwd=ROOT, check=True, stdout=subprocess.PIPE
    )
    flagged: list[str] = []
    paths = [ROOT / Path(raw.decode("utf-8", "surrogateescape")) for raw in result.stdout.split(b"\0") if raw]
    if args.dist and (ROOT / "dist").exists():
        paths.extend(path for path in (ROOT / "dist").rglob("*") if path.is_file())
    for path in paths:
        if not path.is_file():
            continue
        try:
            contents = path.read_bytes()
        except OSError:
            continue
        if KEY_PATTERN.search(contents):
            flagged.append(path.relative_to(ROOT).as_posix())
    if flagged:
        for path in flagged:
            print(f"Potential API key pattern in tracked file (value redacted): {path}", file=sys.stderr)
        return 1
    print("No Google API-key-shaped values found in tracked files" + (" or dist/." if args.dist else "."))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())