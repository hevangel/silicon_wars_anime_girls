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

Produce temporally consistent, hand-crafted-looking Japanese limited cel animation using the pipeline in `apps/cell_editor/`.

## When to Use

- Creating an animated 2-character dialogue, comedy skit, or commentary scene (e.g. *Silicon Wars* characters).
- Converting static character poses + TTS audio into a 24fps interactive cel compositor (`apps/cell_editor/app/`) and/or MP4 video.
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
Create `apps/cell_editor/projects/<episode_id>/` with:
- `raw_cels/` — full-canvas (`1672×941`) background plates (`plate_*.png`) and transparent/chroma-key character cels (`c_*.png`).
- `audio/` — one WAV/MP3 per speaker (`<char_id>.wav`).
- `script.json` — copy and adapt `apps/cell_editor/tools/sample_script.json`. See [`references/data_schemas.md`](references/data_schemas.md).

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
.venv\Scripts\python.exe apps/cell_editor/tools/pack_cels.py `
  --input apps/cell_editor/projects/<episode_id>/raw_cels `
  --output apps/cell_editor/projects/<episode_id> `
  --width 1672 --height 941
```
Optional flags:
- `--chroma-key 00ff00 --tolerance 65` for green-screen character renders.
- `--hue-mask-prefix c_R --hue-range 20 55 --sat-min 0.35` to extract live-recolorable garment masks (`h_*.webp`).

### 4. Warp Monitor / HUD Overlays (Optional)
```powershell
.venv\Scripts\python.exe apps/cell_editor/tools/render_screen.py `
  --image <2d_ui.png> `
  --quad x0,y0,x1,y1,x2,y2,x3,y3 `
  --canvas 1672x941 `
  --output apps/cell_editor/projects/<episode_id>/a/screen_main.webp
```
Add the printed `[x, y]` offset to `offsets.json`.

### 5. Build X-Sheet, Timeline & Studio Manifest
```powershell
.venv\Scripts\python.exe apps/cell_editor/tools/build_xsheet.py `
  --script apps/cell_editor/projects/<episode_id>/script.json `
  --offsets apps/cell_editor/projects/<episode_id>/offsets.json `
  --output apps/cell_editor/projects/<episode_id>
```
This outputs `xs.json`, `sheet.json`, `project.json`, and mixed `voice.mp3`.

### 6. Preview & Render Final Video
- **Interactive studio preview:** serve repo root (`py -m http.server 8000`) and open `http://localhost:8000/apps/cell_editor/app/?project=../projects/<episode_id>/project.json`.
- **Single-frame QA render:**
  ```powershell
  .venv\Scripts\python.exe apps/cell_editor/tools/render_video.py `
    --project apps/cell_editor/projects/<episode_id>/project.json `
    --frame 12 --output tmp/qa_frame.png
  ```
- **Full 24fps MP4 render:**
  ```powershell
  .venv\Scripts\python.exe apps/cell_editor/tools/render_video.py `
    --project apps/cell_editor/projects/<episode_id>/project.json `
    --output apps/cell_editor/projects/<episode_id>/final.mp4
  ```

### 7. Recast an Existing Scene (Replace Characters, Keep the Scene)

To swap new characters into an existing scene's cels in place (same
filenames, timeline, plates and audio), use the recast tool set in
`apps/cell_editor/tools/`. Order matters:

1. **Pack onto the reference windows** — `pack_to_reference.py --init-targets`
   snapshots the original cels' offsets/sizes; pack each generated
   green-screen pose onto its reference cel's exact bbox, and every
   mouth/blink variant with `--like <base>` so it ships in the base's exact
   packed window. (The packer also degreens generator-baked green in hair;
   skip that assumption if a design legitimately contains green.)
2. **Match palettes** — `match_palette.py` per character toward the key
   pose. Generators grade some poses darker/warmer; check first with
   `measure_cels.py` (hair/white band mean per cel; >~6 RGB from the key
   pose will visibly step on screen).
3. **Fix the variants** — `fix_variants.py`. An AI editor asked to "change
   only the mouth" re-renders the whole figure (measured: 20-40% of pixels
   differ, silhouette wanders), which reads as constant jitter and color
   shift on every lip-sync swap. The fix transplants RGB and alpha only
   inside the mouth/eye mask recovered from a reference set whose
   variants are truly face-only (e.g. the original cels in git history).
   Alpha must blend with the variant, not be imposed from the base: a
   closed-mouth variant's jaw is smaller than the open-mouth base's, and
   imposed alpha leaves the base's mouth interior as a dark blob on the
   chin. The reference mask is also only approximately placed for a new
   character — verify EVERY variant's face crop at full resolution
   before shipping (a misplaced mask pasted a second mouth onto the
   chin in one recast, at a "healthy" diff %); re-localize from the new
   pair's own diff where the guide misses.
4. **Rebuild hue masks** — `build_hue_masks.py` from the final cels.
5. **Verify numerically AND by eye** — `measure_cels.py`: seat line
   (alpha bottom + offset) within ~1-2 px across each transition chain,
   variant alpha identical to base outside the edit region and differing
   pixels <~1% (face only); then read every variant's face crop at full
   resolution — numbers do not catch a misplaced mouth. After
   rendering, `measure_frame_jitter.py`: a pure mouth-swap frame pair
   should change ~0.1% of the frame; ~5% means the variants are still
   re-renders.

## References
- [`references/data_schemas.md`](references/data_schemas.md) — Exact JSON schemas for `project.json`, `xs.json`, `sheet.json`, and `script.json`.
- [`references/prompt_recipes.md`](references/prompt_recipes.md) — Image-generation prompts for plates, key poses, mouth swaps, and in-betweens.
- [`../REVERSE_ENGINEERING.md`](../REVERSE_ENGINEERING.md) — Deep technical analysis of the reference artifact.
- [`../WORKFLOW.md`](../WORKFLOW.md) — Full production guide.
