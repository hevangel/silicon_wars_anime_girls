# The TSMC Motion Course

Part IV of the **TSMC Visual Literacy Series** — *Temporal Vocabulary, Grammar
and Semantics*. Parts I–III worked in stills: style
([Part I](../tsmc-styles/)), visual decisions ([Part II](../tsmc-seeing/)) and
meaning ([Part III](../tsmc-storytelling/)). This course adds time: duration,
easing, acting, camera movement, editing and sound, taught through controlled
comparisons against ten approved control stills (M00–M09). Each comparison
group plays its variants side by side with synchronized playback, and every
clip carries its full generation record (job id, control, mode, prompt spec)
in an inspection panel.

- 40 lessons in eight modules (A Temporal Vocabulary · B The Principles of
  Animation · C Character Acting and Physical Performance · D Camera Language
  and Cinematography · E Temporal Grammar and Mise-en-Scène · F Editing and
  Montage · G Temporal Semantics and Narrative Direction · H AI-Native Video
  Direction and Production), 81 comparison groups, 263 video studies.
- Production is staged (Stage 2 pilots first, then full production in
  batches). Studies not yet produced appear as labeled placeholders with
  their prompt spec on the record.

## Files

- `index.html`, `style.css`, `app.js` — the static page (no framework).
- `motion.json` — generated public course data; do not edit by hand.
- `generation-manifest.json` — canonical copy of the study manifest.
- `clips/` — the produced study clips (`clips/l<NN>/<group>/<job-id>.mp4`)
  and the control stills (`clips/controls/`). Clips are committed under
  **Git LFS** (see the repo `.gitattributes`) and served by the Actions-based
  Pages deployment.
- `tools/build_motion.py` — builds `motion.json` and `clips/` from the study
  workspace (`$TSMC_MOTION_DIR`, default `~/workspace/tsmc_motion_study`):
  the manifest (one job per variant) joined with the curriculum (module
  titles, group order and invariants). A variant is published as *produced*
  when a clip for its job id is found in the study workspace — searched in
  `clips/`, then `pilots/encoded/`, then `pilots/derived/` — and copied
  verbatim (delivery encodes are made in the study workspace; no re-encode
  happens here). Otherwise it is published as a pending placeholder.
- `tools/validate_motion.py` — validates the built data against the study
  manifest and the files on disk (structure counts 8/40/81/263, clip
  existence, probed dimensions/duration, no orphan files).

## Build

```sh
python3 tools/build_motion.py        # or TSMC_MOTION_DIR=/path/to/study python3 tools/build_motion.py
python3 tools/validate_motion.py
```

Serve the folder over HTTP to view it (browsers block local JSON fetches):

```sh
python3 -m http.server 8077 --directory website/tutorial/tsmc-motion
```

Raw generations, rejected takes and pilot reports live in the study
workspace, not in this repository. All clips are AI-generated studies of a
fictional character, made for education.
