"""Import verified Mecha, MS Girl turnaround, and MS Girl hero card assets from Downloads."""

from __future__ import annotations

import json
from pathlib import Path
from PIL import Image

REPO = Path(r"B:\silicon_wars_anime_girls")
DL = Path(r"C:\Users\hevan\Downloads")
DL_INDEX = Path(
    r"C:\Users\hevan\.gemini\antigravity-cli\brain\408b1045-e2a7-4dcb-b0ff-24978791fe4e\scratch\dl_sheets\index.json"
)
HANGAR = REPO / "website" / "artwork" / "mecha-hangar"
HANGAR_IMGS = HANGAR / "images"

# (unit_code, slug, cost, unit_class, mecha_idx, msgirl_idx, hero_idx)
UNITS = [
    ("IN-01", "intel", 2500, "Imperial Command MS", 1, 57, 22),
    ("AS-02", "asml", 2500, "EUV Heavy Optics MS", 5, 62, 10),
    ("TS-03", "tsmc", 2500, "Precision Foundry MS", 2, 60, 11),
    ("MS-04", "microsoft", 2500, "Heavy Assault MS", 7, 54, 8),
    ("AP-05", "apple", 3000, "High-Mobility Funnel MS", 6, 55, 25),
    ("GG-06", "google", 2500, "High-Mobility Assault MS", 13, None, 12),
    ("AM-07", "amd", 3000, "High-Mobility Duelist MS", 4, 58, 21),
    ("MT-08", "meta", 2000, "High-Mobility Binder MS", 15, 61, 14),
    ("NV-09", "nvidia", 3000, "Heavy Artillery Ace MS", 3, 59, 20),
    ("AZ-10", "amazon", 2000, "Logistics Assault MS", 24, 56, 23),
    ("BC-11", "broadcom", 2500, "Heavy Siege MS", 19, None, 18),
    ("HW-12", "huawei", 2500, "High-Mobility Assault MS", 16, None, 17),
    ("AR-13", "arm", 2000, "Compact Light MS", 28, 29, 64),
    ("QC-14", "qualcomm", 3000, "Ultra High-Speed MS", 30, 52, 65),
    ("SS-15", "samsung", 3000, "5th-Gen Winged MS", 31, 32, 66),
    ("SK-16", "sk-hynix", 2500, "Formula High-Speed MS", 33, 34, 67),
    ("MC-17", "micron", 2500, "High-Mobility Gunfighter MS", 35, 36, 68),
    ("OA-18", "openai", 2000, "Amphibious Prototype MS", 41, 42, 69),
    ("AN-19", "anthropic", 2000, "Amphibious Safety MS", 43, 44, 70),
    ("XA-20", "xai", 2000, "Heavy Hover MS", 37, 38, 71),
    ("HF-21", "huggingface", 2000, "High-Mobility Support MS", 39, 63, 72),
    ("DS-22", "deepseek", 2000, "Amphibious Recon MS", 47, 48, 73),
    ("MI-23", "mistral-ai", 2000, "Compact Amphibious MS", 40, 49, 74),
    ("MV-24", "marvell", 2500, "Deep-Sea Optical MS", 45, 46, 75),
    ("IB-25", "ibm", 3000, "Heavy Assault Juggernaut MS", 51, 50, 76),
    ("OR-26", "oracle", 2500, "Commander-Type MS", 53, None, 77),
    ("CB-27", "cerebras", 2500, "Wafer-Scale Dragoon MS", None, 78, 79),
    ("BL-28", "bell-labs", 2000, "Long-Range Artillery Guntank", 83, 82, 81),
    ("FC-29", "fairchild", 2000, "Prototype Mobile Worker", 84, 85, 86),
    ("XP-30", "xerox-parc", 2000, "Prototype Leo MS", 87, 88, 89),
    ("DC-31", "dec", 2500, "Heavy-Assault Rick Dias MS", 90, 92, 91),
    ("SN-32", "sun-microsystems", 2500, "High-Mobility Gabthley MS", 93, 95, 94),
]


def save_webp(src: Path, dst: Path, max_w: int) -> list[int]:
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im = im.convert("RGB")
        if im.width > max_w:
            im = im.resize((max_w, round(im.height * max_w / im.width)), Image.Resampling.LANCZOS)
        im.save(dst, "WEBP", quality=88, method=6)
        return [im.width, im.height]


def main() -> None:
    dl_meta = {item["idx"]: item for item in json.loads(DL_INDEX.read_text(encoding="utf-8"))}
    roster = {c["slug"]: c for c in json.loads((REPO / "characters" / "roster.json").read_text(encoding="utf-8"))}

    HANGAR_IMGS.mkdir(parents=True, exist_ok=True)
    manifest_units = []
    counts = {"mecha": 0, "msgirl": 0, "hero": 0, "char_sheets": 0}

    for code, slug, cost, unit_class, mecha_idx, msgirl_idx, hero_idx in UNITS:
        c = roster[slug]
        prefix = f"{code.lower()}-{slug}"
        entry = {
            "code": code,
            "slug": slug,
            "name": c["name"],
            "title": c["title"],
            "faction": c["faction"],
            "accent": c["accent"],
            "cost": cost,
            "unit_class": unit_class,
            "quote": c["quote"],
            "images": {"mecha": None, "msgirl": None, "hero": None},
            "sizes": {},
        }

        if mecha_idx is not None:
            src = DL / dl_meta[mecha_idx]["name"]
            rel = f"images/{prefix}-mecha.webp"
            entry["images"]["mecha"] = rel
            entry["sizes"]["mecha"] = save_webp(src, HANGAR / rel, max_w=1920)
            counts["mecha"] += 1

        if msgirl_idx is not None:
            src = DL / dl_meta[msgirl_idx]["name"]
            rel = f"images/{prefix}-msgirl.webp"
            entry["images"]["msgirl"] = rel
            entry["sizes"]["msgirl"] = save_webp(src, HANGAR / rel, max_w=1920)
            counts["msgirl"] += 1

        if hero_idx is not None:
            src = DL / dl_meta[hero_idx]["name"]
            rel = f"images/{prefix}-hero.webp"
            entry["images"]["hero"] = rel
            entry["sizes"]["hero"] = save_webp(src, HANGAR / rel, max_w=1200)
            counts["hero"] += 1

        # Save canonical per-character MS Girl sheet (turnaround if present, else hero card)
        char_src_idx = msgirl_idx if msgirl_idx is not None else hero_idx
        char_max_w = 1920 if msgirl_idx is not None else 1200
        if char_src_idx is not None:
            char_dst = REPO / "characters" / slug / "ms_girl_sheet.webp"
            save_webp(DL / dl_meta[char_src_idx]["name"], char_dst, max_w=char_max_w)
            counts["char_sheets"] += 1

        manifest_units.append(entry)

    (HANGAR / "units.json").write_text(
        json.dumps({"units": manifest_units, "counts": counts}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print("imported:", counts)


if __name__ == "__main__":
    main()
