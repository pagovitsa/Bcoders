"""One directory per submission and product. Reuse an optional preinstalled locked dependency tree."""
from pathlib import Path
import argparse
import shutil

ROOT = Path(__file__).resolve().parents[1]
CODES = ("pine", "terra", "lumen", "onyx")
TITLES = {"shop": "Νήμα · Φωτιστικά", "book": "Ίχνος · Εργαστήρια χαρακτικής", "art": "Περίγειο · Ψηφιακή έκθεση"}


def assemble(code, project, dest):
    shutil.copytree(ROOT / "base", dest, ignore=shutil.ignore_patterns(
        ".next", "out", "node_modules", "next-env.d.ts", "*.tsbuildinfo"))
    layout = dest / "app/layout.tsx"
    layout.write_text(layout.read_text().replace("PROJECT_TITLE", TITLES[project]))
    shutil.copytree(ROOT / "entries" / code / project, dest / "app/studio")


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("code", choices=CODES)
    cli.add_argument("project", choices=TITLES)
    cli.add_argument("dest", type=Path)
    args = cli.parse_args()
    assemble(args.code, args.project, args.dest)
