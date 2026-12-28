"""Build the Microsoft 120 Design Verbalization gallery page with per-category 10-term tables."""

from __future__ import annotations

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[2]
GLOSSARY = REPO / "library" / "kawai-design-120-terms" / "glossary.en.md"


def parse_glossary() -> dict[int, dict]:
    text = GLOSSARY.read_text(encoding="utf-8")
    cats: dict[int, dict] = {}
    cur: dict | None = None
    for line in text.splitlines():
        m_head = re.match(r"^## (\d+)\.\s+(.+?)\s+\(`(.+?)`\)\s*$", line)
        if m_head:
            cid = int(m_head.group(1))
            cur = {
                "id": cid,
                "name": m_head.group(2),
                "ja": m_head.group(3),
                "palette": [],
                "font": "",
                "rule": "",
                "terms": [],
            }
            cats[cid] = cur
            continue
        if cur is None:
            continue
        if line.startswith("- **Palette:**"):
            cur["palette"] = re.findall(r"#[0-9A-Fa-f]{6}", line)
        elif line.startswith("- **Font:**"):
            cur["font"] = line.split("**Font:**", 1)[1].strip()
        elif line.startswith("- **Core Rule:**"):
            cur["rule"] = line.split("**Core Rule:**", 1)[1].strip()
        else:
            m_row = re.match(r"^\|\s*(\d{3})\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|$", line)
            if m_row:
                cur["terms"].append({
                    "num": m_row.group(1),
                    "vague": m_row.group(2),
                    "lever": m_row.group(3),
                    "instruction": m_row.group(4),
                })
    return cats


def format_md_inline(text: str) -> str:
    esc = html.escape(text)
    esc = re.sub(r"`([^`]+)`", r"<code>\1</code>", esc)
    esc = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", esc)
    esc = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", esc)
    return esc


