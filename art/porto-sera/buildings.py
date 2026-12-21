"""STRADA / Five Porto Sera street buildings, two levels of detail each.

    python buildings.py -- DEST [--far] [--only NAME]

Saves NAME.blend (near) or NAME-Far.blend (distance) in DEST for each of
PalazzoMoretti, CasaLiberty, CaseMarinare, CondominioAurora and
PalazzinaBelvedere. Footprints are centred on the origin with the main
front facing Blender -Y. Storey heights, openings, balconies and rails use
common Italian dimensions: 3.0-3.4 m floors, 1.05 m guard rails, 0.9 m sills.
"""
import os, sys
from math import pi, cos, sin
from pathlib import Path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import Kit, SERIF, SANS

args = sys.argv[sys.argv.index('--') + 1:]
dest = Path(args[0]).resolve()
dest.mkdir(parents=True, exist_ok=True)
FAR = '--far' in args
ONLY = args[args.index('--only') + 1] if '--only' in args else None

LEVEL = ['Ground', 'Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5', 'Level 6', 'Level 7', 'Level 8']
SIDE = ['South', 'East', 'North', 'West']


def common(k):
    """Materials shared by every building."""
    return dict(
        iron=k.mat('Forged iron', '242B2A', 0.55, 0.35),
        glass=k.glass('Glazing', '2E3B42'),
        dark=k.glass('Glazing dark', '1F282C'),
        travertine=k.mat('Travertine', 'E9D7B6', grain=4),
        lime=k.mat('Limestone trim', 'F3E6CC', grain=5),
        slate=k.mat('Pietra serena', '8C8173', grain=10),
        leaves=k.mat('Foliage', '3D5A2E'),
        red=k.mat('Geranium', 'C9283A'),
        pink=k.mat('Bougainvillea', 'C2367A'),
        clay=k.mat('Terracotta pot', 'A65534'),
        tile=k.mat('Coppi', 'A95534', grain=8),
        ridge=k.mat('Tile courses', '8E4429', grain=9),
        brass=k.mat('Brass', 'C9A25A', 0.6, 0.3),
        cream=k.mat('Sailcloth', 'F2E6C9', grain=15),
    )


