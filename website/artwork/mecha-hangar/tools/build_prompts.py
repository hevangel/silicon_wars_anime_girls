"""Generate canonical MS Girl & Mecha generation prompts (from bible/art_style.yaml + unit specs) for mecha-hangar."""

from __future__ import annotations

import json
from pathlib import Path

REPO = Path(r"B:\silicon_wars_anime_girls")
HANGAR = REPO / "website" / "artwork" / "mecha-hangar"

MECHA_BASE = (
    "Katoki Hajime / real-robot mechanical production turnaround sheet on a clean white millimeter technical grid "
    "(16:9 widescreen): Front view, Side view (right profile), and Rear view standing upright in neutral A-pose, "
    "with a right-hand sidebar showing Head Unit Detail (front and 3/4 view), Weapons & Equipment callouts, and "
    "labeled Color Specifications swatches. Crisp Japanese mecha anime line art, clean cel shading, subtle metallic "
    "highlights, Patlabor-style single continuous optical visor (no Gundam twin eyes, yellow V-fin, mouth vents, "
    "or Zaku snout). Top header block with unit code, title, cost, and scale markings."
)

MSGIRL_BASE = (
    "Classic MS Girl (Mecha Musume / Mika Akitaka & Armor Girls Project) 3-view production turnaround sheet on a "
    "clean white millimeter technical grid (16:9 widescreen): Front, Side (right profile), and Rear views, plus "
    "Weapons & Equipment callouts and Color Specifications swatches on the right. Pair the character's exact canonical "
    "face, hairstyle, eye color, glasses, earrings, and accessories from characters/<slug>/character_sheet.png with "
    "strapped-on mecha armor adapted from her Silicon Wars Mobile Suit sheet. Clearly show natural slim human upper "
    "arms, human elbows, slender waist, and thighs over a fitted pilot bodysuit and thigh-high stockings (not a human "
    "head on a full robot body), segmented waist/front skirt armor plates covering hips/pelvis (no exposed high-cut "
    "swimsuit), strapped-on forearm gauntlets, knee-down thruster greaves, Patlabor-style optical visor headgear, "
    "and both ranged and melee weapons from her mecha sheet."
)

HERO_BASE = (
    "Classic MS Girl (Mecha Musume / Armor Girls Project) vertical 3:4 mechanical production hero specification card "
    "on a clean white blueprint grid with height scale ruler on the left, bold top header block (`<CODE> <TITLE> — "
    "MS GIRL`), weapon callout lines, and bottom Color Specifications bar. Confident dynamic standing combat pose "
    "displaying her canonical Silicon Wars face, hair, and accessories paired with strapped-on shoulder armor, "
    "segmented skirt armor, forearm gauntlets, knee-down thruster greaves, and both ranged and melee weapons active."
)


def main() -> None:
    roster = {c["slug"]: c for c in json.loads((REPO / "characters" / "roster.json").read_text(encoding="utf-8"))}
    data = json.loads((HANGAR / "units.json").read_text(encoding="utf-8"))

    prompts_doc = {
        "note": (
            "Distilled canonical prompts matching bible/art_style.yaml (ms_girl variant) and each unit's "
            "production sheet in mecha-hangar/images/. Attach characters/<slug>/character_sheet.png (logo-free "
            "working copy) plus the unit's mecha sheet when generating MS Girl sheets or hero cards."
        ),
        "templates": {
            "mecha": MECHA_BASE,
            "msgirl": MSGIRL_BASE,
            "hero": HERO_BASE,
        },
        "units": [],
    }

    for u in data["units"]:
        c = roster[u["slug"]]
        code = u["code"]
        name = u["name"]
        title = u["title"]
        cost = u["cost"]
        uclass = u["unit_class"]
        palette = c["accent"]
        appearance = c["appearance"]
        clothing = c["clothing"]

        p_mecha = (
            f"{MECHA_BASE} Unit header: `{code} — {title.upper()} (COST: {cost})`, class: {uclass}. "
            f"Design a custom real-robot Mobile Suit translating the silhouette, armor motifs, and signature "
            f"colors ({palette}) of {name} ({clothing}), equipped with signature ranged and melee weapons."
        )
        p_msgirl = (
            f"{MSGIRL_BASE} Unit header: `{name.upper()} — {title.upper()} ({code} | MS GIRL)`. "
            f"Pilot identity (from attached character sheet): {appearance}. "
            f"Palette & armor motifs ({palette}, {uclass}): adapt her signature outfit motifs ({clothing}) "
            f"into strapped-on shoulder pauldrons, segmented skirt armor, forearm gauntlets, backpack thrusters, "
            f"and knee-down greaves matching {code}'s mecha sheet."
        )
        p_hero = (
            f"{HERO_BASE} Header: `{code} {title.upper()} — MS GIRL`. "
            f"Pilot: {appearance}. Armor & palette ({palette}, {uclass}): strapped-on {code} mecha armor, "
            f"segmented skirt plates, forearm gauntlets, thruster greaves, and signature ranged + melee weapons "
            f"drawn in an iconic hero combat stance."
        )

        u["prompts"] = {"mecha": p_mecha, "msgirl": p_msgirl, "hero": p_hero}
        prompts_doc["units"].append({
            "code": code,
            "slug": u["slug"],
            "name": name,
            "title": title,
            "prompts": u["prompts"],
        })

    (HANGAR / "units.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    (HANGAR / "prompts.json").write_text(
        json.dumps(prompts_doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"wrote prompts for {len(data['units'])} units")


if __name__ == "__main__":
    main()
