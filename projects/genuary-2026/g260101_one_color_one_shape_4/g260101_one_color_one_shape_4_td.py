"""
g260101_one_color_one_shape_4_td.py
Genuary 2026 - Day 01: One Color, One Shape
Direct TouchDesigner Python port of the original Processing/p5.js logic.

How to use in TouchDesigner:
1. Create a Text DAT in `/project1` (or `/`).
2. Paste or load this file into the Text DAT.
3. Right-click the Text DAT -> "Run Script".
4. Double-click `genuary_01` and press Space to play.
"""

# --- Parameters ---
SKETCH_WIDTH       = 900
SKETCH_HEIGHT      = 900
SEED_VALUE         = 42
PADDING            = 40
INVERT_COLORS      = False

# --- Grid Settings ---
GRID_ROWS          = 10
GRID_COLS          = 6
SUBDIVIDE_CHANCE   = 0.65
ROTATION_INCREMENT = 0.04
SHAPE_MAX_SIZE     = 0.85
OPACITY_SPEED      = 0.1

# --- Color Palettes ---
COLOR_PALETTES = [
    ["#023047", "#219EBC", "#8ECAE6", "#FFB703", "#FB8500"],  # 0: Deep Teal
    ["#2D1B0E", "#C9541D", "#E8944A", "#F5CBA7", "#FFECD1"],  # 1: Warm Desert Sunset
    ["#0D0221", "#7B2D8B", "#BD4FBE", "#E09EF5", "#F5D5FF"],  # 2: Midnight Violet
    ["#0A1A0A", "#2D6A4F", "#52B788", "#B7E4C7", "#D8F3DC"],  # 3: Forest Moss
    ["#0B0C1A", "#9B1C1C", "#E53E3E", "#FEB2B2", "#FFF5F5"],  # 4: Crimson Ice
]

PALETTE_INDEX     = 0
BG_COLOR_INDEX    = 0
SHAPE_COLOR_INDEX = 1


def hex_to_rgb(hex_str):
    h = hex_str.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4))


SCRIPT_CHOP_CODE = f'''
import math
import random

SEED_VALUE         = {SEED_VALUE}
PADDING            = {PADDING}
GRID_ROWS          = {GRID_ROWS}
GRID_COLS          = {GRID_COLS}
SUBDIVIDE_CHANCE   = {SUBDIVIDE_CHANCE}
ROTATION_INCREMENT = {ROTATION_INCREMENT}
SHAPE_MAX_SIZE     = {SHAPE_MAX_SIZE}
OPACITY_SPEED      = {OPACITY_SPEED}
SKETCH_WIDTH       = {SKETCH_WIDTH}
SKETCH_HEIGHT      = {SKETCH_HEIGHT}
PALETTE            = {COLOR_PALETTES[PALETTE_INDEX]}
BG_IDX             = {BG_COLOR_INDEX}
FG_IDX             = {SHAPE_COLOR_INDEX}
INVERT             = {INVERT_COLORS}

def hex_to_rgb(hex_str):
    h = hex_str.lstrip("#")
    return tuple(int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4))

def remap(val, in_min, in_max, out_min, out_max):
    return out_min + (val - in_min) * (out_max - out_min) / (in_max - in_min)

def build_cells():
    random.seed(SEED_VALUE)
    avail_w = SKETCH_WIDTH - PADDING * 2
    avail_h = SKETCH_HEIGHT - PADDING * 2
    cell_w = avail_w / GRID_COLS
    cell_h = avail_h / GRID_ROWS
    cells = []

    def subdivide(x, y, w, h, level):
        if level < 3 and random.random() < SUBDIVIDE_CHANCE:
            nw, nh = w * 0.5, h * 0.5
            subdivide(x - nw * 0.5, y - nh * 0.5, nw, nh, level + 1)
            subdivide(x + nw * 0.5, y - nh * 0.5, nw, nh, level + 1)
            subdivide(x - nw * 0.5, y + nh * 0.5, nw, nh, level + 1)
            subdivide(x + nw * 0.5, y + nh * 0.5, nw, nh, level + 1)
        else:
            cx = x - SKETCH_WIDTH * 0.5
            cy = (SKETCH_HEIGHT * 0.5) - y
            cells.append((cx, cy, w, h))

    start_x = PADDING + cell_w * 0.5
    start_y = PADDING + cell_h * 0.5
    for i in range(GRID_COLS):
        for j in range(GRID_ROWS):
            subdivide(start_x + i * cell_w, start_y + j * cell_h, cell_w, cell_h, 0)
    return cells

CELLS = build_cells()

def onCook(scriptOp):
    scriptOp.clear()
    n = len(CELLS)
    scriptOp.numSamples = n

    tx = scriptOp.appendChan("tx")
    ty = scriptOp.appendChan("ty")
    sx = scriptOp.appendChan("sx")
    sy = scriptOp.appendChan("sy")
    rz = scriptOp.appendChan("rz")
    cr = scriptOp.appendChan("r")
    cg = scriptOp.appendChan("g")
    cb = scriptOp.appendChan("b")
    ca = scriptOp.appendChan("a")

    fg_rgb = hex_to_rgb(PALETTE[BG_IDX if INVERT else FG_IDX])
    f = absTime.frame

    for idx, (cx, cy, w, h) in enumerate(CELLS):
        dist_center = math.hypot(cx, cy)
        rot_rad = f * ROTATION_INCREMENT + dist_center * 0.02
        wave = math.sin(f * 0.05 + dist_center * 0.01)
        opacity_seed = cx * 1.7 + cy * 2.9
        opacity_wave = math.sin(f * OPACITY_SPEED + opacity_seed)

        scale_factor = remap(wave, -1.0, 1.0, 0.15, SHAPE_MAX_SIZE)
        alpha_val = remap(opacity_wave, -1.0, 1.0, 15.0 / 255.0, 1.0)

        tx[idx] = cx
        ty[idx] = cy
        sx[idx] = w * scale_factor
        sy[idx] = h * scale_factor
        rz[idx] = math.degrees(rot_rad)
        cr[idx] = fg_rgb[0]
        cg[idx] = fg_rgb[1]
        cb[idx] = fg_rgb[2]
        ca[idx] = alpha_val
'''


