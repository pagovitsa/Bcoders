"""Assemble each submitted studio with the same unmodified Next.js scaffold."""
import argparse
from pathlib import Path
import shutil

ROOT = Path(__file__).resolve().parents[1]
CODES = ("coral", "elm", "flint", "reed")


def assemble(code, target):
    if code not in CODES:
        raise ValueError("Unknown entry")
    shutil.copytree(ROOT / "base", target, ignore=shutil.ignore_patterns(
        ".next", "out", "node_modules", "next-env.d.ts", "*.tsbuildinfo"))
    shutil.copytree(ROOT / "entries" / code, target / "app" / "studio")
    return target


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("code", choices=CODES)
    cli.add_argument("target", type=Path)
    args = cli.parse_args()
    print(assemble(args.code, args.target))
