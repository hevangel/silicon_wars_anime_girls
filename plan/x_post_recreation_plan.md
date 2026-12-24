# X Post Recreation Plan

Workflow for reading reference X posts, downloading their text and images/videos, translating prompts to English, and regenerating each scene with one of the Silicon Wars characters.

## Folder Structure

Each X post gets its own folder under `library/`:

```text
library/<x-post-stub>/
├── original_post.md        # Source URL, author metadata, and original post text
├── prompt.en.md            # English translation of the post and prompt
└── reference/              # Original downloaded X image(s)/video(s) + metadata
    ├── 01.jpg / 01.png / 01.mp4
    └── source_metadata.json
```

## Workflow Steps

For each X post in the queue:

1. **Read the X post** — Fetch the source URL and review the post text, image(s)/video(s), composition, lighting, and pose.
2. **Download text and media** — Save `original_post.md` and download original media into `library/<x-post-stub>/reference/` (do not overwrite archival originals under `scratchpad/originals/`).
3. **Translate prompt to English** — Write `prompt.en.md` with an English translation ready for generation.
4. **Select a character** — Pick a Silicon Wars character from [characters/INDEX.md](../characters/INDEX.md) and read her profile before adapting the prompt.
5. **Regenerate with the character** — Recreate the scene using the chosen character, keeping character identity locked and recording the accepted generation inputs beside the render.
6. **Review & save** — Save the regenerated asset inside the folder (or appropriate character folder) and mark the item complete below.

## Recreation Tracker

Status key: `[ ] Pending` · `[~] In progress` · `[x] Done`

| # | Status | X Post URL | Author | Text & Media Downloaded | Translated | Character | Regenerated | Library Folder | Notes |
|---:|:---:|---|---|:---:|:---:|---|:---:|---|---|
| 1 | [x] Done | https://x.com/yukijiokuribito/status/2135269111563432016?a=l7HX9DfSd-Q31s6Ob2k&s=20 | `@yukijiokuribito` | [x] | [x] | Oracle | [x] | [yukijiokuribito-24-hair-styles](../library/yukijiokuribito-24-hair-styles/) | 4 photos (`01.jpg`–`04.jpg`); 24 hair rendering techniques (`website/artwork/oracle-hair-styles/`) |
| 2 | [x] Done | https://x.com/icemilk007/status/2135533636330152095?a=pOp3eTDIdqLbGnmlo3Q&s=20 | `@icemilk007` | [x] | [x] | AMD | [x] | [icemilk007-body-focus-angles](../library/icemilk007-body-focus-angles/) | 6 photos (`01.jpg`–`06.jpg`); 24 body-part focus framing studies (`website/artwork/amd-body-focus/`) |
| 3 | [~] In progress | https://x.com/japako_jp/status/2135338359459582295?a=r_Z60YVD_CNNOaNpbAM&s=20 | `@japako_jp` | [x] | [x] | — | [ ] | [japako-sitting-poses](../library/japako-sitting-poses/) | 9 PNGs (`01.png`–`09.png`); sitting poses guide |
| 4 | [~] In progress | https://x.com/G8k9jrh5T580304/status/2135310626843144330?a=WjqO2UzbTJFfIKyZ8vg&s=20 | `@G8k9jrh5T580304` | [x] | [x] | — | [ ] | [g8k9jrh5t580304-composition-grids](../library/g8k9jrh5t580304-composition-grids/) | 3 photos (`01.jpg`–`03.jpg`); composition grid sheets |
| 5 | [~] In progress | https://x.com/shinopo_xq/status/2135492222149919095?a=c7pkjEzwjHVIwLqKQxE&s=20 | `@shinopo_xq` | [x] | [x] | — | [ ] | [shinopo-48-manga-panels](../library/shinopo-48-manga-panels/) | 4 photos (`01.jpg`–`04.jpg`); 48 manga panels (quotes `@uniyume`) |
| 6 | [~] In progress | https://x.com/123ywyd/status/2135327272072798689?a=Ly8djqSHRmXbOSYoQq0&s=20 | `@123ywyd` | [x] | [x] | — | [ ] | [123ywyd-turnaround-beat-dance](../library/123ywyd-turnaround-beat-dance/) | 1 video (`01.mp4`, 23.3s, 1088×1920) + thumbnail |
| 7 | [~] In progress | https://x.com/Eris_Create_Lab/status/2133034883333439676?a=BzZR8oYEUW2h6r-Oqhg&s=20 | `@Eris_Create_Lab` | [x] | [x] | — | [ ] | [eris-create-lab-street-snap-op](../library/eris-create-lab-street-snap-op/) | 1 video (`01.mp4`, 15s, 1280×704) + thumbnail; 10-cut anime OP |
| 8 | [~] In progress | https://x.com/kawai_design/status/2135352156127707452?a=Vruuou8zQgG3j7M_LUE&s=20 | `@kawai_design` | [x] | [x] | — | [ ] | [kawai-design-120-terms](../library/kawai-design-120-terms/) | 1 infographic (`01.jpg`, 3277×4096); 120 design terms |
| 9 | [~] In progress | https://x.com/comback_nao6/status/2135300561235050717?a=_6ENYpaNiRO-PxhbLRw&s=20 | `@comback_nao6` | [x] | [x] | — | [ ] | [comback-nao6-20-subtle-allures](../library/comback-nao6-20-subtle-allures/) | 20 photos (`01.jpg`–`20.jpg`, 1008×1792); 4-panel themes |
| 10 | [~] In progress | https://x.com/VoxcatAI/status/2135503343015629214?a=DJIFlyYF20v7pmCjhS0&s=20 | `@VoxcatAI` | [x] | [x] | — | [ ] | [voxcat-ligne-claire-dry-brush](../library/voxcat-ligne-claire-dry-brush/) | 4 photos (`01.jpg`–`04.jpg`, 941×1672); Post-Superflat × Ligne Claire × Dry Brush |