# --------------------------------------------------------------------------
# 1. Palazzo Moretti: a five-storey corner palazzo, rusticated shop base,
# piano nobile with balustraded balcony, shuttered upper floors, hip roof.
def palazzo_moretti(k):
    c = common(k)
    ochre = k.mat('Ochre render', 'D49A57', grain=3)
    green = k.mat('Shutter green', '2D5444', 0.03, 0.45)
    wood = k.mat('Walnut', '4A2E22', grain=11)
    sign = k.mat('Pharmacy green', '1F6B45', 0.1, 0.4)
    awn = k.mat('Bordeaux canvas', '7A1F2B', grain=15)
    G, F, N = 4.5, 3.3, 4
    top = G + F * N
    for face in range(4):
        k.face = face
        w = k.width()
        street = face < 2
        bays = 6 if face % 2 == 0 else 5
        bay = w / bays
        xs = [(j + 0.5) * bay for j in range(bays)]
        # Ground floor ------------------------------------------------------
        if street:
            shops = [('FARMACIA', sign, None), ('PORTONE',), ('TABACCHI', wood, None), ('PROFUMERIA', wood, None), ('OTTICA', wood, None), ('PANETTERIA', wood, awn)] if face == 0 else \
                    [('CAFFÈ MORETTI', wood, awn), ('CAFFÈ MORETTI', None, awn), ('LIBRERIA', wood, None), ('PORTONE',), ('ALIMENTARI', wood, awn)]
            openings = []
            for x, shop in zip(xs, shops):
                ww = 1.7 if shop[0] == 'PORTONE' else bay - 0.9
                openings.append((x - ww / 2, x + ww / 2, 0, 3.6 if shop[0] == 'PORTONE' else G - 0.5))
            k.band(c['travertine'], 0, G, openings)
            # Rustication: banded joints on the piers only.
            if not k.far:
                edges = [0] + [v for o in openings for v in o[:2]] + [w]
                for a, b_ in zip(edges[::2], edges[1::2]):
                    for r in range(9):
                        k.box(c['travertine'], (a + b_) / 2, -0.03, r * 0.5 + 0.03, b_ - a, 0.06, 0.44)
            for x, shop in zip(xs, shops):
                if shop[0] == 'PORTONE':
                    k.door(x, 0, 1.7, 3.0, wood, wood, surround=c['lime'], fan=c['glass'], knob=c['brass'])
                    continue
                wide = face == 1 and shop[0] == 'CAFFÈ MORETTI'
                k.storefront(x, bay - 0.9, 0, G - 0.5, c['iron'], c['glass'], fascia=shop[1],
                             text=None if wide or not shop[1] else shop[0], letters=c['brass'] if shop[1] is wood else c['lime'],
                             awning=shop[2], stripe=c['cream'] if shop[2] else None)
                if face == 0 and shop[0] == 'FARMACIA' and not k.far:
                    # Projecting green cross.
                    for a, h in ((0.6, 0.2), (0.2, 0.6)):
                        k.box(sign, x + bay / 2 - 0.1, -0.55, 3.0 + 0.3 - h / 2, 0.08, a, h)
            if face == 1:
                k.label('CAFFÈ MORETTI', bay, -0.08, G - 0.3, 0.38, c['brass'], SERIF)
                if not k.far:
                    k.box(wood, bay, 0.0, G - 0.6, 2 * bay - 0.6, 0.12, 0.6)
        else:
            k.band(c['travertine'], 0, G, [(x - 0.6, x + 0.6, 0.9, 2.6) for x in xs[1::2]])
            for x in xs[1::2]:
                k.window(x, 0.9, 2.6, 1.2, c['dark'], c['iron'])
        k.course([(0.2, 0.18, c['lime']), (0.12, 0.3, c['lime'])], G - 0.05)
        k.group(SIDE[face] + ' | ' + LEVEL[0])
        # Upper floors ------------------------------------------------------
        for f in range(N):
            z = G + f * F
            noble = f == 0
            attic = f == N - 1
            ww, lo, hi = (1.3, z + 0.05, z + 2.6) if noble else (1.0, z + 1.0, z + 2.4) if attic else (1.2, z + 0.9, z + 2.5)
            if not street:
                ww, lo, hi = 1.1, z + 0.95, z + 2.4
            k.band(ochre, z, z + F, [(x - ww / 2, x + ww / 2, lo, hi) for x in xs])
            for j, x in enumerate(xs):
                if street:
                    k.window(x, lo, hi, ww, c['glass'], wood, surround=c['lime'], sill=c['lime'],
                             head=c['lime'] if noble else None, shutter=green, slats=12 if noble else 10)
                else:
                    k.window(x, lo, hi, ww, c['dark'], wood, sill=c['lime'], shutter=green if j % 2 else None)
            if street and noble:
                if face == 0:
                    k.balcony(w / 2, 3 * bay, z, 1.05, c['travertine'], 'baluster', c['lime'], cap=c['lime'], bracket=c['travertine'])
                    for x in (xs[0], xs[-1]):
                        k.balcony(x, 1.9, z, 0.65, c['travertine'], 'iron', c['iron'], bracket=c['travertine'])
                else:
                    for x in xs[1::2]:
                        k.balcony(x, 2.1, z, 0.8, c['travertine'], 'iron', c['iron'], bracket=c['travertine'],
                                  flowers=(c['leaves'], c['red'], c['clay']))
            elif street and f == 2:
                for x in xs[1::2] if face == 0 else xs[::2]:
                    k.balcony(x, 1.8, z, 0.6, c['travertine'], 'iron', c['iron'], flowers=(c['leaves'], c['pink'], c['clay']))
            elif street and f == 1:
                for x in xs[::2]:
                    k.flowerbox(x, lo, ww + 0.1, c['clay'], c['leaves'], c['red'])
            if street:
                k.quoins(c['lime'], z, z + F)
            if noble:
                k.course([(0.14, 0.12, c['lime'])], z + F - 0.12)
            k.group(SIDE[face] + ' | ' + LEVEL[f + 1])
        # Cornice with modillions.
        k.course([(0.22, 0.2, c['lime']), (0.14, 0.42, c['lime']), (0.18, 0.62, c['lime'])], top)
        if not k.far and street:
            for i in range(int(w / 0.55)):
                k.box(c['lime'], (i + 0.5) * w / int(w / 0.55), -0.28, top + 0.05, 0.14, 0.42, 0.18)
        k.group(SIDE[face] + ' | Cornice')
    k.hip(top + 0.54, 3.4, 0.62, 5.2, c['tile'], c['ridge'])
    if not k.far:
        for x, y in ((5, 5), (17, 13), (16, 4)):
            k.box(ochre, x, y, top + 1.5, 0.8, 0.6, 3.6)
            k.box(c['lime'], x, y, top + 5.1, 1.0, 0.8, 0.1)
            k.box(c['clay'], x, y, top + 5.2, 0.3, 0.3, 0.5)
    k.group('Hipped roof')
    return 'Palazzo Moretti'


