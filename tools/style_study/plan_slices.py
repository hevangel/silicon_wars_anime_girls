"""Split the pending plates into per-child slices for parallel rendering."""
import json
import math
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
data = json.loads((ROOT / 'art/style-study/plates.json').read_text(encoding='utf-8'))
pending = [p['id'] for p in data['plates'] if p['status'] != 'rendered']

# friends-first grouping: keep a style's variants together so a child can judge
# consistency, then chunk into slices of `size`.
by_style = {}
for p in data['plates']:
    if p['status'] != 'rendered':
        by_style.setdefault(p['style'], []).append(p['id'])

order = []
for style_ids in by_style.values():
    order.extend(style_ids)

WAVE_SIZE, SLICES = 6, 9
waves = []
for i in range(0, len(order), WAVE_SIZE * SLICES):
    chunk = order[i:i + WAVE_SIZE * SLICES]
    per = math.ceil(len(chunk) / WAVE_SIZE)
    waves.append([chunk[j:j + per] for j in range(0, len(chunk), per)])

plan = {'pending': len(order), 'waves': waves}
out = ROOT / 'tmp' / 'render-plan.json'
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(plan, indent=1), encoding='utf-8')

print(f"{len(order)} pending -> {len(waves)} waves")
for w, slices in enumerate(waves, 1):
    print(f"  wave {w}: {len(slices)} children x ~{len(slices[0])} plates")
    for s in slices:
        print('    ', ' '.join(s))
