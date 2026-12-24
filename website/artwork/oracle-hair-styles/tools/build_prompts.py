"""Build the 24 hair-rendering-technique prompt dataset for Oracle (Silicon Wars) and export JSON + JS data."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parents[2]
IMAGES_DIR = ROOT / "images"
IMAGES_DIR.mkdir(parents=True, exist_ok=True)

CHARACTER_LOCK = (
    "Maintain the exact facial features, mature age, sculpted shoulder-length dark auburn wavy hair, "
    "amber-brown eyes, red rectangular glasses, gold hoop earrings, gold chain necklace, and outfit "
    "of the poised woman in her late 50s from the attached character reference sheet, wearing her "
    "structured scarlet blazer (plain scarlet lapel, no text or pin) over a black sheath dress, "
    "with a warm, confident smile. Close-up head-and-shoulders anime portrait facing slightly three-quarter "
    "toward the viewer against a clean, soft neutral warm-cream studio background so the hair rendering "
    "technique is the focal point. Keep her face, glasses, dark auburn hair color, shoulder-length wavy "
    "silhouette, and scarlet blazer unchanged; vary ONLY the hair rendering technique specified below. "
    "Unify the hair rendering across crown, parting, side waves, and tips. "
    "No text, no labels, no watermarks, no borders, no grid, square 1:1 composition."
)

# (id, sheet, category_en, category_ja, tag_en, label_ja, technique_direction)
RAW_STYLES: list[tuple[int, int, str, str, str, str, str]] = [
    # Sheet 1: Strand Expressions (毛束表現 6選)
    (1, 1, "Strand Expressions", "毛束表現", "Ultra-fine strands", "一本毛描写",
     "Draw her dark auburn waves with ultra-fine, individually separated hair strands and delicate wispy flyaways throughout the crown, side waves, and ends, creating an intricate, airy, translucent strand-by-strand delicacy."),
    (2, 1, "Strand Expressions", "毛束表現", "Layered locks", "レイヤー毛束",
     "Structure her dark auburn waves into distinct overlapping layered locks of varying lengths stacked over one another, giving crisp dimensional depth, rich volume, and sculpted flowing movement."),
    (3, 1, "Strand Expressions", "毛束表現", "Large sections", "大きな面状毛束",
     "Simplify her dark auburn waves into just a few large, broad, clean plane-like hair sections with minimal internal line splits, creating a sleek, bold, neatly unified graphic silhouette."),
    (4, 1, "Strand Expressions", "毛束表現", "Sharp locks", "シャープな毛束",
     "Sculpt her dark auburn waves into sharply tapered, crisp triangular hair locks with pointed tips and decisive energetic curves, giving a sharp, dynamic, high-contrast anime look."),
    (5, 1, "Strand Expressions", "毛束表現", "Rounded locks", "丸みのある毛束",
     "Shape her dark auburn waves into smooth, rounded U-curved hair locks with soft blunt-curved ends, creating a gentle, plush, approachable silhouette."),
    (6, 1, "Strand Expressions", "毛束表現", "Feathered locks", "羽毛状の毛束",
     "Render her dark auburn waves with finely split, feather-like splayed tips and airy wispy lock edges that lift lightly around her shoulders for a breezy, weightless feathered look."),

    # Sheet 2: Coloring & Shading (彩色・陰影 6選)
    (7, 2, "Coloring & Shading", "彩色・陰影", "Flat coloring", "フラット塗り",
     "Color her dark auburn waves using clean, flat single-tone color fills with virtually no shadow gradients or specular modeling—pure flat graphic color blocks with crisp linework."),
    (8, 2, "Coloring & Shading", "彩色・陰影", "Cel shading", "セル塗り",
     "Shade her dark auburn waves in classic sharp anime cel shading with crisp, hard-edged two-tone shadow shapes and clean graphic highlight cutouts—no soft airbrushed blending."),
    (9, 2, "Coloring & Shading", "彩色・陰影", "Gradient shading", "グラデーション塗り",
     "Color her dark auburn waves with smooth, seamless multi-tone color gradients transitioning softly from deep espresso-auburn roots and under-curls to warm russet midtones for natural 3D volume."),
    (10, 2, "Coloring & Shading", "彩色・陰影", "Watercolor rendering", "水彩塗り",
     "Paint her dark auburn waves in delicate translucent watercolor wash rendering, featuring soft pigment blooms, gentle wet-edge bleeds, subtle violet-warm russet color variation, and paper-like luminous softness."),
    (11, 2, "Coloring & Shading", "彩色・陰影", "Painterly rendering", "厚塗り",
     "Paint her dark auburn waves in rich opaque impasto painterly rendering with layered, visible oil/gouache brushstrokes, thick sculpted volume, and lush tonal weight."),
    (12, 2, "Coloring & Shading", "彩色・陰影", "Realistic hair shading", "リアル寄りの陰影",
     "Render her dark auburn waves with semi-realistic detailed hair shading—fine fiber-level micro-strands, realistic ambient occlusion in the curls, and lifelike specular sheen while keeping her anime face."),

    # Sheet 3: Highlights (ハイライト 6選)
    (13, 3, "Highlights", "ハイライト", "No highlights", "ハイライトなし",
     "Render her dark auburn waves with completely NO specular highlights—zero white or bright shine reflections anywhere on the hair—for a calm, understated, softly shaded natural look."),
    (14, 3, "Highlights", "ハイライト", "Halo highlights", "天使の輪",
     "Crown her dark auburn waves with a classic crisp anime 'angel ring' halo highlight—a bright curved arc of glossy light wrapping cleanly around the rounded top of her head."),
    (15, 3, "Highlights", "ハイライト", "Band highlights", "帯状ハイライト",
     "Illuminate her dark auburn waves with a wide, soft horizontal ribbon-like band of bright specular light sweeping across the mid-crown and waves to emphasize smooth volume."),
    (16, 3, "Highlights", "ハイライト", "Streak highlights", "線状ハイライト",
     "Accent her dark auburn waves with crisp, slender linear streak highlights drawn cleanly along the flowing direction of individual hair strands for a sharp, refined, fibrous sparkle."),
    (17, 3, "Highlights", "ハイライト", "Spot highlights", "点状ハイライト",
     "Scatter small, sparkling point-like dot and diamond spot highlights across the crests of her dark auburn waves and curls, giving a twinkling, jewel-like shimmering effect."),
    (18, 3, "Highlights", "ハイライト", "Surface highlights", "面状ハイライト",
     "Place broad, soft plane-shaped surface highlights across the wide facing planes of each dark auburn hair wave, creating a luminous, velvety, softly glowing luster."),

    # Sheet 4: Texture & Finish (質感・仕上げ 6選)
    (19, 4, "Texture & Finish", "質感・仕上げ", "Matte hair finish", "マットな髪",
     "Give her dark auburn waves a completely matte, low-sheen velvety finish with muted reflections and soft dry texture for a calm, sophisticated, understated mood."),
    (20, 4, "Texture & Finish", "質感・仕上げ", "Silky hair texture", "シルクのような髪",
     "Give her dark auburn waves an ultra-smooth, flowing silk-like texture with sleek, unbroken sheen gliding effortlessly along each wave for refined luxury."),
    (21, 4, "Texture & Finish", "質感・仕上げ", "Glossy hair finish", "光沢の強い髪",
     "Give her dark auburn waves an intense, high-gloss mirror-bright finish with bold, crisp, brilliant light reflections that make the curls look radiant and polished."),
    (22, 4, "Texture & Finish", "質感・仕上げ", "Translucent hair tips", "透明感のある髪",
     "Give her dark auburn waves luminous backlit translucency—warm light glowing softly through sheer, slightly pale translucent hair tips and fine outer wisps."),
    (23, 4, "Texture & Finish", "質感・仕上げ", "Fluffy hair texture", "ふんわりした髪",
     "Give her dark auburn waves an airy, fluffy, soft cloud-like volume filled with light air, soft diffused curl edges, and gentle buoyant lightness."),
    (24, 4, "Texture & Finish", "質感・仕上げ", "Moist hair texture", "しっとりした髪",
     "Give her dark auburn waves a hydrated, supple, slightly heavy moist-looking finish—smoothly gathered, cohesive sleek waves with soft satin luster and calm poise."),
]


def main() -> None:
    assert len(RAW_STYLES) == 24, f"Expected 24 hair styles, got {len(RAW_STYLES)}"
    ids = [s[0] for s in RAW_STYLES]
    assert ids == list(range(1, 25)), "Style IDs must be 1..24 without gaps"

    # Export Oracle character sheet as WebP for the page hero
    sheet_src = REPO_ROOT / "characters" / "oracle" / "character_sheet.png"
    sheet_dst = IMAGES_DIR / "ref-oracle-sheet.webp"
    if sheet_src.exists() and not sheet_dst.exists():
        im = Image.open(sheet_src)
        im.thumbnail((1400, 1400), Image.Resampling.LANCZOS)
        im.save(sheet_dst, "WEBP", quality=88)

    records = []
    for sid, sheet, cat_en, cat_ja, tag_en, label_ja, direction in RAW_STYLES:
        slug = f"hair-{sid:02d}"
        full_prompt = (
            f"{CHARACTER_LOCK} "
            f"Hair rendering technique #{sid:02d} — {tag_en} ({label_ja}): {direction}"
        )
        img_rel = None
        for ext in ("webp", "png", "jpg"):
            if (IMAGES_DIR / f"{slug}.{ext}").exists():
                img_rel = f"images/{slug}.{ext}"
                break
        records.append({
            "id": sid,
            "slug": slug,
            "sheet": sheet,
            "category": cat_en,
            "category_ja": cat_ja,
            "tag": tag_en,
            "label_ja": label_ja,
            "scene": direction,
            "prompt": full_prompt,
            "image": img_rel,
        })

    payload = {
        "title": "Oracle: 24 Hair Rendering Techniques (Gemini)",
        "source_post": "https://x.com/yukijiokuribito/status/2135269111563432016",
        "source_author": "@yukijiokuribito",
        "total": len(records),
        "generated_count": sum(1 for r in records if r["image"]),
        "styles": records,
    }

    (ROOT / "prompts.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    (ROOT / "data.js").write_text(
        "window.ORACLE_HAIR_STYLES_DATA = " + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )
    print(f"Built prompts.json and data.js ({payload['generated_count']}/{payload['total']} images ready).")


if __name__ == "__main__":
    main()