# --------------------------------------------------------------------------
# 2. Casa Liberty: an Art Nouveau block, canted bay window up the middle,
# curved-iron balconies, floral bands, café floor and zinc mansard.
def casa_liberty(k):
    c = common(k)
    render = k.mat('Cream render', 'EADCC0', grain=3)
    sage = k.mat('Sage stucco', '9AAE8E', grain=5)
    frame = k.mat('Bottle green', '1E3D33', 0.05, 0.4)
    zinc = k.mat('Seamed zinc', '5E6A6C', 0.45, 0.5)
    seam = k.mat('Zinc seams', '4A5456', 0.45, 0.5)
    awn = k.mat('Teal canvas', '1F5F63', grain=15)
    G, F, N = 4.4, 3.2, 5
    top = G + F * N
    W = k.W
    for face in range(4):
        k.face = face
        w = k.width()
        street = face < 2
        if face == 0:
            xs = [2.0, 14.0]
            bay = (5.0, 8.0)          # canted bay: width and centre
        else:
            xs = [(j + 0.5) * w / 4 for j in range(4)]
            bay = None
        # Ground: café across the front, a door and a florist round the side.
        if face == 0:
            k.band(c['travertine'], 0, G, [(0.6, 7.6, 0, 3.9), (8.6, 10.0, 0, 3.4), (10.6, 15.4, 0, 3.9)])
            k.storefront(4.1, 7.0, 0, 3.9, frame, c['glass'], fascia=frame, awning=awn, stripe=c['cream'])
            k.storefront(13.0, 4.8, 0, 3.9, frame, c['glass'], fascia=frame, awning=awn, stripe=c['cream'], door_at=0.3)
            k.label('CAFFÈ LIBERTY', 9.3, -0.09, 3.6, 0.26, c['brass'], SERIF)
            if not k.far:
                k.box(frame, 9.3, -0.02, 3.3, 2.9, 0.1, 0.6)
            k.door(9.3, 0, 1.4, 2.8, frame, frame, surround=c['lime'], fan=c['glass'], knob=c['brass'])
            if not k.far:
                # Pavement tables, chairs and a menu board under the awnings.
                for x in (1.6, 4.2, 6.8, 11.6, 14.2):
                    k.box(c['iron'], x, -2.1, 0, 0.06, 0.06, 0.72)
                    k.box(c['lime'], x, -2.1, 0.72, 0.62, 0.62, 0.03)
                    for j in (-1, 1):
                        k.box(c['iron'], x + j * 0.55, -2.1, 0, 0.42, 0.42, 0.45)
                        k.box(c['iron'], x + j * 0.74, -2.1, 0.45, 0.04, 0.42, 0.45)
                k.box(frame, 9.3, -1.2, 0, 0.6, 0.06, 1.1)
        elif face == 1:
            k.band(c['travertine'], 0, G, [(1.0, 6.0, 0, 3.9), (8.2, 13.0, 0, 3.9)])
            k.storefront(3.5, 5.0, 0, 3.9, frame, c['glass'], fascia=frame, text='FIORI', letters=c['lime'], awning=sage)
            k.storefront(10.6, 4.8, 0, 3.9, frame, c['glass'], fascia=frame, text='GIOIELLI', letters=c['brass'], roller=0.25, roller_mat=c['slate'])
            if not k.far:
                for x in (2.0, 2.8, 4.2, 5.0):
                    k.box(c['clay'], x, -0.55, 0, 0.42, 0.42, 0.4)
                    k.box(c['leaves'], x, -0.55, 0.4, 0.5, 0.5, 0.5)
                    k.box(c['pink'], x, -0.55, 0.9, 0.3, 0.3, 0.12)
        else:
            k.band(render, 0, G, [])
        k.course([(0.18, 0.16, sage), (0.1, 0.26, c['lime'])], G - 0.1)
        k.group(SIDE[face] + ' | ' + LEVEL[0])
        for f in range(N):
            z = G + f * F
            ww, lo, hi = 1.25, z + 0.1, z + 2.6
            openings = [(x - ww / 2, x + ww / 2, lo, hi) for x in xs]
            if bay:
                openings.append((bay[1] - bay[0] / 2, bay[1] + bay[0] / 2, z, z + F))
            k.band(render, z, z + F, openings if street else [(x - 0.6, x + 0.6, z + 0.9, z + 2.4) for x in xs])
            for x in xs:
                if street:
                    k.window(x, lo, hi, ww, c['glass'], frame, surround=sage, head=c['lime'], transom=0.78)
                    if not k.far:
                        # Floral relief over each head.
                        for d in (-0.45, 0, 0.45):
                            k.box(sage, x + d, -0.06, hi + 0.42, 0.22, 0.06, 0.22)
                        k.box(c['lime'], x, -0.04, hi + 0.36, 1.4, 0.04, 0.04)
                    rail = 'iron' if f % 2 == 0 else 'iron'
                    k.balcony(x, 1.9, z, 0.75 if f % 2 == 0 else 0.5, c['lime'], rail, frame, pitch=0.09,
                              bracket=c['travertine'], flowers=(c['leaves'], c['pink'], c['clay']) if f < 3 else None)
                else:
                    k.window(x, z + 0.9, z + 2.4, 1.2, c['dark'], frame, sill=c['lime'])
            if bay:
                bay_window(k, bay[1], bay[0], 0.95, z, F, render, sage, c['glass'], frame, c['lime'], last=f == N - 1)
            if street:
                k.course([(0.08, 0.06, sage)], z + F - 0.04)
            k.group(SIDE[face] + ' | ' + LEVEL[f + 1])
        k.course([(0.2, 0.16, sage), (0.12, 0.32, c['lime']), (0.16, 0.5, c['lime'])], top)
        k.group(SIDE[face] + ' | Cornice')
    # Mansard: steep zinc lower slope, shallow top, three dormers in front.
    z = top + 0.48
    k.hip(z, 3.0, 0.0, 1.1, zinc, seam, rows=10)
    k.hip(z + 3.0, 0.9, -1.1, 4.0, zinc, seam, rows=1)
    k.face = 0
    if not k.far:
        for x in (4.0, 8.0, 12.0):
            k.box(zinc, x, 0.9, z + 0.4, 1.6, 1.0, 2.4)
            k.box(c['lime'], x, 0.38, z + 0.4, 1.7, 0.08, 2.5)
            k.box(c['glass'], x, 0.33, z + 0.7, 1.0, 0.02, 1.6)
            k.box(frame, x, 0.32, z + 1.45, 1.0, 0.03, 0.06)
            k.poly(zinc, (x - 0.9, 0.35, z + 2.8), (x + 0.9, 0.35, z + 2.8), (x, 0.35, z + 3.4))
            k.poly(zinc, (x - 0.9, 0.35, z + 2.8), (x, 0.35, z + 3.4), (x, 1.4, z + 3.4), (x - 0.9, 1.4, z + 2.8))
            k.poly(zinc, (x, 0.35, z + 3.4), (x + 0.9, 0.35, z + 2.8), (x + 0.9, 1.4, z + 2.8), (x, 1.4, z + 3.4))
    k.group('Mansard roof')
    return 'Casa Liberty'


