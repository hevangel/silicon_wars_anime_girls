"""Build the Huawei 20 Subtle Allures gallery page."""

from __future__ import annotations

import html
import json
from pathlib import Path

from generate import LOCK, STYLE

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    manifest = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    themes = manifest["themes"]
    ref_prompt = manifest["offduty_ref_prompt"]
    cards = []
    present = 0
    for t in themes:
        if (ROOT / "images" / f"{t['slug']}.webp").exists():
            present += 1
        alt = html.escape(f"Huawei off-duty 4-panel theme {t['id']:02d}: {t['title']} ({t['label_ja']}).")
        full_prompt = f"Generate an image. {LOCK} Layout: {t['layout']}. {t['scene']} {STYLE}"
        cards.append(
            f'<figure><a href="images/{t["slug"]}.webp"><img src="images/{t["slug"]}.webp" '
            f'loading="lazy" alt="{alt}"></a><figcaption>{t["id"]:02d} · '
            f'{html.escape(t["title"])} <span lang="ja">{t["label_ja"]}</span></figcaption>'
            f'<details class="prompt-box"><summary>Prompt used</summary>'
            f'<p>{html.escape(full_prompt)}</p>'
            f'<button type="button" class="copy-btn" data-copy="{html.escape(full_prompt, quote=True)}">Copy prompt</button>'
            f'</details></figure>'
        )
    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Huawei: 20 Subtle Allures — Silicon Wars</title>
  <link rel="icon" href="../../comics/chip.svg" type="image/svg+xml">
  <style>
    body {{ margin: 0; padding: 1.5rem; background: #0f0a0c; color: #f6efe9; font: 16px/1.5 system-ui, sans-serif; }}
    main {{ max-width: 78rem; margin: auto; }}
    a {{ color: #f07b6b; }}
    .ref {{ max-width: 48rem; margin: 1.5rem 0 2.5rem; }}
    .ref img {{ width: 100%; height: auto; display: block; border-radius: 6px; }}
    .grid {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.1rem; }}
    figure {{ margin: 0; }}
    img {{ width: 100%; height: auto; display: block; border-radius: 4px; }}
    figcaption {{ font-size: .9rem; padding-top: .35rem; color: #e2d3ca; }}
    .prompt-box {{ margin-top: .3rem; font-size: .78rem; color: #c9b5aa; }}
    .prompt-box summary {{ cursor: pointer; color: #f07b6b; }}
    .prompt-box p {{ margin: .35rem 0; line-height: 1.45; }}
    .copy-btn {{ font: 600 .72rem/1 system-ui, sans-serif; padding: .28rem .55rem; color: #f6efe9; background: #26191d; border: 1px solid #4d3239; border-radius: 4px; cursor: pointer; }}
    .copy-btn:hover {{ border-color: #f07b6b; }}
    @media (max-width: 60rem) {{ .grid {{ grid-template-columns: repeat(2, 1fr); }} }}
    @media (max-width: 34rem) {{ .grid {{ grid-template-columns: 1fr; }} }}
  </style>
</head>
<body>
  <main>
    <p><a href="../">← Artwork</a></p>
    <h1>Huawei: 20 Subtle Allures.</h1>
    <p>Twenty 4-panel off-duty themes adapted from
      <a href="https://x.com/comback_nao6/status/2135300561235050717">@comback_nao6</a>; rendered with Gemini using a
      pre-generated off-duty wardrobe reference. Fictional fan art unaffiliated with the companies depicted.</p>
    <section class="ref">
      <h2>Off-Duty Outfit Reference</h2>
      <figure><a href="images/ref-huawei-offduty.webp"><img src="images/ref-huawei-offduty.webp" alt="Huawei off-duty outfit reference: ivory ribbed knit turtleneck, tailored black midi skirt with gold-buckled belt, sheer black tights, ankle boots, and draped scarlet cashmere cardigan."></a>
      <figcaption>Pre-generated off-duty anchor from a logo-free crop of <code>characters/huawei/expressions.png</code>.</figcaption>
      <details class="prompt-box"><summary>Prompt used</summary>
        <p>{html.escape(ref_prompt)}</p>
        <button type="button" class="copy-btn" data-copy="{html.escape(ref_prompt, quote=True)}">Copy prompt</button>
      </details></figure>
    </section>
    <section>
      <h2>20 Four-Panel Themes</h2>
      <div class="grid">{"".join(cards)}</div>
    </section>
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
    print(f"published {present}/{len(themes)}")


if __name__ == "__main__":
    main()
