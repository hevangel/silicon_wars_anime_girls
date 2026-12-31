"""Write the per-panel prompts into the library entry and build the gallery page."""

from __future__ import annotations

import html
import json
from pathlib import Path

from build import A, N, REPO, ROOT

SHEETS = {1: "Standing Dialogue", 2: "Dialogue Experimental", 3: "Walking"}
HEADING = "## Per-Panel Prompts (distilled)"


def write_prompts(panels: list[dict]) -> None:
    path = REPO / "library" / "g8k9jrh5t580304-composition-grids" / "prompt.en.md"
    text = path.read_text(encoding="utf-8").split(HEADING)[0].rstrip()
    lines = [text, "", HEADING, "",
             "Character-agnostic. Replace A (and B) with any character; attach the matching panel as a layout guide."]
    for p in panels:
        if p["panel"] == 1:
            lines += ["", f"### Sheet 0{p['sheet']}: {SHEETS[p['sheet']]}"]
        scene = p["scene"]
        # Strip the casting so the recorded prompts work for anyone.
        for needle, label in ((N, "character A"), (A, "character B"),
                              ("the green-haired woman from the first reference sheet", "character A"),
                              ("the green-haired woman", "character A"), ("the red-haired woman", "character B")):
            scene = scene.replace(needle, label)
        for needle, label in (("with a long braid and goggles", "of character A"),
                              ("with a spiky high ponytail and headphones", "of character B"),
                              ("the long braid and goggles identify", "distinctive hair identifies"),
                              ("the high ponytail and headphones identify", "distinctive hair identifies"),
                              ("black fingerless gloves and red jacket cuffs", "their own sleeves"),
                              ("black leather sleeve with a green band", "their sleeve"),
                              ("heavy black buckled boots and bare calves", "boots and legs"),
                              ("black-and-red boots and cargo trouser cuffs", "boots and legs"),
                              ("heavy black buckled boots, calves and coat hem", "boots, calves and hem"),
                              ("faint green rim light and a faint red rim light", "faint rim light in each signature colour")):
            scene = scene.replace(needle, label)
        lines += ["", f"**{p['panel']:02d}. {p['title']} ({p['label_ja']})**", "", "```text", scene, "```"]
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_page(panels: list[dict]) -> None:
    sections = []
    for sheet, name in SHEETS.items():
        cards = []
        for p in (p for p in panels if p["sheet"] == sheet):
            if not (ROOT / "images" / f"{p['slug']}.webp").exists():
                continue
            alt = html.escape(f"{p['title']}: {'Nvidia' if p['cast'] == 'nvidia' else 'Nvidia and AMD'}.")
            cards.append(
                f'<figure><a href="images/{p["slug"]}.webp"><img src="images/{p["slug"]}.webp" width="1024" '
                f'height="1024" loading="lazy" alt="{alt}"></a><figcaption>{p["panel"]:02d} · '
                f'{html.escape(p["title"])} <span lang="ja">{p["label_ja"]}</span></figcaption>'
                f'<details class="prompt-box"><summary>Prompt used</summary>'
                f'<p>{html.escape(p["prompt"])}</p>'
                f'<button type="button" class="copy-btn" data-copy="{html.escape(p["prompt"], quote=True)}">Copy prompt</button>'
                f'</details></figure>')
        sections.append(f'<section><h2>{name}</h2><div class="grid">{"".join(cards)}</div></section>')
    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Nvidia and AMD: 27 compositions — Silicon Wars</title>
  <link rel="icon" href="../../comics/chip.svg" type="image/svg+xml">
  <style>
    body {{ margin: 0; padding: 1.5rem; background: #080d16; color: #eef1f6; font: 16px/1.5 system-ui, sans-serif; }}
    main {{ max-width: 72rem; margin: auto; }}
    a {{ color: #9fe870; }}
    .grid {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }}
    figure {{ margin: 0; }}
    img {{ width: 100%; height: auto; display: block; }}
    figcaption {{ font-size: .9rem; padding-top: .35rem; }}
    .prompt-box {{ margin-top: .3rem; font-size: .78rem; color: #b7c2d4; }}
    .prompt-box summary {{ cursor: pointer; color: #9fe870; }}
    .prompt-box p {{ margin: .35rem 0; line-height: 1.45; }}
    .copy-btn {{ font: 600 .72rem/1 system-ui, sans-serif; padding: .28rem .55rem; color: #eef1f6; background: #141e30; border: 1px solid #2b3c58; border-radius: 4px; cursor: pointer; }}
    .copy-btn:hover {{ border-color: #9fe870; }}
    @media (max-width: 40rem) {{ .grid {{ grid-template-columns: 1fr; }} }}
  </style>
</head>
<body>
  <main>
    <p><a href="../">← Artwork</a></p>
    <h1>Nvidia and AMD: 27 compositions.</h1>
    <p>One rivalry, staged 27 ways. Composition grids by
      <a href="https://x.com/G8k9jrh5T580304/status/2135310626843144330">@G8k9jrh5T580304</a>; rendered with Gemini.
      Fictional fan art unaffiliated with the companies depicted.</p>
    {"".join(sections)}
  </main>
  <script>
    document.addEventListener("click", async (e) => {{
      const btn = e.target.closest(".copy-btn");
      if (!btn) return;
      try {{ await navigator.clipboard.writeText(btn.dataset.copy); btn.textContent = "Copied!"; setTimeout(() => btn.textContent = "Copy prompt", 1500); }} catch {{}}
    }});
  </script>
</body>
</html>
"""
    (ROOT / "index.html").write_text(page, encoding="utf-8")


if __name__ == "__main__":
    data = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))["panels"]
    write_prompts(data)
    write_page(data)
    print("ok")
