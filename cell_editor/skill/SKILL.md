---
name: cel-anime-studio
description: >-
  Generate limited cel-animated anime scenes (24fps, 2-frame hold / 2コマ打ち) with
  voice-driven lip-sync, tight-cropped transparent WebP cels, perspective-warped
  monitor overlays, live lighting grading, and anime photography bloom — without
  video-generation AI. Use when the user wants to build an animated anime skit,
  dialogue scene, interactive cel compositor, or MP4 from character references.
---

# Cel Anime Studio Skill

Produce temporally consistent, hand-crafted-looking Japanese limited cel animation using the pipeline in `cell_editor/`.

## When to Use

- Creating an animated 2-character dialogue, comedy skit, or commentary scene (e.g. *Silicon Wars* characters).
- Converting static character poses + TTS audio into a 24fps interactive cel compositor (`cell_editor/app/`) and/or MP4 video.
- Packing raw transparent/green-screen cels into tight-cropped WebP assets with offset maps (`offsets.json`).
- Generating 24fps X-sheets (`xs.json`, `sheet.json`) with automatic RMS lip-sync, 2-frame holds (`2コマ打ち`), blinks, and in-betweens.

## Core Architecture Rules

1. **No AI video generation.** Every frame is composited from crisp, still transparent cels (`RGBA` WebP) over a static empty painted background plate (`RGB` WebP).
2. **24 fps timeline, 2-frame hold (`2コマ打ち`).** Character cel swaps happen exclusively on even frame indices (`f % 2 == 0`), giving authentic 12 drawings/sec anime motion.
3. **Shared pose bounding boxes.** Mouth (`__m_half`, `__m_open`, `__m_closed`) and blink (`__blink`) variants of a key pose MUST be edited in-place from the same base canvas so their cropped `[x, y]` offset and pixel size match exactly (zero jitter).
4. **Separate per-speaker audio.** Keep one audio track per character before mixing so `build_xsheet.py` computes clean, crosstalk-free lip-sync envelopes.
5. **Photography pass (`撮影`).** Always unify foreground cels with the background plate using lighting grade (`brightness / saturate / hue-rotate`), half-res diffusion bloom, and subtle warm vignette.

## Step-by-Step Execution

### 1. Prepare Project Folder & Script Spec
Create `cell_editor/projects/<episode_id>/` with:
- `raw_cels/` — full-canvas (`1672×941`) background plates (`plate_*.png`) and transparent/chroma-key character cels (`c_*.png`).
- `audio/` — one WAV/MP3 per speaker (`<char_id>.wav`).
- `script.json` — copy and adapt `cell_editor/tools/sample_script.json`. See [`references/data_schemas.md`](references/data_schemas.md).

### 2. Generate Visual Assets
If generating artwork for a new episode:
- For *Silicon Wars* episodes, read `bible/story_bible.md` and the relevant character profiles in `characters/INDEX.md` first.
- Follow the prompt templates in [`references/prompt_recipes.md`](references/prompt_recipes.md) to generate:
  1. Empty background plate (`plate_base.png`) + optional lighting variants.
  2. 3–5 key poses per character (`c_<pose>.png`).
  3. Inpainted mouth/blink variants (`__m_half`, `__m_open`, `__blink`).
  4. 1–3 in-between cels (`c_ib_<pose>_<pct>.png`) for major pose transitions.

### 3. Pack Cels to Tight-Cropped WebP + Offsets
```powershell
.venv\Scripts\python.exe cell_editor/tools/pack_cels.py `
  --input cell_editor/projects/<episode_id>/raw_cels `
  --output cell_editor/projects/<episode_id> `
  --width 1672 --height 941
```
Optional flags:
- `--chroma-key 00ff00 --tolerance 65` for green-screen character renders.
- `--hue-mask-prefix c_R --hue-range 20 55 --sat-min 0.35` to extract live-recolorable garment masks (`h_*.webp`).

### 4. Warp Monitor / HUD Overlays (Optional)
```powershell
.venv\Scripts\python.exe cell_editor/tools/render_screen.py `
  --image <2d_ui.png> `
  --quad x0,y0,x1,y1,x2,y2,x3,y3 `
  --canvas 1672x941 `
  --output cell_editor/projects/<episode_id>/a/screen_main.webp
```
Add the printed `[x, y]` offset to `offsets.json`.

### 5. Build X-Sheet, Timeline & Studio Manifest
```powershell
.venv\Scripts\python.exe cell_editor/tools/build_xsheet.py `
  --script cell_editor/projects/<episode_id>/script.json `
  --offsets cell_editor/projects/<episode_id>/offsets.json `
  --output cell_editor/projects/<episode_id>
```
This outputs `xs.json`, `sheet.json`, `project.json`, and mixed `voice.mp3`.

### 6. Preview & Render Final Video
- **Interactive studio preview:** serve repo root (`py -m http.server 8000`) and open `http://localhost:8000/cell_editor/app/?project=../projects/<episode_id>/project.json`.
- **Single-frame QA render:**
  ```powershell
  .venv\Scripts\python.exe cell_editor/tools/render_video.py `
    --project cell_editor/projects/<episode_id>/project.json `
    --frame 12 --output tmp/qa_frame.png
  ```
- **Full 24fps MP4 render:**
  ```powershell
  .venv\Scripts\python.exe cell_editor/tools/render_video.py `
    --project cell_editor/projects/<episode_id>/project.json `
    --output cell_editor/projects/<episode_id>/final.mp4
  ```

## References
- [`references/data_schemas.md`](references/data_schemas.md) — Exact JSON schemas for `project.json`, `xs.json`, `sheet.json`, and `script.json`.
- [`references/prompt_recipes.md`](references/prompt_recipes.md) — Image-generation prompts for plates, key poses, mouth swaps, and in-betweens.
- [`../REVERSE_ENGINEERING.md`](../REVERSE_ENGINEERING.md) — Deep technical analysis of the reference artifact.
- [`../WORKFLOW.md`](../WORKFLOW.md) — Full production guide.