def main() -> None:
    manifest = json.loads((ROOT / "prompts.json").read_text(encoding="utf-8"))
    cats = parse_glossary()

    by_cat: dict[int, list[dict]] = {}
    present = 0
    for p in manifest["plates"]:
        by_cat.setdefault(p["category"], []).append(p)
        if (ROOT / "images" / f"{p['slug']}.webp").exists():
            present += 1

    nav_links = []
    sections = []
    for cid in range(1, 13):
        c = cats[cid]
        plates = by_cat.get(cid, [])
        nav_links.append(f'<a href="#cat-{cid:02d}">{cid:02d}. {html.escape(c["name"])}</a>')

        # Map term num -> variant badge ("Concrete A" / "Concrete B")
        term_owner: dict[str, tuple[str, str]] = {}
        for p in plates:
            if p["variant"] == "concrete-a":
                for num in p.get("terms", []):
                    term_owner[num] = ("Concrete A", "badge-a")
            elif p["variant"] == "concrete-b":
                for num in p.get("terms", []):
                    term_owner[num] = ("Concrete B", "badge-b")

        swatches = "".join(
            f'<span class="swatch"><i style="background:{hex_c}"></i>{hex_c}</span>'
            for hex_c in c["palette"]
        )

        cards = []
        for p in plates:
            img_path = ROOT / "images" / f"{p['slug']}.webp"
            v_cls = p["variant"]
            badge_txt = "Vague" if v_cls == "vague" else ("Concrete A" if v_cls == "concrete-a" else "Concrete B")
            badge_cls = "badge-v" if v_cls == "vague" else ("badge-a" if v_cls == "concrete-a" else "badge-b")
            pills = "".join(f'<span class="pill">#{num}</span>' for num in p.get("terms", []))
            if not pills:
                pills = '<span class="pill pill-vague">No concrete terms</span>'
            if img_path.exists():
                alt = html.escape(f"{c['name']} — {p['label']}")
                media = (
                    f'<a href="images/{p["slug"]}.webp">'
                    f'<img src="images/{p["slug"]}.webp" loading="lazy" alt="{alt}"></a>'
                )
            else:
                media = '<div class="pending">Pending render</div>'
            prompt_note = p.get("vague_text") or p["scene"]
            title_txt = re.sub(r"^Concrete [AB]\s*[—-]\s*", "", p["label"])
            cards.append(
                f'<article class="plate plate--{v_cls}">'
                f'<div class="plate-head"><span class="badge {badge_cls}">{badge_txt}</span>'
                f'<h3>{html.escape(title_txt)}</h3></div>'
                f'<div class="plate-media">{media}</div>'
                f'<div class="pill-row">{pills}</div>'
                f'<details class="prompt-box"><summary>Prompt used</summary>'
                f'<p>{html.escape(prompt_note)}</p></details>'
                f'</article>'
            )

        rows = []
        for t in c["terms"]:
            owner_txt, owner_cls = term_owner.get(t["num"], ("—", "badge-v"))
            rows.append(
                f'<tr>'
                f'<td class="col-num"><code>{t["num"]}</code></td>'
                f'<td>{format_md_inline(t["vague"])}</td>'
                f'<td>{format_md_inline(t["lever"])}</td>'
                f'<td>{format_md_inline(t["instruction"])}</td>'
                f'<td class="col-used"><span class="badge {owner_cls}">{owner_txt}</span></td>'
                f'</tr>'
            )

        sections.append(
            f'<section class="category" id="cat-{cid:02d}">'
            f'<header class="cat-head">'
            f'<div><p class="kicker">Category {cid:02d} / 12</p>'
            f'<h2>{html.escape(c["name"])} <span lang="ja">{html.escape(c["ja"])}</span></h2></div>'
            f'<div class="cat-meta">'
            f'<div class="swatches">{swatches}</div>'
            f'<p class="rule"><strong>Core rule:</strong> {format_md_inline(c["rule"])} · '
            f'<strong>Font:</strong> {html.escape(c["font"])}</p>'
            f'</div></header>'
            f'<div class="plates">{"".join(cards)}</div>'
            f'<div class="table-wrap"><table class="terms-table">'
            f'<thead><tr><th>#</th><th>Vague Request</th><th>Focus Lever</th>'
            f'<th>Concrete AI Instruction</th><th>Shown In</th></tr></thead>'
            f'<tbody>{"".join(rows)}</tbody></table></div>'
            f'</section>'
        )

    page = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Microsoft: 120 Design Verbalization Terms — Silicon Wars</title>
  <link rel="icon" href="../../comics/chip.svg" type="image/svg+xml">
  <style>
    :root {{
      --bg: #0c1018;
      --card: #141a26;
      --line: #273144;
      --ink: #eef2f7;
      --muted: #a6b2c6;
      --accent: #66b8ff;
    }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; padding: 1.5rem; background: var(--bg); color: var(--ink); font: 15px/1.55 system-ui, -apple-system, sans-serif; }}
    main {{ max-width: 82rem; margin: auto; }}
    a {{ color: var(--accent); }}
    h1 {{ font-size: clamp(2rem, 4vw, 3.2rem); line-height: 1.1; margin: .4rem 0 .8rem; }}
    .lead {{ max-width: 56rem; color: var(--muted); }}
    .jump {{ display: flex; flex-wrap: wrap; gap: .45rem .8rem; margin: 1.5rem 0 2.5rem; padding: 1rem; background: var(--card); border: 1px solid var(--line); border-radius: 8px; font-size: .88rem; }}
    .jump a {{ text-decoration: none; }}
    .jump a:hover {{ text-decoration: underline; }}
    .category {{ margin-top: 3.5rem; padding-top: 2rem; border-top: 1px solid var(--line); scroll-margin-top: 1.5rem; }}
    .cat-head {{ display: flex; flex-wrap: wrap; justify-content: space-between; align-items: end; gap: 1rem 2rem; margin-bottom: 1.25rem; }}
    .kicker {{ margin: 0; font-size: .72rem; letter-spacing: .14em; text-transform: uppercase; color: var(--accent); font-weight: 700; }}
    .cat-head h2 {{ margin: .2rem 0 0; font-size: clamp(1.4rem, 2.5vw, 2rem); }}
    .cat-head h2 span {{ font-size: .72em; color: var(--muted); font-weight: 400; margin-left: .4rem; }}
    .swatches {{ display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: .4rem; }}
    .swatch {{ display: inline-flex; align-items: center; gap: .35rem; font-family: ui-monospace, monospace; font-size: .78rem; padding: .15rem .45rem; background: var(--card); border: 1px solid var(--line); border-radius: 999px; }}
    .swatch i {{ width: 12px; height: 12px; border-radius: 50%; border: 1px solid rgba(255,255,255,.35); display: inline-block; }}
    .rule {{ margin: 0; font-size: .88rem; color: var(--muted); }}
    .plates {{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 1.2rem; }}
    .plate {{ background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: .85rem; display: grid; grid-row: span 4; grid-template-rows: subgrid; row-gap: .6rem; align-items: start; }}
    .plate-head {{ display: flex; flex-direction: column; align-items: flex-start; gap: .35rem; }}
    .plate-head h3 {{ margin: 0; font-size: .95rem; font-weight: 600; line-height: 1.3; }}
    .plate-media img {{ width: 100%; height: auto; display: block; border-radius: 6px; }}
    .pending {{ aspect-ratio: 3 / 4; display: grid; place-items: center; border: 1px dashed var(--line); border-radius: 6px; color: var(--muted); font-size: .85rem; }}
    .badge {{ display: inline-block; font-size: .72rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; padding: .16rem .5rem; border-radius: 999px; white-space: nowrap; }}
    .badge-v {{ background: #3b2a34; color: #f6b3c6; border: 1px solid #6b4358; }}
    .badge-a {{ background: #163752; color: #7cd4ff; border: 1px solid #2b6696; }}
    .badge-b {{ background: #1b3b2d; color: #7ef0b5; border: 1px solid #2f7354; }}
    .pill-row {{ display: flex; flex-wrap: wrap; gap: .3rem; }}
    .pill {{ font-family: ui-monospace, monospace; font-size: .75rem; padding: .1rem .4rem; border-radius: 4px; background: #1e2738; color: #d6e2f5; border: 1px solid #303d55; }}
    .pill-vague {{ color: #d9a5b6; background: #291e26; border-color: #4d3341; }}
    .prompt-box {{ font-size: .82rem; color: var(--muted); }}
    .prompt-box summary {{ cursor: pointer; color: var(--accent); }}
    .prompt-box p {{ margin: .45rem 0 0; }}
    .table-wrap {{ margin-top: 1.2rem; overflow-x: auto; border: 1px solid var(--line); border-radius: 8px; background: var(--card); }}
    .terms-table {{ width: 100%; border-collapse: collapse; font-size: .86rem; }}
    .terms-table th, .terms-table td {{ padding: .55rem .7rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; }}
    .terms-table th {{ background: #1a2232; font-size: .76rem; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }}
    .terms-table tr:last-child td {{ border-bottom: 0; }}
    .col-num {{ width: 3.2rem; }}
    .col-used {{ width: 6.8rem; text-align: right; }}
    code {{ font-family: ui-monospace, monospace; font-size: .85em; }}
    footer {{ margin-top: 3rem; padding-top: 1.25rem; border-top: 1px solid var(--line); color: var(--muted); font-size: .85rem; }}
    @media (max-width: 56rem) {{ .plates {{ grid-template-columns: 1fr; row-gap: 1.2rem; }} .plate {{ display: flex; flex-direction: column; grid-row: auto; }} }}
  </style>
</head>
<body>
  <main>
    <p><a href="../">← Artwork</a></p>
    <h1>Microsoft: 120 Design Verbalization Terms.</h1>
    <p class="lead">How concrete design instructions transform an AI prompt — demonstrated across all 12 categories
      (36 plates: <strong>Vague</strong> vs. <strong>Concrete A</strong> vs. <strong>Concrete B</strong>, covering
      every term <code>001</code>–<code>120</code>) using Microsoft's canonical character design. Adapted from
      <a href="https://x.com/kawai_design/status/2135352156127707452">@kawai_design</a>; rendered with Gemini.</p>
    <nav class="jump" aria-label="Categories">{"".join(nav_links)}</nav>
    {"".join(sections)}
    <footer>Fictional fan art unaffiliated with the companies depicted. Full glossary archived at
      <code>library/kawai-design-120-terms/glossary.en.md</code>.</footer>
  </main>
</body>
</html>
"""
    (ROOT / "index.html").write_text(page, encoding="utf-8")
    print(f"published {present}/{len(manifest['plates'])}")


if __name__ == "__main__":
    main()
