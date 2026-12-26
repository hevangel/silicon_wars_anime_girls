"""Pilot faces for the radio: the 12 expressions of each character sheet on one 3 x 4 sprite sheet."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'website/games/overclock-versus/assets'
SIZE = 216

for pilot in ('intel', 'amd', 'nvidia', 'tsmc'):
    sheet = Image.open(ROOT / f'characters/{pilot}/expressions.png').convert('RGB')
    k = sheet.width / 1920
    out = Image.new('RGB', (SIZE * 3, SIZE * 4))
    for row, y in enumerate((74, 381, 687, 989)):
        for col, x in enumerate((795, 1231, 1667)):
            box = [v * k for v in (x - 119, y, x + 119, y + 238)]
            out.paste(sheet.crop([round(v) for v in box]).resize((SIZE, SIZE), Image.LANCZOS), (col * SIZE, row * SIZE))
    out.save(OUT / f'{pilot}.webp', quality=86, method=6)
    print(pilot, (OUT / f'{pilot}.webp').stat().st_size)
