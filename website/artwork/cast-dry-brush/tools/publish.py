"""Build the Silicon Wars 32-character Ligne Claire × Dry Brush gallery page."""

from __future__ import annotations

import html
import json
from pathlib import Path

from generate import STYLE_DIRECTIVE

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    manifest = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    chars = manifest["characters"]

    tiers: list[str] = []
    by_tier: dict[str, list[dict]] = {}
    present = 0
    for c in chars:
        t = c["tier"]
        if t not in by_tier:
            tiers.append(t)
            by_tier[t] = []
        by_tier[t].append(c)
        if (ROOT / "images" / f"{c['id']:02d}-{c['slug']}.webp").exists():
            present += 1

    sections = []
    for t in tiers:
        cards = []
        for c in by_tier[t]:
            fname = f"{c['id']:02d}-{c['slug']}.webp"
            img_path = ROOT / "images" / fname
            swatches = "".join(
                f'<i style="background:{hex_c}" title="{hex_c}"></i>' for hex_c in c["palette"]
            )
            if img_path.exists():
                alt = html.escape(
                    f"{c['name']} ({c['role']}) in Post-Superflat Ligne Claire & Dry Brush fashion style."
                )
                media = f'<a href="images/{fname}"><img src="images/{fname}" loading="lazy" alt="{alt}"></a>'
            else:
                media = '<div class="pending">Pending render</div>'
            full_prompt = (
                f"Generate an image. {STYLE_DIRECTIVE} "
                f"Character to depict (from Image 1): {c['subject']}. "
                f"Core 5-color signature palette: {', '.join(c['palette'])}. "
                f"Pose & composition: {c['pose']}"
            )
            cards.append(
                f'<figure class="card">'
                f'{media}'
                f'<figcaption>'
                f'<div class="meta"><strong>{c["id"]:02d} · {html.escape(c["name"])}</strong>'
                f'<span>{html.escape(c["role"])}</span></div>'
                f'<div class="swatches">{swatches}</div>'
                f'</figcaption>'
                f'<details class="prompt-box"><summary>Prompt used</summary>'
                f'<p>{html.escape(full_prompt)}</p>'
                f'<button type="button" class="copy-btn" data-copy="{html.escape(full_prompt, quote=True)}">Copy prompt</button>'
                f'</details></figure>'
            )
        sections.append(
            f'<section class="tier"><h2>{html.escape(t)}</h2>'
            f'<div class="grid">{"".join(cards)}</div></section>'
        )

    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Full Cast: Ligne Claire &amp; Dry Brush (32 Characters) — Silicon Wars</title>
  <link rel="icon" href="../../comics/chip.svg" type="image/svg+xml">
  <style>
    :root {{ --bg: #0f1116; --card: #171b24; --line: #272d3c; --ink: #f3f1ec; --muted: #a6abb8; --accent: #7cc4ff; }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; padding: 1.5rem; background: var(--bg); color: var(--ink); font: 15px/1.5 system-ui, -apple-system, sans-serif; }}
    main {{ max-width: 86rem; margin: auto; }}
    a {{ color: var(--accent); }}
    h1 {{ font-size: clamp(2rem, 4vw, 3.3rem); line-height: 1.1; margin: .4rem 0 .7rem; }}
    .lead {{ max-width: 54rem; color: var(--muted); }}
    .tier {{ margin-top: 3rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }}
    .tier h2 {{ margin: 0 0 1.25rem; font-size: 1.3rem; letter-spacing: .01em; color: #e2e6f0; }}
    .grid {{ display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.15rem; }}
    .card {{ margin: 0; background: var(--card); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; }}
    .card img {{ width: 100%; height: auto; display: block; }}
    .pending {{ aspect-ratio: 9 / 16; display: grid; place-items: center; color: var(--muted); font-size: .85rem; }}
    figcaption {{ padding: .65rem .75rem; display: flex; justify-content: space-between; align-items: center; gap: .5rem; }}
    .meta {{ display: flex; flex-direction: column; min-width: 0; }}
    .meta strong {{ font-size: .92rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
    .meta span {{ font-size: .78rem; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }}
    .swatches {{ display: flex; gap: 3px; flex-shrink: 0; }}
    .swatches i {{ width: 9px; height: 9px; border-radius: 50%; border: 1px solid rgba(255,255,255,.28); display: block; }}
    .prompt-box {{ padding: 0 .75rem .65rem; font-size: .78rem; color: var(--muted); }}
    .prompt-box summary {{ cursor: pointer; color: var(--accent); user-select: none; }}
    .prompt-box p {{ margin: .45rem 0; line-height: 1.45; white-space: pre-wrap; }}
    .copy-btn {{ font: 600 .72rem/1 system-ui, sans-serif; padding: .3rem .55rem; color: var(--ink); background: #232938; border: 1px solid var(--line); border-radius: 4px; cursor: pointer; }}
    .copy-btn:hover {{ border-color: var(--accent); }}
    .master-prompt {{ margin: 1.25rem 0 0; padding: .85rem 1rem; background: var(--card); border: 1px solid var(--line); border-radius: 8px; font-size: .84rem; color: var(--muted); }}
    .master-prompt summary {{ cursor: pointer; color: var(--accent); font-weight: 600; }}
    .master-prompt p {{ margin: .5rem 0 .6rem; line-height: 1.5; }}
    footer {{ margin-top: 3rem; padding-top: 1.2rem; border-top: 1px solid var(--line); color: var(--muted); font-size: .85rem; }}
    @media (max-width: 64rem) {{ .grid {{ grid-template-columns: repeat(3, minmax(0, 1fr)); }} }}
    @media (max-width: 44rem) {{ .grid {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }} }}
    @media (max-width: 26rem) {{ .grid {{ grid-template-columns: 1fr; }} }}
  </style>
</head>
<body>
  <main>
    <p><a href="../">← Artwork</a></p>
    <h1>Full Cast: Ligne Claire &amp; Dry Brush.</h1>
    <p class="lead">All 32 Silicon Wars Season 1 characters reimagined in Post-Superflat Art × European Ligne Claire ×
      Conformal Color Fields × Expressionist Gouache Dry-Brush fashion illustration — adapted from
      <a href="https://x.com/VoxcatAI/status/2135503343015629214">@VoxcatAI</a> and rendered with Gemini.
      Crisp fine linework locks each character's likeness while hair, hems, and coats dissolve into their signature color fields.</p>
    <details class="master-prompt"><summary>Shared Ligne Claire &amp; Dry Brush Style Directive (used on all 32 portraits)</summary>
      <p>{html.escape(STYLE_DIRECTIVE)}</p>
      <button type="button" class="copy-btn" data-copy="{html.escape(STYLE_DIRECTIVE, quote=True)}">Copy style directive</button>
    </details>
    {"".join(sections)}
    <footer>Fictional fan art unaffiliated with the companies depicted.</footer>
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
    print(f"published {present}/{len(chars)}")


if __name__ == "__main__":
    main()