def bay_window(k, x, w, depth, z, F, wall, trim, glass, frame, cap, last):
    """One storey of a canted bay window: solid apron, glazing on three sides,
    slab and frieze. Outline in facade-local x, y (negative y projects)."""
    d = depth
    o = [(x - w / 2, 0.0), (x - w / 2 + d, -d), (x + w / 2 - d, -d), (x + w / 2, 0.0)]
    k.prism(cap, [(p[0], p[1] - (0.06 if p[1] < 0 else 0)) for p in o], z - 0.16, 0.16)
    if k.far:
        k.prism(wall, o, z, 0.9)
        for a, b_ in zip(o, o[1:]):
            k.poly(glass, (a[0], a[1], z + 0.9), (b_[0], b_[1], z + 0.9), (b_[0], b_[1], z + 2.6), (a[0], a[1], z + 2.6))
        k.prism(wall, o, z + 2.6, F - 2.6)
        return
    k.prism(wall, o, z, 0.9)
    k.prism(trim, [(p[0], p[1] - (0.05 if p[1] < 0 else 0)) for p in o], z + 0.82, 0.08)
    for a, b_ in zip(o, o[1:]):
        k.poly(glass, (a[0], a[1] + 0.06, z + 0.9), (b_[0], b_[1] + 0.06, z + 0.9), (b_[0], b_[1] + 0.06, z + 2.6), (a[0], a[1] + 0.06, z + 2.6))
        n = 3 if abs(b_[1] - a[1]) < 0.01 else 1
        for i in range(n + 1):
            t = i / n
            px, py = a[0] + (b_[0] - a[0]) * t, a[1] + (b_[1] - a[1]) * t
            k.box(frame, px, py, z + 0.9, 0.08, 0.08, 1.7)
        k.poly(frame, (a[0], a[1] - 0.01, z + 2.1), (b_[0], b_[1] - 0.01, z + 2.1), (b_[0], b_[1] - 0.01, z + 2.16), (a[0], a[1] - 0.01, z + 2.16))
    k.prism(wall, o, z + 2.6, F - 2.6)
    k.prism(trim, [(p[0], p[1] - (0.04 if p[1] < 0 else 0)) for p in o], z + 2.66, 0.12)
    if last:
        k.prism(cap, [(p[0], p[1] - (0.12 if p[1] < 0 else 0)) for p in o], z + F, 0.18)


