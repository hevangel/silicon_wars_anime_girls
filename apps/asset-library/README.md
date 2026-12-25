# Silicon Wars · Asset Library

Clean-room local image and video library inspired by Tsumiki workflows, built
with zero third-party `.exe` binaries and zero extra package installs (Python
stdlib + SQLite FTS5 + Pillow + NumPy + FFmpeg).

## Quick Start

From the repo root (`B:\silicon_wars_anime_girls`):

```powershell
# 1. Index / import all configured image & video folders
.venv\Scripts\python.exe apps/asset-library/indexer.py

# 2. Start the local web UI (binds strictly to 127.0.0.1:5210)
.venv\Scripts\python.exe apps/asset-library/server.py
```

Then open **http://127.0.0.1:5210**.

## Registered Folders

Configured in [`config.json`](config.json). Original files are never moved,
copied, or overwritten (including archival files in `scratchpad/`).

- `characters/`, `chapters/`, `art/`, `library/`
- `apps/pose-costume/output/` (reads sidecar `generation.json` & `generation.prompt.md`)
- `apps/cell_editor/site/`
- `website/artwork/`, `website/comics/`, `website/games/`, `website/tutorial/`
- `scratchpad/` (marked archival)

Runtime database, WebP thumbnails, and non-destructive tool outputs live under
`apps/asset-library/data/` (gitignored).

## Features

- **SQLite FTS5 search** across filename, path, character ID, tags, prompt, negative prompt, model, and LoRAs with inline match highlighting and zero-result fallback suggestions (with hit counts).
- **Source auto-detection pills**: `GPT Image` (OpenAI C2PA provenance header/tail check), `Pose-Costume` (sidecar JSON), `ComfyUI`, `SD / Forge`, `NovelAI`, `Cel Editor`, `Video`, and `Other`.
- **Video support**: FFmpeg poster thumbnails and HTTP `Range` streaming so MP4/WebM scrubbing works smoothly in the viewer.
- **Recently viewed** list (latest 300 opened assets) and refresh (`↻`) badge showing pending added/modified/removed files.
- **3-image overlay compare** (`Ctrl`+click) with opacity slider and transparency backdrop switcher (checkerboard, white, black, or custom color).
- **Non-destructive batch background removal**: sequential resumable queue with progress, ETA, pause/resume, cache skip, and **Export to folder…**. Automatically uses `rembg` if installed; otherwise uses a fast border-connected NumPy/PIL flood-fill cutout.
- **Non-AI B&W manga blotch/haze cleanup**: deterministic NumPy/PIL pass (up to 12 MP) that evens out hazy near-blacks, cleans white paper margins, and smooths noisy flat-gray areas while preserving ink lines and lettering.