## TODO Checklist

- [x] **1. `@yukijiokuribito`** — [yukijiokuribito-24-hair-styles](../library/yukijiokuribito-24-hair-styles/)
  - [x] Read post
  - [x] Download text and images (`reference/01.jpg`–`04.jpg`)
  - [x] Translate prompt to English (`prompt.en.md`)
  - [x] Assign character (`Oracle`)
  - [x] Regenerate image with character (`website/artwork/oracle-hair-styles/`, 24/24 verified)
- [x] **2. `@icemilk007`** — [icemilk007-body-focus-angles](../library/icemilk007-body-focus-angles/)
  - [x] Read post
  - [x] Download text and images (`reference/01.jpg`–`06.jpg`)
  - [x] Translate post to English (`prompt.en.md`)
  - [x] Assign character (`AMD`)
  - [x] Regenerate image with character (`website/artwork/amd-body-focus/`, pre-generated casual ref + 24/24 verified)
- [ ] **3. `@japako_jp`** — [japako-sitting-poses](../library/japako-sitting-poses/)
  - [x] Read post
  - [x] Download text and images (`reference/01.png`–`09.png`)
  - [x] Translate post to English (`prompt.en.md`)
  - [ ] Assign character
  - [ ] Regenerate image with character
- [ ] **4. `@G8k9jrh5T580304`** — [g8k9jrh5t580304-composition-grids](../library/g8k9jrh5t580304-composition-grids/)
  - [x] Read post
  - [x] Download text and images (`reference/01.jpg`–`03.jpg`)
  - [x] Translate prompt to English (`prompt.en.md`)
  - [ ] Assign character
  - [ ] Regenerate image with character
- [ ] **5. `@shinopo_xq`** — [shinopo-48-manga-panels](../library/shinopo-48-manga-panels/)
  - [x] Read post
  - [x] Download text and images (`reference/01.jpg`–`04.jpg`)
  - [x] Translate post to English (`prompt.en.md`)
  - [ ] Assign character
  - [ ] Regenerate image with character
- [ ] **6. `@123ywyd`** — [123ywyd-turnaround-beat-dance](../library/123ywyd-turnaround-beat-dance/)
  - [x] Read post
  - [x] Download text and video (`reference/01.mp4` + `01_thumbnail.jpg`)
  - [x] Translate prompt to English (`prompt.en.md`)
  - [ ] Assign character
  - [ ] Regenerate video with character
- [ ] **7. `@Eris_Create_Lab`** — [eris-create-lab-street-snap-op](../library/eris-create-lab-street-snap-op/)
  - [x] Read post
  - [x] Download text and video (`reference/01.mp4` + `01_thumbnail.jpg`)
  - [x] Translate prompt to English (`prompt.en.md`)
  - [ ] Assign character
  - [ ] Regenerate video with character
- [ ] **8. `@kawai_design`** — [kawai-design-120-terms](../library/kawai-design-120-terms/)
  - [x] Read post
  - [x] Download text and image (`reference/01.jpg`)
  - [x] Translate post to English (`prompt.en.md`)
  - [ ] Assign character
  - [ ] Regenerate image with character
- [ ] **9. `@comback_nao6`** — [comback-nao6-20-subtle-allures](../library/comback-nao6-20-subtle-allures/)
  - [x] Read post
  - [x] Download text and images (`reference/01.jpg`–`20.jpg`)
  - [x] Translate post to English (`prompt.en.md`)
  - [ ] Assign character
  - [ ] Regenerate image(s) with character
- [ ] **10. `@VoxcatAI`** — [voxcat-ligne-claire-dry-brush](../library/voxcat-ligne-claire-dry-brush/)
  - [x] Read post
  - [x] Download text and images (`reference/01.jpg`–`04.jpg`)
  - [x] Translate prompt to English (`prompt.en.md`)
  - [ ] Assign character
  - [ ] Regenerate image(s) with character