# --------------------------------------------------------------------------
# 3. Case Marinare: four narrow fishermen's houses in a row, each its own
# colour and height, shuttered windows, sill planters, shops, washing line.
def case_marinare(k):
    c = common(k)
    houses = [  # width, floors, render, shutter, ground use
        (5.0, 3, k.mat('Coral render', 'D9826A', grain=3), k.mat('Shutter teal', '2F6E6A', 0.03, 0.45), 'PANIFICIO'),
        (5.5, 4, k.mat('Lemon render', 'E7C66B', grain=3), k.mat('Shutter green', '2D5444', 0.03, 0.45), 'DOOR'),
        (6.0, 3, k.mat('Sky render', '9EB8C4', grain=3), k.mat('Shutter brown', '5A3A28', 0.03, 0.45), 'PESCHERIA'),
        (5.5, 4, k.mat('Rose render', 'D8A2A0', grain=3), k.mat('Shutter green', '2D5444', 0.03, 0.45), 'BAR SPORT'),
    ]
    wood = k.mat('Weathered oak', '5B4130', grain=11)
    blue = k.mat('Harbour blue canvas', '23507A', grain=15)
    brown = k.mat('Cocoa canvas', '6A4330', grain=15)
    shut = k.mat('Roller steel', '8B9091', 0.4, 0.5)
    laundry = [k.mat('Linen white', 'EFEDE6'), k.mat('Shirt blue', '5E86B5'), k.mat('Towel yellow', 'E2B84A')]
    G, F = 3.6, 3.0
    D = k.D
    edges = [0]
    for h in houses:
        edges.append(edges[-1] + h[0])
    heights = [G + F * (h[1] - 1) for h in houses]
    for i, (w, floors, render, shutter, use) in enumerate(houses):
        x0, x1 = edges[i], edges[i + 1]
        xm = (x0 + x1) / 2
        top = heights[i]
        # Front -------------------------------------------------------------
        k.face = 0
        if use == 'DOOR':
            k.band(render, 0, G, [(xm - 1.6 - 0.5, xm - 1.6 + 0.5, 0, 2.6), (xm + 1.1 - 0.6, xm + 1.1 + 0.6, 0.9, 2.5)], x0=x0, x1=x1)
            k.door(xm - 1.6, 0, 1.0, 2.6, wood, wood, surround=c['travertine'], knob=c['brass'])
            k.window(xm + 1.1, 0.9, 2.5, 1.2, c['dark'], wood, sill=c['travertine'], shutter=shutter, slats=8)
        else:
            k.band(render, 0, G, [(x0 + 0.5, x1 - 0.5, 0, 3.3)], x0=x0, x1=x1)
            awn = brown if use == 'PANIFICIO' else blue if use == 'PESCHERIA' else None
            k.storefront(xm, w - 1.0, 0, 3.3, wood, c['glass'], fascia=wood, text=use, letters=c['lime'],
                         awning=awn, stripe=c['cream'] if awn else None, roller=0.45 if use == 'BAR SPORT' else 0, roller_mat=shut)
            if use == 'BAR SPORT' and not k.far:
                k.awning(xm, w - 0.8, 3.3, c['red'], c['cream'], reach=1.1, drop=0.35)
                for x in (xm - 1.4, xm + 1.4):
                    k.box(c['iron'], x, -1.7, 0, 0.05, 0.05, 0.72)
                    k.box(c['lime'], x, -1.7, 0.72, 0.6, 0.6, 0.03)
                    k.box(c['iron'], x + 0.55, -1.7, 0, 0.4, 0.4, 0.45)
            if use == 'PESCHERIA' and not k.far:
                k.box(c['lime'], xm, -0.55, 0, 2.2, 0.7, 0.85)
                k.box(c['glass'], xm, -0.55, 0.85, 2.0, 0.6, 0.06)
        k.box(c['travertine'], xm, 0.12, 0, w, 0.3, 0.45) if not k.far else None
        k.course([(0.1, 0.12, c['travertine'])], G - 0.08, x0, x1)
        for f in range(1, floors):
            z = G + (f - 1) * F
            xs = [x0 + w * 0.28, x1 - w * 0.28]
            k.band(render, z, z + F, [(x - 0.55, x + 0.55, z + 0.9, z + 2.45) for x in xs], x0=x0, x1=x1)
            for j, x in enumerate(xs):
                k.window(x, z + 0.9, z + 2.45, 1.1, c['glass'], wood, surround=c['lime'], sill=c['travertine'], shutter=shutter, slats=9)
                if f == 1 and i in (1, 3) and j == 0:
                    k.balcony(x, 1.6, z + 0.05, 0.55, c['travertine'], 'iron', c['iron'], flowers=(c['leaves'], c['red'], c['clay']))
                elif (f + j + i) % 2 == 0:
                    k.flowerbox(x, z + 0.9, 1.15, c['clay'], c['leaves'], c['pink'] if i % 2 else c['red'])
            if f == 2 and i == 2 and not k.far:
                # Washing line between the two windows, held on iron brackets.
                y, zz = -0.7, z + 2.0
                for x in xs:
                    k.box(c['iron'], x, -0.35, zz, 0.03, 0.7, 0.03)
                k.box(c['lime'], xm, y, zz, xs[1] - xs[0], 0.01, 0.01)
                for n, x in enumerate((xm - 0.8, xm - 0.15, xm + 0.55)):
                    k.box(laundry[n], x, y, zz - 0.6 + 0.1 * n, 0.5, 0.01, 0.6 - 0.1 * n)
        k.course([(0.12, 0.14, c['lime']), (0.08, 0.3, c['lime'])], top, x0, x1)
        k.group('House %d | Front' % (i + 1))
        # Back --------------------------------------------------------------
        k.face = 2
        bx0, bx1 = k.W - x1, k.W - x0
        bm = (bx0 + bx1) / 2
        k.band(render, 0, top, [(bm - 0.5, bm + 0.5, 0, 2.3)] + [(bm - 0.5, bm + 0.5, G + (f - 1) * F + 1.0, G + (f - 1) * F + 2.3) for f in range(1, floors)], x0=bx0, x1=bx1)
        k.door(bm, 0, 1.0, 2.3, wood, wood)
        for f in range(1, floors):
            z = G + (f - 1) * F
            k.window(bm, z + 1.0, z + 2.3, 1.0, c['dark'], wood, sill=c['travertine'], shutter=shutter, slats=7)
        k.group('House %d | Back' % (i + 1))
        # Party walls showing above a lower neighbour (or the open row end).
        for x, j in ((x0, i - 1), (x1, i + 1)):
            below = heights[j] + 0.2 if 0 <= j < len(houses) else None
            if below is not None and below < top:
                k.face = 0
                k.box(render, x + (0.15 if x == x0 else -0.15), D / 2, below, 0.3, D, top + 0.2 - below)
        # Roof: ridge along the row, each house at its own height.
        k.gable(x0, x1, 0, D, top + 0.2, 1.9, 0.35, c['tile'], c['ridge'], render, rows=9)
        if not k.far:
            k.box(render, x0 + 1.0, D * 0.7, top + 1.0, 0.6, 0.5, 2.2)
            k.box(c['clay'], x0 + 1.0, D * 0.7, top + 3.2, 0.3, 0.3, 0.35)
        k.group('House %d | Roof' % (i + 1))
    # Gable ends of the row.
    for face, h in ((1, heights[-1]), (3, heights[0])):
        k.face = face
        ys = [k.width() * 0.3, k.width() * 0.7]
        k.band(houses[-1 if face == 1 else 0][2], 0, h + 0.2, [(y - 0.5, y + 0.5, G + 1.0, G + 2.4) for y in ys])
        for y in ys:
            k.window(y, G + 1.0, G + 2.4, 1.0, c['dark'], wood, sill=c['travertine'], shutter=houses[-1 if face == 1 else 0][3], slats=8)
        k.group(SIDE[face] + ' | Gable end')
    return 'Case Marinare'


