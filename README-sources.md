# Hard Rumble: editable game sources

The source is divided into 35 ordered authoring fragments in `game-src/`.
The browser still loads the generated root `index.html`; no new network
requests, different script order, runtime modules, or dependency upgrades
are introduced by this workflow. Models stay in `models/`.

## Editing and rebuilding

Python 3.9+ (standard library only). Node.js is optional for the syntax check.

```sh
# Edit the appropriate file(s) in game-src, not the generated index.html.
python tools/game_sources.py build game-src index.html --check-js
python tools/game_sources.py check game-src index.html --check-js
```

Open the normal game entry point after building. Commit the changed source
fragments, manifest when changed, build tool and generated `index.html`
together. `check` fails if the generated artifact disagrees with sources.
No need to update the manifest's historical source hash for ordinary edits.
New source structure, file names or anchors require updating the canonical
section list and regenerating the manifest intentionally.

## Finding a subsystem

| Source fragments | Purpose |
| --- | --- |
| 00–03 | Document, styles, UI layout and script wrapper |
| 04–07 | Telegram, version, vehicle catalog and baked asset data |
| 08 | Save storage and sound effects |
| 09–12 | Three.js setup, car model geometry, arena base, particles |
| 13–17 | Map geometry, toys, map mechanics, items |
| 18–21 | Props, match entities, input, physics, bot AI, match rules |
| 22–23 | Replay, bombs, abilities and extra modes |
| 24–26 | Rewards, progression, settings UI, tuning and music |
| 27–29 | Render loop, LOD, shadow index data, weather |
| 30 | Account, cloud save and multiplayer |
| 31–34 | Map scene initialization, dev tools, loading and script closure |

Large embedded data is isolated in 06 and 28 from code usually edited.
Each fragment retains its original comments and whitespace. The files are
**not standalone JavaScript modules**: they share one lexical scope and
must not be loaded as separate <script> tags or reordered. Splitting
runtime scope and adding explicit interfaces should be done incrementally,
with actual gameplay tests, as a separate follow-up.

## Importing an existing compatible release

If an integrated update was prepared as a monolithic HTML candidate, extract
it into a *new* directory before publication:

```sh
python tools/game_sources.py split prepared.html game-src-next --check-js
python tools/game_sources.py build game-src-next rebuilt.html --check-js
python tools/game_sources.py check game-src-next prepared.html --check-js
```

The extraction fails explicitly if any semantic section anchor is missing,
duplicated, or reordered. It also refuses to overwrite an existing
source directory, so no uncommitted source edits are lost. Review differences
between existing and extracted source directories before replacing tracked
source files. Every round trip preserves exact bytes, including newlines.
The generated HTML stays committed because the current GitHub Pages site
serves it directly; the repository stores source and output, but the
browser downloads only the original runtime artifact.

## Release verification

Run the `check` command with `--check-js` on each candidate. This validates
the assembled JavaScript syntax; it does not replace browser, gameplay or
physical-device testing. Serve `index.html` exactly as before (HTTPS on
Pages or a local server with the existing models).
