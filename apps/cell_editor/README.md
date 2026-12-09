# Cell Editor — Limited Cel-Animation Anime Studio & Pipeline

Reverse-engineered from **漫才セル編集室** (`https://claude.ai/artifact/1U9xCuEQXGuXWwcisF9bq1`), rebuilt as a reusable data-driven cel-compositing studio, Python CLI production pipeline, and agent skill for generating anime episodes **without video-generation AI**.

## Core Philosophy

Instead of fighting temporal flickering in AI video generators, this pipeline uses traditional Japanese **limited cel animation (リミテッドアニメ / 2コマ打ち)**:

1. **Empty painted background plates (`plate_*.webp`)** — zero characters, optional lighting variants (dusk, rain, snow, noon).
2. **Tight-cropped transparent character cels (`c_*.webp`)** — key poses, 3-state mouth swaps (closed / half / open), blinks, and 1–3 in-between frames (`ib_*`) per pose change.
3. **Optional garment hue masks (`h_*.webp`)** — isolated clothing cutouts for non-destructive live recoloring.
4. **Code-rendered / perspective-warped props & monitors (`screen_*.webp`)** — crisp vector/HUD overlays composited cleanly onto matte screens.
5. **Voice-driven 24fps X-sheet (`xs.json`, `sheet.json`)** — RMS amplitude per character selects mouth shapes on strict 2-frame holds (`2コマ打ち` = 12 drawings/sec on a 24fps timeline).
6. **Live photography pass (`撮影`)** — background-matched color grading (`brightness / saturate / hue-rotate`), half-res diffusion bloom, and warm radial vignette.

## Folder Structure

| Path | Contents |
| --- | --- |
| [`site/`](site/index.html) | Faithful offline mirror of the original Claude artifact (HTML, `xs.json`, `sheet.json`, `voice.mp3`, and all 90 `.webp` cels) |
| [`app/`](app/index.html) | Reusable data-driven **Cel Animation Studio** web app (project loader, 3D explode view, X-sheet scrubber, ±2f stepping, PNG snapshot, WebM recorder) |
| [`projects/manzai/`](projects/manzai/project.json) | Declarative `project.json` manifest loading `site/` inside `app/` |
| [`tools/`](tools/) | Python CLI pipeline: `pack_cels.py`, `build_xsheet.py`, `render_screen.py`, `render_video.py`, `sample_script.json`, plus the recast/QA set: `pack_to_reference.py`, `measure_cels.py`, `match_palette.py`, `fix_variants.py`, `build_hue_masks.py`, `measure_frame_jitter.py` |
| [`skill/`](skill/SKILL.md) | Agent skill (`SKILL.md` + schema & prompt references) for producing new cel-animated anime scenes |
| [`REVERSE_ENGINEERING.md`](REVERSE_ENGINEERING.md) | Full technical teardown of the original artifact's architecture, asset budget, timing, and shaders |
| [`WORKFLOW.md`](WORKFLOW.md) | Step-by-step production playbook for creating new anime episodes (including *Silicon Wars* scenes) |

## Quick Start

Serve the repository root (required for `fetch()` of JSON/WebP assets):

```powershell
py -m http.server 8000
```

Then open:
- **Original downloaded site:** `http://localhost:8000/apps/cell_editor/site/`
- **Reusable Cel Studio app:** `http://localhost:8000/apps/cell_editor/app/`

To render an offline H.264 MP4 (with bloom, vignette, and audio) from any project:

```powershell
.venv\Scripts\python.exe apps/cell_editor/tools/render_video.py `
  --project apps/cell_editor/projects/manzai/project.json `
  --output tmp/manzai_render.mp4
```

## Recasting an Existing Scene (replace the characters, keep the scene)

The `tools/` recast set swaps new characters into an existing scene's cels
in place — same filenames, same timeline — while holding the registration
and palette discipline that keeps limited animation stable. The manzai
scene's TSMC/ASML recast was produced this way:

1. `pack_to_reference.py --init-targets` — snapshot the original cels'
   offsets/sizes as packing targets; then pack each generated green-screen
   pose onto its reference cel's exact window (`--like <base>` for variants,
   which forces the base's exact packed window).
2. `match_palette.py` — gain-match every cel to the character's key pose
   (generators return some poses in a darker/warmer grade; unmatched, the
   character's colors step mid-sequence).
3. `fix_variants.py` — rebuild mouth/blink variants as true face-only edits
   (RGB and alpha transplanted only inside the mouth/eye mask recovered
   from the original cels' variant diffs; alpha blends so a closed jaw
   shrinks the silhouette instead of leaving a jaw remnant). AI editors
   re-render the whole figure when asked for a mouth swap; unmeasured,
   that reads as constant jitter. Verify each variant's face crop — the
   recovered mask can sit off the new character's feature.
4. `build_hue_masks.py` — re-extract `h_*` garment masks from the final cels.
5. QA gates: `measure_cels.py` (seat-line registration, per-cel palette
   deviation, variant diff share) before install, and
   `measure_frame_jitter.py` on the rendered MP4 after (a pure mouth swap
   should change ~0.1% of the frame, not ~5%).
