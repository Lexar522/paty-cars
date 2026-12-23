#!/usr/bin/env python3
"""Lossless Paty Cars source fragments: split, build, and check (Python stdlib)."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

FORMAT = 1
# Each anchor is a unique start-of-line byte prefix. These are authoring
# boundaries, NOT script/module boundaries at runtime: one classic script and
# the original IIFE remain necessary for the existing shared lexical scope.
SECTIONS = (
    ("00-head.html", "<!DOCTYPE html>"),
    ("01-styles.html", "<style>"),
    ("02-layout.html", "</head>"),
    ("03-script-open.html", "<script>"),
    ("04-telegram.js", "// ================= TELEGRAM"),
    ("05-vehicle-catalog.js", "// ================= CATALOG"),
    ("06-passenger-data.js", "const PASSENGER="),
    ("07-catalog-and-mode-data.js", "const passengerCars="),
    ("08-save-and-audio.js", "// ================= SAVE"),
    ("09-render-setup.js", "// ================= THREE"),
    ("10-vehicle-geometry.js", "// ---------- car bodies modelled in Blender"),
    ("11-arena-base.js", "// ================= ARENAS"),
    ("12-particles.js", "// ================= PARTICLES"),
    ("13-maps-and-toys.js", "// ================= DERBY MAPS"),
    ("14-parking-office-lab.js", "// ================= PARKING:"),
    ("15-workshop-market-moon-build.js", "// ================= GARAGE:"),
    ("16-farm-and-kitchen.js", "// ================= HENS MAPS:"),
    ("17-map-mechanics-and-items.js", "// ---------- PINBALL: light both target banks"),
    ("18-props-and-entities.js", "// ================= PROPS:"),
    ("19-input-and-physics.js", "// ================= INPUT"),
    ("20-bot-ai.js", "// ================= BOT BRAINS"),
    ("21-rules.js", "// ================= RULES"),
    ("22-replay-and-bomb.js", "// ===== best knock-out replay:"),
    ("23-abilities-and-extra-modes.js", "// ---------- abilities"),
    ("24-rewards-progression-ui.js", "// ================= END / REWARDS"),
    ("25-vehicle-tuning.js", "// ================= TUNING"),
    ("26-music.js", "// ================= MUSIC"),
    ("27-render-loop-and-lod.js", "// ================= RENDER"),
    ("28-shadow-index-data.js", "const shadowTable88="),
    ("29-visual-optimization-weather.js", "const shadowGeos88="),
    ("30-account-and-online.js", "// ================= ONLINE"),
    ("31-map-build-and-scene-init.js", "// merge static decor of every derby map"),
    ("32-developer-tools.js", "// Device-local access convenience for a static game"),
    ("33-loading-and-startup.js", "// Initial offline match, tutorial, rematch and dev sandbox"),
    ("34-script-close.html", "</script>"),
)
ORDER = [name for name, _ in SECTIONS]
MANIFEST = "sources.json"


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def boundaries(data: bytes) -> list[int]:
    """Resolve unique, ordered anchor offsets. Do not silently guess boundaries."""
    found: dict[str, list[int]] = dict((name, []) for name in ORDER)
    anchors = [(name, anchor.encode("utf-8")) for name, anchor in SECTIONS]
    offset = 0
    for line in data.splitlines(keepends=True):
        for name, anchor in anchors:
            if line.startswith(anchor):
                found[name].append(offset)
        offset += len(line)
    for name in ORDER:
        if len(found[name]) != 1:
            raise ValueError(f"{name}: expected exactly one matching line anchor, found {len(found[name])}")
    offsets = [found[name][0] for name in ORDER]
    if offsets[0] != 0 or any(a >= b for a, b in zip(offsets, offsets[1:])):
        raise ValueError("Source anchors must be in canonical document order, beginning at byte 0")
    return offsets + [len(data)]


def js_check(data: bytes) -> None:
    # Parse the exact script the browser executes, never a partial fragment.
    b = boundaries(data)
    start = b[ORDER.index("03-script-open.html")]
    end = b[ORDER.index("34-script-close.html")]
    code = data[start:end]
    lf = code.find(b"\n")
    if lf < 0:
        raise ValueError("The opening inline script tag must end with a newline")
    with tempfile.TemporaryDirectory(prefix="paty-js-check-") as work:
        script = Path(work) / "game.js"
        script.write_bytes(code[lf + 1:])
        subprocess.run(["node", "--check", str(script)], check=True)


def split(input_file: Path, out_dir: Path, check_js: bool = False) -> bytes:
    data = input_file.read_bytes()
    b = boundaries(data)
    if check_js:
        js_check(data)
    if out_dir.exists():
        raise ValueError(f"Refusing to overwrite {out_dir}; use a fresh directory to protect source edits")
    out_dir.parent.mkdir(parents=True, exist_ok=True)
    stage = Path(tempfile.mkdtemp(prefix=".paty-split-", dir=out_dir.parent))
    try:
        for i, name in enumerate(ORDER):
            (stage / name).write_bytes(data[b[i]:b[i + 1]])
        manifest = {
            "format": FORMAT,
            "original_sha256": digest(data),
            "original_bytes": len(data),
            "files": ORDER,
        }
        (stage / MANIFEST).write_text(
            json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )
        if assemble(stage) != data:
            raise ValueError("Extraction failed byte-exact round trip")
        stage.rename(out_dir)
    finally:
        if stage.exists():
            shutil.rmtree(stage)
    return data


def assemble(source_dir: Path) -> bytes:
    manifest = json.loads((source_dir / MANIFEST).read_text(encoding="utf-8"))
    # The canonical list protects against omissions, duplicate files, reordered
    # scripts, or malicious/path-traversal manifest entries.
    if manifest.get("format") != FORMAT or manifest.get("files") != ORDER:
        raise ValueError("Source manifest does not match the canonical ordered fragments")
    fragments = [(source_dir / name).read_bytes() for name in ORDER]
    result = b"".join(fragments)
    expected = boundaries(result)
    actual = [0]
    for fragment in fragments:
        actual.append(actual[-1] + len(fragment))
    if actual != expected:
        raise ValueError("A fragment boundary moved: keep its unique start anchor at its beginning")
    return result


def build(source_dir: Path, output_file: Path, check_js: bool = False) -> bytes:
    result = assemble(source_dir)
    if check_js:
        js_check(result)
    # Never overwrite source fragments, even when output deliberately points
    # to the wrong path or aliases a fragment.
    if output_file.resolve() in {(source_dir / name).resolve() for name in ORDER + [MANIFEST]}:
        raise ValueError("Cannot build over a source fragment or manifest")
    output_file.parent.mkdir(parents=True, exist_ok=True)
    fd, name = tempfile.mkstemp(prefix=".paty-build-", dir=output_file.parent)
    stage = Path(name)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(result)
        if output_file.exists():
            stage.chmod(output_file.stat().st_mode & 0o777)
        else:
            stage.chmod(0o644)
        stage.replace(output_file)
    finally:
        if stage.exists():
            stage.unlink()
    return result


def check(source_dir: Path, output_file: Path, check_js: bool = False) -> bytes:
    result = assemble(source_dir)
    actual = output_file.read_bytes()
    if result != actual:
        raise ValueError(
            f"{output_file} is stale or edited independently; "
            f"generated {len(result)} bytes SHA-256 {digest(result)}, "
            f"actual {len(actual)} bytes SHA-256 {digest(actual)}. "
            "Review the difference and rebuild from the source fragments."
        )
    if check_js:
        js_check(result)
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    p = commands.add_parser("split", help="Extract a compatible existing index.html into a new source directory")
    p.add_argument("input", type=Path, help="Existing HTML")
    p.add_argument("output", type=Path, help="New source directory (must not exist)")
    for command in ("build", "check"):
        p = commands.add_parser(command, help=f"{command.capitalize()} the generated index.html")
        p.add_argument("input", type=Path, help="Source directory with sources.json")
        p.add_argument("output", type=Path, help="Generated HTML file")
    for p in commands.choices.values():
        p.add_argument("--check-js", action="store_true", help="Also parse the exact assembled script with Node.js")
    args = parser.parse_args()
    try:
        data = {"split": split, "build": build, "check": check}[args.command](
            args.input, args.output, args.check_js
        )
    except (OSError, ValueError, subprocess.CalledProcessError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1
    print(f"{args.command}: {len(ORDER)} fragments, {len(data)} bytes, SHA-256 {digest(data)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
