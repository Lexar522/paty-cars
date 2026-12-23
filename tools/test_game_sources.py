#!/usr/bin/env python3
"""Round-trip regression checks using the current actual game HTML."""
from __future__ import annotations

import json
from pathlib import Path
import tempfile
import sys
import unittest

import game_sources as game


class GameSourceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.original = INDEX.read_bytes()

    def setUp(self) -> None:
        self.work = tempfile.TemporaryDirectory(prefix="paty-source-test-")
        self.addCleanup(self.work.cleanup)
        self.root = Path(self.work.name)
        self.source = self.root / "game-src"
        game.split(INDEX, self.source)

    def test_roundtrip(self) -> None:
        target = self.root / "index.html"
        self.assertEqual(game.assemble(self.source), self.original)
        game.build(self.source, target, True)
        self.assertEqual(game.check(self.source, target, True), self.original)

    def test_edit_lives_in_source(self) -> None:
        target = self.root / "index.html"
        game.build(self.source, target)
        source = self.source / "20-bot-ai.js"
        changed = source.read_bytes() + b"\n// non-runtime test comment\n"
        source.write_bytes(changed)
        with self.assertRaisesRegex(ValueError, "stale"):
            game.check(self.source, target)
        game.build(self.source, target, True)
        self.assertIn(b"// non-runtime test comment", target.read_bytes())
        game.check(self.source, target)

    def test_existing_source_directory_is_not_overwritten(self) -> None:
        source = self.source / "08-save-and-audio.js"
        source.write_bytes(b"edited")
        with self.assertRaisesRegex(ValueError, "Refusing to overwrite"):
            game.split(INDEX, self.source)
        self.assertEqual(source.read_bytes(), b"edited")

    def test_duplicate_anchor_rejected(self) -> None:
        bad = self.root / "duplicate.html"
        bad.write_bytes(self.original.replace(
            b"// ================= INPUT",
            b"// ================= INPUT =================\n// ================= INPUT",
            1,
        ))
        with self.assertRaisesRegex(ValueError, "found 2"):
            game.split(bad, self.root / "bad-src")
        self.assertFalse((self.root / "bad-src").exists())

    def test_missing_anchor_rejected(self) -> None:
        bad = self.root / "missing.html"
        bad.write_bytes(self.original.replace(
            b"// ================= INPUT", b"// renamed input", 1
        ))
        with self.assertRaisesRegex(ValueError, "found 0"):
            game.split(bad, self.root / "bad-src")

    def test_reordered_manifest_rejected(self) -> None:
        m = self.source / game.MANIFEST
        manifest = json.loads(m.read_text())
        manifest["files"][1:3] = manifest["files"][1:3][::-1]
        m.write_text(json.dumps(manifest))
        with self.assertRaisesRegex(ValueError, "canonical ordered"):
            game.assemble(self.source)

    def test_build_refuses_to_overwrite_source(self) -> None:
        source = self.source / "20-bot-ai.js"
        original = source.read_bytes()
        with self.assertRaisesRegex(ValueError, "Cannot build over a source"):
            game.build(self.source, source)
        self.assertEqual(source.read_bytes(), original)

    def test_crlf_exact(self) -> None:
        bad = self.root / "windows.html"
        text = self.original.replace(b"\r\n", b"\n").replace(b"\n", b"\r\n")
        bad.write_bytes(text)
        crlf = self.root / "crlf-src"
        game.split(bad, crlf)
        self.assertEqual(game.assemble(crlf), text)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        print(f"Usage: {sys.argv[0]} index.html", file=sys.stderr)
        raise SystemExit(2)
    INDEX = Path(sys.argv.pop())
    unittest.main(verbosity=2)
