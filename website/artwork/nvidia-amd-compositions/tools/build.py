"""Prepare references and prompts for the 27 Nvidia x AMD composition studies."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[2]
REFS = ROOT / "refs"
SOURCE = REPO / "library" / "g8k9jrh5t580304-composition-grids" / "reference"

N = "the taller, muscular woman with the long emerald-green braid (first reference sheet)"
A = "the shorter red-haired woman with the high ponytail (second reference sheet)"

LOCK = (
    "Three images are attached. Image 1 is the character sheet of an adult woman with a long emerald-green braid, "
    "emerald eyes, black goggles pushed up in her hair, green gem earrings, a black leather motorcycle jacket-dress "
    "with glowing green circuit seams, and heavy black buckled boots. She is 178 cm, broad-shouldered and strong. "
    "Image 2 is the character sheet of an adult woman with a fiery red high ponytail and braid, amber eyes, "
    "black-and-red headphones around her neck, an off-shoulder cropped crimson-and-black jacket over a black crop "
    "top, fingerless gloves, black cargo trousers with red stripes and heavy black-and-red boots. She is 165 cm "
    "and athletic. Image 3 is a grey mannequin composition guide: copy ONLY its camera angle, framing, lens, "
    "figure placement and body poses, and never its mannequin look, grey colour, numbers or text. "
    "Keep each woman's face, hair and outfit exactly as on her own sheet, and do not blend the two designs."
)
STYLE = (
    "Full-colour polished anime illustration with clean lineart and cel-gradient shading, cinematic lighting. "
    "One single full-bleed square 1:1 illustration, not a sheet or collage. No text, numbers, labels, "
    "speech bubbles, logos, emblems, watermarks or borders."
)

HALL = "Setting: a bright modern headquarters corridor with a polished floor."
ROOM = "Setting: a small modern meeting room with a wooden table, two chairs, a door and a window."
CITY = "Setting: an elevated city walkway with railings and tower blocks under a soft late-afternoon sky."

# (sheet, panel, title, japanese, cast, scene)
PANELS = [
    (1, 1, "Face to Face", "正面対面", "both",
     f"{HALL} Full-body side-on two-shot: {N} stands on the left and {A} on the right, facing each other with a wide gap, arms relaxed, a calm standoff. Level camera."),
    (1, 2, "Profile Face-Off", "横顔対面", "both",
     f"{HALL} Full-body strict profile two-shot: {N} on the left and {A} on the right look straight at each other, standing upright, arms at their sides. Level camera."),
    (1, 3, "Over the Shoulder", "肩越し", "both",
     f"{HALL} Over-the-shoulder medium shot: the blurred back of the head and shoulder of {A} fills the left foreground; {N} faces the camera on the right, offering one open palm with a teasing smile."),
    (1, 4, "Height Difference", "身長差", "both",
     f"{HALL} Full-body profile two-shot stressing height: {N} on the left looks down with a smug smile; {A} on the right tilts her chin up to glare back, grinning."),
    (1, 5, "Leaning on the Wall", "壁にもたれる", "both",
     f"{HALL} Full-body shot: {N} leans back against a wall on the left, arms crossed, one boot sole raised against the wall; {A} stands on the right explaining with one open hand."),
    (1, 6, "Back to Back", "背中合わせ", "both",
     f"{HALL} Full-body shot: {N} on the left and {A} on the right stand back to back, both with arms crossed, heads turned slightly, neither giving ground."),
    (1, 7, "Distant Corridor", "通路遠景", "both",
     f"{HALL} Extreme long shot down a symmetrical corridor in one-point perspective with ceiling light strips: the two women are small figures at the far bright end, facing each other mid-conversation, {N} on the left, {A} on the right and gesturing."),
    (1, 8, "High Diagonal", "斜め俯瞰", "both",
     f"{HALL} High diagonal overhead full-body shot with long floor shadows: {A} stands in the lower left seen from behind and above; {N} stands in the upper right facing her, one open hand extended."),
    (1, 9, "At Their Feet", "足元", "both",
     f"{HALL} Floor-level close-up showing only boots and lower legs, no faces: the heavy black buckled boots and bare calves of {N} on the left and the black-and-red boots and cargo trouser cuffs of {A} on the right, toes pointed toward each other, glossy floor reflections."),
    (2, 1, "Fisheye", "魚眼", "both",
     f"{ROOM} Circular fisheye lens view through a round frame with strong barrel distortion: {N} sits on the left leaning in and gesturing with an open palm across the table; {A} sits on the right, chin propped on her fist, unimpressed."),
    (2, 2, "In the Mirror", "鏡越し", "both",
     f"{ROOM} A framed wall mirror shows the conversation: reflected, {N} sits on the left gesturing and {A} sits on the right with chin on fist. A blurred shoulder of the green-haired woman is in the left foreground outside the mirror."),
    (2, 3, "Dutch Angle", "ダッチ", "both",
     f"{ROOM} Strongly tilted Dutch-angle shot: {N} on the left stands leaning over the table with one hand on it, looming; {A} sits on the right with her chin on her fist, refusing to be impressed."),
    (2, 4, "First Person", "POV", "both",
     f"{ROOM} First-person view from the eyes of {A}: her two hands in black fingerless gloves and red jacket cuffs rest open on the table in the foreground; {N} sits across, chin on fist, watching with amusement. Only the gloved hands of the red-haired woman are visible."),
    (2, 5, "Extreme Foreshortening", "極端な遠近短縮", "both",
     f"{ROOM} Extreme foreshortening, low wide lens: {N} reaches her open hand hugely toward the camera in the foreground, inviting; {A} sits small in the background at the right, chin on fist, suspicious."),
    (2, 6, "Silhouette", "シルエット", "both",
     f"{ROOM} Backlit by a large bright window, both women are near-black silhouettes seated at the table in profile: the long braid and goggles identify the green-haired woman on the left, gesturing; the high ponytail and headphones identify the red-haired woman on the right, chin on fist. Only a faint green rim light and a faint red rim light add colour."),
    (2, 7, "Under the Table", "机の隙間", "both",
     f"{ROOM} Low camera looking through the gap beneath a tabletop, framed by table legs and seated knees in the foreground: beyond it {N} on the left gestures with an open palm and {A} on the right rests her chin on her fist."),
    (2, 8, "Shadows Only", "影のみ", "both",
     f"{ROOM} Show only the two cast shadows on a sunlit plain wall, with no bodies in frame: the shadow with a long braid and goggles on the left leans in gesturing; the shadow with a spiky high ponytail and headphones on the right rests chin on fist."),
    (2, 9, "One Off-Screen", "片方画面外", "both",
     f"{ROOM} {N} sits on the right side of the table facing the camera with her face clearly visible, chin on fist, listening with a calm, unconvinced smirk. The other speaker is off-screen: only one gesturing hand in a black fingerless glove and cropped crimson-and-black jacket sleeve belonging to the red-haired woman enters from the left foreground."),
    (3, 1, "Side Walk", "横並び側面", "nvidia",
     f"{CITY} Full-body strict side view of {N} walking mid-stride from left to right past a plain wall, braid swinging."),
    (3, 2, "Front Follow", "正面追従", "nvidia",
     f"{CITY} Full-body front view of {N} walking straight toward the camera down the centre of the walkway, confident smile."),
    (3, 3, "Rear Follow", "背面追従", "nvidia",
     f"{CITY} Full-body rear view of {N} walking away down the centre of the walkway, braid down her back."),
    (3, 4, "Footsteps", "足元", "nvidia",
     f"{CITY} Ground-level close-up from behind showing only the heavy black buckled boots, calves and coat hem of {N} mid-step, heel lifted toward the camera, no face."),
    (3, 5, "Overhead", "俯瞰", "nvidia",
     f"{CITY} Steep top-down shot of {N} walking on the paving, small in frame, glancing up, with a long diagonal shadow."),
    (3, 6, "Low Angle", "ロー", "nvidia",
     f"{CITY} Extreme worm's-eye view from the pavement: {N} strides over the camera, one huge boot sole about to land, looking down imperiously against the sky."),
    (3, 7, "Passing Stride", "前後歩行", "both",
     f"{CITY} Full-body depth shot: {N} walks toward the camera on the left side, nearer and larger; {A} walks away from the camera on the right side, farther and smaller, seen from behind."),
    (3, 8, "Watching Her Go", "肩越し", "both",
     f"{CITY} Over-the-shoulder shot: the blurred shoulder and ponytail of {A} fill the left foreground as she watches {N} walk away into the distance, seen from behind."),
    (3, 9, "Distant Silhouette", "遠景シルエット", "nvidia",
     "Setting: a grassy ridge at sunset with a single large tree framing the right side and a faint city skyline. Extreme long shot: the green-haired woman from the first reference sheet walks in profile as a tiny dark silhouette against the bright sun, her long braid readable."),
]

# Crop boxes (left, top, right, bottom) of each mannequin panel on the 900x1200 grids.
COLS = [(6, 297), (306, 596), (605, 895)]
ROWS = {1: [(78, 377), (439, 765), (826, 1158)],
        2: [(88, 402), (456, 767), (826, 1158)],
        3: [(79, 404), (458, 773), (835, 1157)]}


def make_refs() -> None:
    REFS.mkdir(parents=True, exist_ok=True)
    for name in ("nvidia", "amd"):
        sheet = Image.open(REPO / "characters" / name / "character_sheet.png").convert("RGB")
        # Blank the header wordmark on a working copy only; the original is untouched.
        w, h = sheet.size
        ImageDraw.Draw(sheet).rectangle((int(w * .015), int(h * .02), int(w * .19), int(h * .17)),
                                        fill=sheet.getpixel((int(w * .20), int(h * .05))))
        sheet.save(REFS / f"{name}-sheet.png")
    for s in (1, 2, 3):
        grid = Image.open(SOURCE / f"0{s}.jpg").convert("RGB")
        for i in range(9):
            left, right = COLS[i % 3]
            top, bottom = ROWS[s][i // 3]
            grid.crop((left, top, right, bottom)).resize((900, 900), Image.Resampling.LANCZOS).save(
                REFS / f"guide-{s}-{i + 1:02d}.png")


def items() -> list[dict]:
    out = []
    for n, (sheet, panel, title, ja, cast, scene) in enumerate(PANELS, 1):
        out.append({
            "id": n, "slug": f"s{sheet}-{panel:02d}", "sheet": sheet, "panel": panel,
            "title": title, "label_ja": ja, "cast": cast, "scene": scene,
            "references": ["refs/nvidia-sheet.png", "refs/amd-sheet.png", f"refs/guide-{sheet}-{panel:02d}.png"],
            "prompt": f"Generate an image. {LOCK} {scene} {STYLE}",
        })
    return out


if __name__ == "__main__":
    make_refs()
    (ROOT / "prompts.json").write_text(
        json.dumps({"panels": items()}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(len(PANELS), "prompts written")
