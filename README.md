# Silicon Wars

<table>
  <tr>
    <td align="center"><img src="characters/intel/reference_card.jpg" width="180" alt="Intel — The Blue Empress"><br><strong>Intel</strong></td>
    <td align="center"><img src="characters/amd/reference_card.jpg" width="180" alt="AMD — The Crimson Challenger"><br><strong>AMD</strong></td>
    <td align="center"><img src="characters/nvidia/reference_card.jpg" width="180" alt="Nvidia — The Emerald Queen"><br><strong>Nvidia</strong></td>
  </tr>
</table>

A manga universe personifying technology, AI, and semiconductor companies. Fictional fan art unaffiliated with the companies.

**Live site:** [hevangel.github.io/silicon_wars_anime_girls](https://hevangel.github.io/silicon_wars_anime_girls/) · [Season One Comics](https://hevangel.github.io/silicon_wars_anime_girls/website/comics/)

| Folder | What lives there |
| --- | --- |
| [bible/](bible/README.md) | Series canon, story arcs, and visual continuity |
| [characters/](characters/INDEX.md) | 32 Season 1 profiles with art prompts and available illustrated references |
| [chapters/](chapters/README.md) | Scripts, storyboards, panel source, and lettering |
| [layouts/](layouts/README.md) | Reusable page geometry and reading order |
| [workflows/](workflows/README.md) | Generation and review conventions |
| [website/](website/index.html) | Character reference-card gallery (content in `website/data/*.json`) |
| [website/artwork/](website/artwork/index.html) | Artwork portfolio with individually designed illustration pages |
| [apps/cell_editor/](apps/cell_editor/README.md) | Limited cel-animation studio, offline reference mirror, 24fps X-sheet/compositing CLI tools, and agent skill |
| [apps/pose-costume/](apps/pose-costume/README.md) | Local React + Node dashboard to compose poses, costumes, and any of the 32 characters via Codex CLI |
| [tools/](tools/README.md) | Local gallery preview builder |
| [tutorial/](tutorial/README.md) | Illustrated AI manga production and GitHub guide |
| [external/](external/README.md) | Six pinned upstream tools |
| [scratchpad/](scratchpad/README.md) | Original group artwork and legacy templates |

Start with the [character gallery](website/index.html) (serve the repo root, e.g. `py -m http.server`, and open `/website/`) or the [six-panel production pilot](chapters/pilot-001/README.md). A regular clone contains all series artwork and tutorial images. Initialize a submodule when you need its upstream tooling.

## Interactive Production Tools

- **[Cel Animation Studio (`apps/cell_editor/`)](apps/cell_editor/README.md)** — A limited cel-animation compositor and production pipeline (reverse-engineered from *漫才セル編集室*) for generating anime scenes **without video-generation AI**. Combines empty painted background plates, tight-cropped transparent character cels, voice-driven 24fps X-sheets (`2コマ打ち` / 2-frame hold lip-sync), 3D multiplane explode inspection, live lighting grading, diffusion bloom, Python packing/rendering CLI tools (`apps/cell_editor/tools/`), and an agent skill (`apps/cell_editor/skill/SKILL.md`).
- **[Pose & Costume Dashboard (`apps/pose-costume/`)](apps/pose-costume/README.md)** — A local React + Node dashboard (adapted from Open Pose & Costume) for pairing any of the 32 *Silicon Wars* characters with pose and costume references and generating new character renders through the local Codex CLI, with costume upload/extraction and full provenance logging.