# --------------------------------------------------------------------------
# 4. Condominio Aurora: a 1960s eight-storey block. Continuous balconies with
# frosted glass, roller blinds, brick infill, glazed shop and bank base.
def condominio_aurora(k):
    c = common(k)
    white = k.mat('White render', 'E8E4DB', grain=3)
    brick = k.mat('Brick infill', 'A0573E', grain=14)
    grey = k.mat('Concrete', 'A9A49B', grain=9)
    alu = k.mat('Anodised aluminium', 'B4B6B2', 0.6, 0.35)
    blind = k.mat('Tapparella', 'C9B79A', 0.05, 0.6)
    frost = k.glass('Glazing frosted', '8FA3A8')
    awn = k.mat('Market orange', 'D46A2A', grain=15)
    navy = k.mat('Bank navy', '1F3150', 0.1, 0.4)
    G, F, N = 4.5, 3.0, 7
    top = G + F * N
    W = k.W
    for face in range(4):
        k.face = face
        w = k.width()
        # Ground: supermarket, bank, recessed lobby with canopy.
        if face == 0:
            k.band(grey, 0, G, [(0.5, 11.5, 0, 4.0), (12.5, 16.5, 0, 3.2), (17.5, 23.5, 0, 4.0)])
            k.storefront(6.0, 11.0, 0, 4.0, alu, c['glass'], fascia=awn, text='SUPERMERCATO', letters=c['lime'], awning=awn, stripe=None)
            k.door(14.5, 0, 2.2, 2.6, alu, c['glass'], fan=c['glass'])
            k.storefront(20.5, 6.0, 0, 4.0, alu, c['glass'], fascia=navy, text='BANCA', letters=c['lime'], door_at=0.25)
            if not k.far:
                k.box(grey, 14.5, -1.4, 3.2, 4.4, 2.9, 0.22)
                for x in (12.6, 16.4):
                    k.box(alu, x, -2.6, 0, 0.12, 0.12, 3.2)
                k.label('AURORA', 14.5, -2.86, 3.31, 0.26, c['brass'])
                k.box(alu, 18.5, -0.5, 0, 0.7, 0.4, 1.6)   # cash machine pod
        elif face == 1:
            k.band(grey, 0, G, [(1.0, 7.0, 0, 4.0), (9.0, 14.0, 0.9, 3.6)])
            k.storefront(4.0, 6.0, 0, 4.0, alu, c['glass'], fascia=awn, text='MERCATO', letters=c['lime'], roller=0.7, roller_mat=alu)
            k.window(11.5, 0.9, 3.6, 5.0, c['glass'], alu, transom=0)
        else:
            k.band(grey, 0, G, [(x - 0.6, x + 0.6, 1.0, 2.3) for x in (3, 9, 15, 21) if x < w])
            for x in (3, 9, 15, 21):
                if x < w:
                    k.window(x, 1.0, 2.3, 1.2, c['dark'], alu, transom=0, blind=0.5, blind_mat=blind)
        k.course([(0.3, 0.1, grey)], G - 0.3)
        k.group(SIDE[face] + ' | ' + LEVEL[0])
        for f in range(N):
            z = G + f * F
            if face == 0:
                # Bays of 4 m: French window, brick panel, window, between
                # concrete fins. A continuous balcony runs the full front.
                openings, items = [], []
                for j in range(6):
                    x0 = j * 4
                    openings += [(x0 + 0.4, x0 + 1.8, z + 0.05, z + 2.45), (x0 + 2.6, x0 + 3.6, z + 0.9, z + 2.45)]
                    items.append((x0 + 1.1, 1.4, z + 0.05, j))
                    items.append((x0 + 3.1, 1.0, z + 0.9, j))
                k.band(white, z, z + F, openings)
                for x, ww, lo, j in items:
                    drop = k.rnd.choice((0.0, 0.15, 0.35, 0.6, 0.9))
                    k.window(x, lo, z + 2.45, ww, c['glass'], alu, transom=0, blind=drop, blind_mat=blind)
                if not k.far:
                    for j in range(6):
                        k.box(brick, j * 4 + 2.2, -0.01, z + 0.05, 0.75, 0.02, 2.4)
                    for j in range(7):
                        k.box(grey, min(max(j * 4, 0.15), 23.85), -0.75, z - 0.2, 0.3, 1.5, F)
                k.balcony(W / 2, W, z, 1.45, grey, 'glass', (alu, frost))
            elif face == 1:
                xs = [2.5, 6.5, 10.5, 13.0]
                k.band(white, z, z + F, [(x - 0.6, x + 0.6, z + 0.9, z + 2.45) for x in xs])
                for x in xs:
                    k.window(x, z + 0.9, z + 2.45, 1.2, c['glass'], alu, transom=0, blind=k.rnd.choice((0, 0.3, 0.7, 1.0)), blind_mat=blind, sill=grey)
                k.balcony(6.5, 2.4, z, 1.0, grey, 'glass', (alu, frost))
                if not k.far:
                    k.box(alu, 10.5, -0.35, z + 0.55, 0.8, 0.3, 0.5)   # AC unit
            else:
                xs = [x for x in (3, 9, 15, 21) if x < w]
                k.band(white, z, z + F, [(x - 0.6, x + 0.6, z + 0.9, z + 2.3) for x in xs])
                for x in xs:
                    k.window(x, z + 0.9, z + 2.3, 1.2, c['dark'], alu, transom=0, blind=k.rnd.choice((0.2, 0.5, 1.0)), blind_mat=blind)
            k.group(SIDE[face] + ' | ' + LEVEL[f + 1])
    k.flat(top, 1.1, grey, white, k.mat('Bitumen', '4A4743', rough=0.9))
    k.face = 0
    if not k.far:
        k.box(white, 16, 8, top, 4.0, 4.0, 3.0)
        k.box(grey, 16, 8, top + 3.0, 4.3, 4.3, 0.2)
        for x in (4, 7):
            k.prism(alu, [(x + 0.7 * cos(a * pi / 4), 10 + 0.7 * sin(a * pi / 4)) for a in range(8)], top + 0.4, 1.8)
            for dx in (-0.45, 0.45):
                k.box(c['iron'], x + dx, 10, top, 0.1, 0.1, 0.4)
        for x in (10, 12.5):
            k.box(alu, x, 4, top, 1.0, 0.45, 0.8)
        for x in (5, 19):
            k.box(c['iron'], x, 12, top, 0.04, 0.04, 3.5)
            for h in (2.6, 3.0, 3.4):
                k.box(c['iron'], x, 12, top + h, 1.2, 0.03, 0.03)
    k.group('Flat roof and plant')
    return 'Condominio Aurora'


