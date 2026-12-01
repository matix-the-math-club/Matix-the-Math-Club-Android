"""Checks the tall (phone) layout of every scene without rendering video.
usage: MX_TALL=1 python3 audit_tall.py            -> one line per scene type that needs work
Flags a scene when something is drawn off the sides (x < 30 or x > W-30) or when everything
sits high up on the tall screen (its middle above 38% of the height) (it was laid out for a wide screen)."""
import os, sys
os.environ['MX_TALL'] = '1'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pkit
from PIL import Image
import curriculum as Cu

BOX = [None]


def note(x0, y0, x1, y1):
    b = BOX[0]
    BOX[0] = (x0, y0, x1, y1) if b is None else (min(b[0], x0), min(b[1], y0), max(b[2], x1), max(b[3], y1))


F = pkit.Frame
_text, _rect, _disc, _line, _poly = F.text, F.rect, F.disc, F.line, F.poly


def text(self, s, x, y, size, col=pkit.WH, a=1.0, anchor='mm', kind='r'):
    if a > 0.01 and s:
        w = pkit.text_w(s, size, kind)
        x0 = x - w / 2 if anchor[0] == 'm' else (x - w if anchor[0] == 'r' else x)
        note(x0, y - size / 2, x0 + w, y + size / 2)
    return _text(self, s, x, y, size, col, a, anchor, kind)


def rect(self, x, y, w, h, col, a=1.0, r=0, outline=None, ow=3):
    if a > 0.01 and w > 0 and h > 0 and not (w >= pkit.W - 1 and y >= pkit.H - 9): note(x, y, x + w, y + h)
    return _rect(self, x, y, w, h, col, a, r, outline, ow)


def disc(self, x, y, r, col, a=1.0, outline=None, ow=3):
    if a > 0.01 and r > 0: note(x - r, y - r, x + r, y + r)
    return _disc(self, x, y, r, col, a, outline, ow)


def line(self, pts, col, a=1.0, w=5):
    if a > 0.01 and len(pts) > 1: note(min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts))
    return _line(self, pts, col, a, w)


def poly(self, pts, col, a=1.0, outline=None, ow=3):
    if a > 0.01 and pts: note(min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts), max(p[1] for p in pts))
    return _poly(self, pts, col, a, outline, ow)


F.text, F.rect, F.disc, F.line, F.poly = text, rect, disc, line, poly
base = Image.new('RGB', (pkit.W * pkit.S, pkit.H * pkit.S), pkit.BG)
bad = {}
only = sys.argv[1:]
for l in Cu.LESSONS:
    if only and l['id'] not in only: continue
    for d, fn in Cu.build(l):
        BOX[0] = None
        for k in range(8):
            try: fn(F(base), d * (0.1 + 0.11 * k))
            except Exception as e: BOX[0] = ('error', str(e)); break
        b = BOX[0]
        name = getattr(fn, '__qualname__', '?').split('.<locals>')[0]
        why = None
        if b and b[0] == 'error': why = 'error: ' + b[1][:60]
        elif b:
            if b[0] < 30 or b[2] > pkit.W - 30: why = f'off the sides (x {b[0]:.0f}..{b[2]:.0f})'
            elif (b[1] + b[3]) / 2 < pkit.H * 0.38: why = f'top-heavy (y {b[1]:.0f}..{b[3]:.0f})'
        if why: bad.setdefault(name, []).append((l['id'], why))
for name, items in sorted(bad.items(), key=lambda kv: -len(kv[1])):
    print(f'{name:22s} {len(items):3d} scenes  e.g. {items[0][0]}: {items[0][1]}')
print(len(bad), 'scene types need a tall layout')
