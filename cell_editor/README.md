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
| [`tools/`](tools/) | Python CLI pipeline: `pack_cels.py`, `build_xsheet.py`, `render_screen.py`, `render_video.py`, `sample_script.json` |
| [`skill/`](skill/SKILL.md) | Agent skill (`SKILL.md` + schema & prompt references) for producing new cel-animated anime scenes |
| [`REVERSE_ENGINEERING.md`](REVERSE_ENGINEERING.md) | Full technical teardown of the original artifact's architecture, asset budget, timing, and shaders |
| [`WORKFLOW.md`](WORKFLOW.md) | Step-by-step production playbook for creating new anime episodes (including *Silicon Wars* scenes) |

## Quick Start

Serve the repository root (required for `fetch()` of JSON/WebP assets):

```powershell
py -m http.server 8000
```

Then open:
- **Original downloaded site:** `http://localhost:8000/cell_editor/site/`
- **Reusable Cel Studio app:** `http://localhost:8000/cell_editor/app/`

To render an offline H.264 MP4 (with bloom, vignette, and audio) from any project:

```powershell
.venv\Scripts\python.exe cell_editor/tools/render_video.py `
  --project cell_editor/projects/manzai/project.json `
  --output tmp/manzai_render.mp4
```
