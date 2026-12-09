# Anime Generation Workflow (Limited Cel-Animation Style)

This workflow lets you produce crisp, temporally stable, interactive or MP4 anime episodes — including **Silicon Wars** dialogues and skits — using **still image generation + TTS + Python cel compositing** instead of unstable AI video generation.

---

## Why This Style Works So Well for AI-Assisted Anime

| Problem with AI Video Generators | How the Cel-Compositing Pipeline Solves It |
| --- | --- |
| Character identity & costume drift over 10–30s | Each key pose is generated & QA'd as a high-res still against your character reference card |
| Mushy lip-sync detached from dialogue | Voice RMS envelope drives 3-state mouth cels (`closed / half / open`) locked to 24fps |
| Uncanny 60fps morphing / "AI slop" motion | Strict **2-frame hold (`2コマ打ち`)** + 1–3 planned in-betweens gives authentic anime snappiness |
| Re-generating the whole video for 1 tweak | Layers are decoupled: swap the background, telop, voice line, or hoodie hue in seconds |

---

## Step-by-Step Production Pipeline

### Stage 1 — Script, Dialogue & Separate Voice Tracks
1. Write a 10–30 second script (typically 2 characters, 6–14 lines) with comedic or dramatic beats.
2. Generate **separate audio tracks per speaker** (e.g. Gemini TTS, ElevenLabs, VOICEVOX, or recorded voice):
   - `audio/<charA>.wav` (speaker A's lines placed at their exact timestamps, silent elsewhere)
   - `audio/<charB>.wav` (speaker B's lines placed at their exact timestamps, silent elsewhere)
   - Keeping tracks separate is critical: it allows `build_xsheet.py` to compute clean, zero-crosstalk RMS lip-sync envelopes for each character.
3. Record exact line start/end timestamps in your `script.json` (see [`tools/sample_script.json`](tools/sample_script.json)).

### Stage 2 — Background Plates (`plate_*.png`)
1. Generate **1 master empty background** at `1672×941` (16:9) with **zero characters** and a flat matte rectangle wherever a monitor/screen will sit.
2. Optional lighting variants (`plate_rain`, `plate_snow`, `plate_night`): use img2img / edit-image on the master plate so camera perspective and furniture geometry stay **pixel-identical**.
3. Define matching foreground lighting grades (`{ b, s, h }`) in `script.json -> plates`.

### Stage 3 — Character Key Poses, Mouth Variants & In-Betweens
For each character (read their profile in `characters/INDEX.md` first for *Silicon Wars*):
1. **Generate 3–5 Key Poses** on a clean flat chroma-key background (or extract alpha cleanly with matte/segmentation) aligned to the exact camera angle and seat position of the background plate:
   - `c_keyA.png` (neutral/base, mouth closed)
   - `c_A_point.png`, `c_A_shock.png`, `c_A_smug.png`, etc.
2. **Generate Mouth & Blink Variants** by **inpainting ONLY the face/mouth/eyes** of each key pose (keeps silhouette & bounding box 100% identical!):
   - `c_<pose>__m_half.png` (half-open mouth)
   - `c_<pose>__m_open.png` (wide-open mouth)
   - `c_<pose>__blink.png` (closed eyes, mouth closed — needed on neutral/listening poses)
3. **Generate 1–3 In-Betweens (`c_ib_<pose>_<pct>.png`)** for major arm/torso pose transitions (e.g. `_33`, `_67` or `_25`, `_50`, `_75`). Even 1 midpoint cel (`_50`) held for 2 frames makes pose switches feel hand-animated.
4. **Separate Furniture/Props** if characters will slide or scale (`chair.png`, `desk.png`) and any interactive stamps (`cat.png`).

### Stage 4 — Pack Cels & Extract Garment Hue Masks
Run `pack_cels.py` to chroma-key (if needed), tight-crop every cel to its minimal bounding box, save optimized `.webp` files into `<project>/a/`, and generate `offsets.json`:

```powershell
.venv\Scripts\python.exe apps/cell_editor/tools/pack_cels.py `
  --input projects/my_ep/raw_cels `
  --output projects/my_ep `
  --width 1672 --height 941 `
  --hue-mask-prefix c_A --hue-range 345 20 --sat-min 0.35
```
*(Add `--chroma-key 00ff00 --tolerance 65` if your raw cels have a solid green-screen background.)*

### Stage 5 — Perspective-Warp Monitor / HUD Screens (Optional)
If your scene has a monitor, chart, or benchmark display, design the 2D UI cleanly (HTML/Canvas/Figma/Python), then warp it into the monitor's 4 corners on the background plate:

```powershell
.venv\Scripts\python.exe apps/cell_editor/tools/render_screen.py `
  --image projects/my_ep/raw_screens/bench_v1.png `
  --quad 626,238,1093,209,1080,492,613,505 `
  --canvas 1672x941 `
  --output projects/my_ep/a/screen_bench_a.webp
```
Record the printed `offset=[x, y]` in `offsets.json` under `"screen_bench_a"`.

### Stage 6 — Generate the 24fps X-Sheet (`xs.json`, `sheet.json`, `project.json`)
Run `build_xsheet.py` to analyze the per-character audio envelopes, enforce 2-frame holds (`2コマ打ち`), insert blinks and in-betweens, mix `voice.mp3`, and emit the studio manifest:

```powershell
.venv\Scripts\python.exe apps/cell_editor/tools/build_xsheet.py `
  --script projects/my_ep/script.json `
  --offsets projects/my_ep/offsets.json `
  --output projects/my_ep
```

### Stage 7 — Interactive QA in Cel Studio & Final Video Render
1. Start a local server (`py -m http.server 8000`) and open:
   `http://localhost:8000/apps/cell_editor/app/?project=../projects/my_ep/project.json`
2. Scrub the X-sheet, step `±2f` with Arrow keys, toggle **3D Explode View** to inspect layer registration & alpha edges, and test background lighting plates.
3. Export a crisp 24fps H.264 MP4 with full anime photography (bloom + vignette + mixed audio):

```powershell
.venv\Scripts\python.exe apps/cell_editor/tools/render_video.py `
  --project projects/my_ep/project.json `
  --output projects/my_ep/final.mp4
```