def build_network():
    root = op("/project1") or op("/")

    container_name = "genuary_01"
    existing = root.op(container_name)
    if existing:
        existing.destroy()

    comp = root.create(baseCOMP, container_name)
    comp.nodeX = 0
    comp.nodeY = 0

    # 1. Frame Driver CHOP + Script CHOP (forces per-frame cooking)
    driver = comp.create(constantCHOP, "frame_driver")
    driver.par.name0 = "frame"
    driver.par.value0.expr = "absTime.frame"
    driver.nodeX = -600
    driver.nodeY = -50

    callbacks = comp.create(textDAT, "script_callbacks")
    callbacks.text = SCRIPT_CHOP_CODE
    callbacks.nodeX = -400
    callbacks.nodeY = 100

    chop = comp.create(scriptCHOP, "instances_chop")
    chop.par.callbacks = callbacks
    driver.outputConnectors[0].connect(chop.inputConnectors[0])
    chop.cook(force=True)
    chop.nodeX = -400
    chop.nodeY = -50

    # 2. Unit Rectangle SOP
    rect = comp.create(rectangleSOP, "unit_rect")
    rect.par.sizex = 1.0
    rect.par.sizey = 1.0
    rect.nodeX = -200
    rect.nodeY = 100

    # 3. Line Material
    mat = comp.create(lineMAT, "stroke_mat")
    mat.par.widthnear = 2.0
    mat.par.widthfar = 2.0
    mat.nodeX = -200
    mat.nodeY = -150

    # 4. Geometry COMP with GPU Instancing
    geo = comp.create(geometryCOMP, "geo_grid")
    geo.par.material = mat
    geo.par.instancing = True
    geo.par.instanceop = chop
    geo.par.instancetx = "tx"
    geo.par.instancety = "ty"
    geo.par.instancesx = "sx"
    geo.par.instancesy = "sy"
    geo.par.instancerz = "rz"
    geo.par.instancer = "r"
    geo.par.instanceg = "g"
    geo.par.instanceb = "b"
    geo.par.instancea = "a"
    geo.nodeX = 0
    geo.nodeY = 0

    in_sop = geo.create(inSOP, "in1")
    out_sop = geo.create(outSOP, "out1")
    in_sop.outputConnectors[0].connect(out_sop.inputConnectors[0])
    out_sop.render = True
    out_sop.display = True
    rect.outputConnectors[0].connect(geo.inputConnectors[0])

    # 5. Orthographic Camera
    cam = comp.create(cameraCOMP, "ortho_cam")
    cam.par.projection = "ortho"
    cam.par.orthowidth = SKETCH_WIDTH
    cam.par.tz = 100
    cam.nodeX = 0
    cam.nodeY = 150

    # 6. Render TOP (direct solid background, matching original sketch)
    bg_rgb = hex_to_rgb(COLOR_PALETTES[PALETTE_INDEX][SHAPE_COLOR_INDEX if INVERT_COLORS else BG_COLOR_INDEX])
    render = comp.create(renderTOP, "render_main")
    render.par.resolutionw = SKETCH_WIDTH
    render.par.resolutionh = SKETCH_HEIGHT
    render.par.camera = cam
    render.par.geometry = geo
    render.par.bgcolorr = bg_rgb[0]
    render.par.bgcolorg = bg_rgb[1]
    render.par.bgcolorb = bg_rgb[2]
    render.par.bgcolora = 1.0
    render.nodeX = 200
    render.nodeY = 0

    # 7. Output TOP
    out = comp.create(outTOP, "out1")
    out.inputConnectors[0].connect(render.outputConnectors[0])
    out.nodeX = 400
    out.nodeY = 0
    out.viewer = True

    print(f"Built TouchDesigner network at {comp.path}")


build_network()