# --------------------------------------------------------------------------
# 5. Palazzina Belvedere: a small corner house with an arched osteria,
# shuttered floors and a top-floor loggia under a tiled hip roof.
def palazzina_belvedere(k):
    c = common(k)
    terra = k.mat('Terracotta render', 'C8714E', grain=3)
    green = k.mat('Shutter green', '2D5444', 0.03, 0.45)
    wood = k.mat('Chestnut', '5C3A26', grain=11)
    pergola = k.mat('Pergola timber', '7A5A3E', grain=11)
    G, F = 4.2, 3.4
    L = G + 2 * F
    top = L + 3.2
    for face in range(4):
        k.face = face
        w = k.width()
        street = face < 2
        xs = [w / 6, w / 2, 5 * w / 6] if face % 2 == 0 else [w / 4, 3 * w / 4]
        rad, spring = 1.05, 2.3
        if street:
            k.band(c['travertine'], 0, G, [(x - rad, x + rad, 0, spring + rad) for x in xs])
            for n, x in enumerate(xs):
                k.arch(x, rad, spring, c['travertine'], c['lime'], c['glass'], wood)
                if face == 0 and n == 1 and not k.far:
                    k.box(wood, x, 0.2, 0, 1.2, 0.06, 2.25)   # osteria door leaf
            if face == 0:
                k.label('OSTERIA DEL PORTO', w / 2, -0.07, G - 0.42, 0.34, wood, SERIF)
                if not k.far:
                    # Lanterns and a vine pergola over the pavement tables.
                    for x in (xs[0] + 1.6, xs[2] - 1.6):
                        k.box(c['iron'], x, -0.25, 3.2, 0.04, 0.5, 0.04)
                        k.box(c['brass'], x, -0.48, 2.8, 0.22, 0.22, 0.38)
                    for x in (0.6, w / 2, w - 0.6):
                        k.box(pergola, x, -2.6, 0, 0.14, 0.14, 2.7)
                    k.box(pergola, w / 2, -2.6, 2.7, w - 0.8, 0.16, 0.18)
                    for i in range(int(w / 0.6)):
                        k.box(pergola, 0.4 + i * 0.6, -1.3, 2.88, 0.07, 2.7, 0.1)
                    for _ in range(70):
                        k.box(c['leaves'], k.rnd.uniform(0.4, w - 0.4), k.rnd.uniform(-2.7, -0.1), 2.95, 0.35, 0.35, k.rnd.uniform(0.08, 0.2))
                    for x in (w / 6, w / 2, 5 * w / 6):
                        k.box(wood, x, -1.5, 0, 0.08, 0.08, 0.74)
                        k.box(c['cream'], x, -1.5, 0.74, 0.9, 0.9, 0.03)
        else:
            k.band(terra, 0, G, [(x - 0.55, x + 0.55, 1.0, 2.5) for x in xs])
            for x in xs:
                k.window(x, 1.0, 2.5, 1.1, c['dark'], wood, sill=c['lime'])
        k.course([(0.18, 0.16, c['lime']), (0.1, 0.28, c['lime'])], G - 0.08)
        k.group(SIDE[face] + ' | ' + LEVEL[0])
        for f in range(2):
            z = G + f * F
            lo, hi = (z + 0.05, z + 2.6) if f == 0 else (z + 0.9, z + 2.55)
            k.band(terra, z, z + F, [(x - 0.6, x + 0.6, lo, hi) for x in xs])
            for x in xs:
                k.window(x, lo, hi, 1.2, c['glass'] if street else c['dark'], wood, surround=c['lime'], sill=c['lime'],
                         head=c['lime'] if f == 0 and street else None, shutter=green)
                if f == 0 and street:
                    k.balcony(x, 1.8, z, 0.7, c['travertine'], 'iron', c['iron'], bracket=c['lime'], flowers=(c['leaves'], c['pink'], c['clay']))
            k.quoins(c['lime'], z, z + F)
            k.group(SIDE[face] + ' | ' + LEVEL[f + 1])
        # Loggia: three arches on columns in front of a recessed wall.
        if street:
            n = 4 if face % 2 == 0 else 3
            span = w / n
            back = 1.8
            k.band(terra, L, top, [], x0=0, x1=w) if k.far else None
            if not k.far:
                k.box(terra, w / 2, back + 0.16, L, w, 0.32, top - L)
                k.box(c['travertine'], w / 2, back / 2, L - 0.05, w, back, 0.1)
                k.box(terra, w / 2, 0.16, top - 0.7, w, 0.32, 0.7)
                for j in range(n + 1):
                    x = min(max(j * span, 0.25), w - 0.25)
                    k.prism(c['lime'], [(x + 0.18 * cos(a * pi / 4), -0.05 + 0.18 * sin(a * pi / 4)) for a in range(8)], L + 0.3, top - L - 1.25)
                    k.box(c['lime'], x, -0.05, L, 0.46, 0.46, 0.3)
                    k.box(c['lime'], x, -0.05, top - 0.95, 0.5, 0.5, 0.25)
                for j in range(n):
                    x = (j + 0.5) * span
                    k.box(c['iron'], x, 0.0, L, span - 0.4, 0.03, 1.0)
                    k.box(c['iron'], x, 0.0, L + 1.0, span - 0.4, 0.05, 0.05)
                    k.box(c['glass'], x, back + 0.02, L + 0.05, 1.4, 0.03, 2.3)
                    k.box(wood, x, back - 0.02, L + 0.05, 1.5, 0.05, 0.08)
                    k.box(c['clay'], x - 0.6, 0.5, L, 0.5, 0.5, 0.5)
                    k.box(c['leaves'], x - 0.6, 0.5, L + 0.5, 0.6, 0.6, 0.7)
        else:
            k.band(terra, L, top, [(x - 0.5, x + 0.5, L + 0.9, L + 2.2) for x in xs])
            for x in xs:
                k.window(x, L + 0.9, L + 2.2, 1.0, c['dark'], wood, sill=c['lime'], shutter=green)
        k.course([(0.16, 0.2, c['lime']), (0.12, 0.45, c['lime'])], top)
        k.group(SIDE[face] + ' | Loggia')
    k.hip(top + 0.28, 2.6, 0.7, 4.0, c['tile'], c['ridge'], rows=14)
    if not k.far:
        k.box(terra, 11.5, 9.5, top, 0.8, 0.6, 3.6)
        k.box(c['clay'], 11.5, 9.5, top + 3.6, 0.35, 0.35, 0.4)
    k.group('Hipped roof')
    return 'Palazzina Belvedere'


BUILDINGS = {
    'PalazzoMoretti': (22, 18, 11, palazzo_moretti),
    'CasaLiberty': (16, 14, 12, casa_liberty),
    'CaseMarinare': (22, 11, 13, case_marinare),
    'CondominioAurora': (24, 15, 14, condominio_aurora),
    'PalazzinaBelvedere': (16, 14, 15, palazzina_belvedere),
}

for name, (W, D, seed, build) in BUILDINGS.items():
    if ONLY and name != ONLY:
        continue
    k = Kit(W, D, seed, FAR)
    title = build(k)
    k.finish(dest / (name + ('-Far' if FAR else '') + '.blend'))
    print('%-20s %-5s %7d triangles' % (name, 'far' if FAR else 'near', k.triangles()))
