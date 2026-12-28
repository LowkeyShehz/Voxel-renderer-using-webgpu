"""Draws the report's diagrams as SVG and renders them to PNG with rsvg-convert."""
import os
import subprocess

OUT = os.path.join(os.path.dirname(__file__), 'img', 'diagrams')
os.makedirs(OUT, exist_ok=True)
FONT = "'Times New Roman','Liberation Serif',serif"


def esc(t):
    return t.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


class Svg:
    def __init__(self, w, h):
        self.w, self.h, self.parts = w, h, []

    def add(self, s):
        self.parts.append(s)

    def rect(self, x, y, w, h, fill='#ffffff', stroke='#222', sw=1.4, rx=6, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.add(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"{d}/>')

    def text(self, x, y, t, size=14, weight='normal', anchor='middle', color='#111', style='normal'):
        self.add(f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" '
                 f'font-style="{style}" text-anchor="{anchor}" fill="{color}">{esc(t)}</text>')

    def box(self, x, y, w, h, title, lines=(), fill='#ffffff', stroke='#222', title_color='#111', size=13, rx=6, dash=None):
        self.rect(x, y, w, h, fill, stroke, rx=rx, dash=dash)
        n = len(lines)
        total = 18 + 16 * n
        ty = y + (h - total) / 2 + 14
        self.text(x + w / 2, ty, title, size + 1, 'bold', color=title_color)
        for i, l in enumerate(lines):
            self.text(x + w / 2, ty + 18 + 16 * i, l, size)

    def line(self, x1, y1, x2, y2, color='#222', sw=1.4, arrow=True, dash=None):
        d = f' stroke-dasharray="{dash}"' if dash else ''
        m = ' marker-end="url(#ah)"' if arrow else ''
        self.add(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{color}" stroke-width="{sw}"{d}{m}/>')

    def path(self, d, color='#222', sw=1.4, arrow=True, dash=None, fill='none'):
        dd = f' stroke-dasharray="{dash}"' if dash else ''
        m = ' marker-end="url(#ah)"' if arrow else ''
        self.add(f'<path d="{d}" fill="{fill}" stroke="{color}" stroke-width="{sw}"{dd}{m}/>')

    def label(self, x, y, t, size=12, color='#333', anchor='middle', style='italic'):
        self.text(x, y, t, size, anchor=anchor, color=color, style=style)

    def save(self, name, scale=2.5):
        head = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}">'
                '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">'
                '<path d="M0,0 L10,5 L0,10 z" fill="#222"/></marker></defs>'
                f'<rect width="100%" height="100%" fill="white"/>')
        svg = head + ''.join(self.parts) + '</svg>'
        p = os.path.join(OUT, name + '.svg')
        with open(p, 'w') as f:
            f.write(svg)
        subprocess.run(['rsvg-convert', '-z', str(scale), '-o', os.path.join(OUT, name + '.png'), p], check=True)


BLUE, GREEN, RED, PURPLE, ORANGE, GREY = '#1f4e9c', '#2e7d32', '#b23a3a', '#6a3d9a', '#c76b00', '#555'
LBLUE, LGREEN, LRED, LPURPLE, LORANGE, LGREY = '#eaf1fb', '#eaf5ea', '#fbeaea', '#f1eaf8', '#fdf1e3', '#f4f4f4'


def architecture():
    s = Svg(1000, 560)
    s.text(500, 30, 'Voxel engine in the browser (one GPUDevice shared by the mesher and Three.js)', 16, 'bold')
    s.box(30, 70, 190, 110, 'User interface', ['React 18 panels', 'mode / world / tools', 'benchmark buttons'], LPURPLE, PURPLE)
    s.box(30, 230, 190, 110, 'Interaction', ['orbit / free-fly camera', 'DDA voxel ray cast', 'block edit, explosion'], LPURPLE, PURPLE)
    s.box(30, 400, 190, 110, 'Benchmarking', ['frame recorder (rAF)', 'timestamp queries', 'JSON export'], LORANGE, ORANGE)
    s.box(290, 200, 200, 170, 'Data layer', ['ChunkManager: N×N chunks', 'ChunkData: 96³, 1 bit/voxel', '(27,648 u32 words, 108 KB)', 'dirty word range per chunk', 'dirty chunk set'], LGREEN, GREEN)
    s.box(290, 50, 200, 110, 'MeshController', ['one remesh path for', 'UI, editor and benchmarks', 'one chunk per frame'], LGREY, GREY)
    s.box(560, 50, 190, 100, 'CPU baseline', ['greedy mesh on', 'main thread', '→ BufferGeometry'], LBLUE, BLUE)
    s.box(560, 200, 190, 160, 'GPU mesher (WGSL)', ['Pass 1: mask', '1 thread per voxel', 'Pass 2: bit-run merge', '1 thread per slice', 'Pass 3: finalize'], LRED, RED)
    s.box(560, 410, 190, 100, 'GPU + readback', ['copy vertices back', 'mapAsync → CPU', '→ BufferGeometry'], LRED, RED, dash='5,4')
    s.box(800, 200, 170, 160, 'Rendering', ['Three.js r185', 'WebGPURenderer', 'storage + indirect', 'buffer attributes', 'drawIndirect'], LGREEN, GREEN)
    s.line(220, 125, 290, 105)
    s.line(220, 285, 290, 285)
    s.line(390, 160, 390, 200)
    s.line(490, 105, 560, 100)
    s.line(490, 285, 560, 280)
    s.label(525, 272, 'changed words', 11)
    s.line(750, 100, 885, 200)
    s.label(870, 118, '≈4 MB geometry / edit', 11, BLUE, 'start')
    s.line(750, 280, 800, 280, GREEN, 2)
    s.label(775, 268, 'zero-copy', 11, GREEN)
    s.line(655, 360, 655, 410, dash='5,4')
    s.path('M750,460 C800,460 870,420 885,360', dash='5,4')
    s.path('M220,455 C400,520 600,520 600,512', ORANGE, dash='6,4', arrow=False)
    s.label(420, 535, 'frame times, GPU time per pass, bytes moved', 11, ORANGE)
    s.save('fig_architecture')


def use_case():
    s = Svg(900, 620)
    s.rect(250, 30, 420, 570, '#fbfbff', PURPLE, 1.6, 4)
    s.text(460, 58, 'VOXEL RENDERER (WebGPU)', 16, 'bold', color=PURPLE)

    def actor(x, y, name):
        s.add(f'<circle cx="{x}" cy="{y}" r="13" fill="white" stroke="#222" stroke-width="1.6"/>')
        s.line(x, y + 13, x, y + 55, arrow=False)
        s.line(x - 22, y + 28, x + 22, y + 28, arrow=False)
        s.line(x, y + 55, x - 18, y + 85, arrow=False)
        s.line(x, y + 55, x + 18, y + 85, arrow=False)
        s.text(x, y + 105, name, 14, 'bold')

    actor(120, 140, 'Player / User')
    actor(800, 330, 'Researcher')
    cases = ['Generate mesh', 'Choose meshing mode', 'Change world size', 'Edit terrain (block / explosion)',
             'Navigate (orbit / free-fly)', 'Run correctness check', 'Benchmark ×20', 'Run edit benchmark',
             'Run sweep benchmark', 'Run merge A/B', 'Export JSON results']
    ys = [95 + 46 * i for i in range(len(cases))]
    for c, y in zip(cases, ys):
        s.add(f'<ellipse cx="460" cy="{y}" rx="165" ry="19" fill="white" stroke="#222" stroke-width="1.3"/>')
        s.text(460, y + 5, c, 13)
    for y in ys[:5]:
        s.line(145, 200, 295, y, arrow=False)
    for y in ys[1:]:
        s.line(775, 380, 625, y, arrow=False)
    s.save('fig_use_case')


def flow():
    s = Svg(800, 980)
    cx = 380

    def term(y, t):
        s.add(f'<rect x="{cx-110}" y="{y}" width="220" height="40" rx="20" fill="white" stroke="#222" stroke-width="1.5"/>')
        s.text(cx, y + 25, t, 14, 'bold')

    def step(y, t, x=None, w=280):
        x = cx if x is None else x
        s.rect(x - w / 2, y, w, 42, 'white', '#222', 1.4, 3)
        s.text(x, y + 26, t, 14)

    def dia(y, t, x=None):
        x = cx if x is None else x
        s.add(f'<polygon points="{x},{y} {x+120},{y+38} {x},{y+76} {x-120},{y+38}" fill="white" stroke="#222" stroke-width="1.4"/>')
        s.text(x, y + 43, t, 13)

    term(20, 'START: open page')
    s.line(cx, 60, cx, 90)
    step(90, 'Request WebGPU adapter + device')
    s.line(cx, 132, cx, 160)
    dia(160, 'WebGPU available?')
    s.line(cx + 120, 198, 640, 198)
    s.label(560, 190, 'NO', 12, style='normal')
    step(177, 'CPU mode only', 640, 180)
    s.line(cx, 236, cx, 265)
    s.label(395, 255, 'YES', 12, anchor='start', style='normal')
    step(265, 'Build renderer + GPU mesher pipelines')
    s.line(cx, 307, cx, 335)
    step(335, 'Generate terrain (N×N chunks, 1 bit/voxel)')
    s.line(cx, 377, cx, 405)
    step(405, 'Mesh every chunk in selected mode')
    s.line(cx, 447, cx, 475)
    step(475, 'Render loop (requestAnimationFrame)')
    s.line(cx, 517, cx, 545)
    dia(545, 'Edit made?')
    s.path(f'M{cx-120},583 L120,583 L120,496 L{cx-140},496')
    s.label(150, 575, 'NO', 12, style='normal')
    s.line(cx, 621, cx, 650)
    s.label(395, 640, 'YES', 12, anchor='start', style='normal')
    step(650, 'Ray cast (DDA) → set / carve voxels')
    s.line(cx, 692, cx, 720)
    step(720, 'Record dirty word range; mark chunk + neighbours')
    s.line(cx, 762, cx, 790)
    dia(790, 'Mode?')
    s.line(cx - 120, 828, 150, 828)
    s.line(150, 828, 150, 870)
    step(870, 'CPU greedy → new geometry', 150, 250)
    s.line(cx, 866, cx, 870)
    step(870, 'GPU passes → readback', cx, 200)
    s.line(cx + 120, 828, 610, 828)
    s.line(610, 828, 610, 870)
    step(870, 'GPU passes → drawIndirect', 610, 230)
    s.path(f'M150,912 L150,950 L700,950 L700,496 L{cx+140},496')
    s.line(cx, 912, cx, 950, arrow=False)
    s.line(610, 912, 610, 950, arrow=False)
    s.label(712, 700, 'next', 12, anchor='start')
    s.label(712, 716, 'frame', 12, anchor='start')
    s.path('M640,219 L640,356 L520,356')
    s.save('fig_flow')


def sequence():
    s = Svg(1000, 760)
    cols = [('User', 70), ('React UI / editor', 230), ('MeshController', 410), ('ChunkManager', 580), ('GpuMesher (WGSL)', 760), ('Three.js renderer', 920)]
    colors = [PURPLE, PURPLE, GREY, GREEN, RED, BLUE]
    for (n, x), c in zip(cols, colors):
        s.box(x - 75, 20, 150, 40, n, [], 'white', c, c, 12)
        s.line(x, 60, x, 740, '#999', 1, False, '4,4')
    msgs = [
        (0, 1, 'click with explosion tool', False),
        (1, 1, 'DDA ray cast → hit voxel', False),
        (1, 2, 'explode(x, y, z, r)', False),
        (2, 3, 'carveSphere: clear bits', False),
        (3, 2, 'removed voxels; dirty chunks', True),
        (1, 2, 'remeshDirty(mode)', False),
        (2, 4, 'mesh(chunk): upload dirty words', False),
        (4, 4, 'mask pass → bit-run merge → finalize', False),
        (4, 2, 'queue done (+ 32-byte counters)', True),
        (2, 5, 'show chunk (same GPU buffers)', False),
        (5, 5, 'drawIndirect next frame', False),
        (2, 1, 'result: chunks, ms, bytes', True),
        (1, 0, 'stats panel updated', True),
    ]
    y = 100
    for a, b, t, ret in msgs:
        xa, xb = cols[a][1], cols[b][1]
        if a == b:
            left = xa > 850
            dx = -45 if left else 45
            s.path(f'M{xa},{y} L{xa+dx},{y} L{xa+dx},{y+22} L{xa+(2 if not left else -2)},{y+22}')
            s.label(xa + (dx - 7 if left else 52), y + 14, t, 12, '#111', 'end' if left else 'start', 'normal')
            y += 52
        else:
            s.line(xa, y, xb, y, dash='5,4' if ret else None)
            s.label((xa + xb) / 2, y - 7, t, 12, '#111', style='normal')
            y += 46
    s.save('fig_sequence')


def bit_layout():
    s = Svg(980, 470)
    s.text(490, 28, 'Voxel (x, y, z) → flat index i = x + 96·y + 96²·z → word ⌊i / 32⌋, bit i mod 32', 16, 'bold')
    x0, y0, cw = 60, 60, 26
    for k in range(32):
        on = k in (3, 4, 5, 9, 10, 17, 18, 19, 20, 27)
        s.rect(x0 + k * cw, y0, cw, 34, '#7fb3e6' if on else 'white', '#333', 1, 0)
        s.text(x0 + k * cw + cw / 2, y0 + 22, '1' if on else '0', 13)
    s.text(x0 - 10, y0 + 22, 'word w', 13, anchor='end')
    s.text(x0 + 13, y0 + 52, 'bit 0', 11)
    s.text(x0 + 31 * cw + 13, y0 + 52, 'bit 31', 11)
    s.text(490, 150, 'Chunk: 96³ = 884,736 voxels → 27,648 words (108 KB) instead of 3.5 MB at one 32-bit value per voxel', 14)
    s.text(490, 200, 'Slice mask (one face direction, one slice): 96 × 96 cells = 288 words; one row = exactly 3 words', 15, 'bold')
    ry = 225
    for r in range(4):
        for k in range(3):
            fill = ['#fde3c0', '#d9ecd0', '#d6e4f5'][k]
            s.rect(140 + k * 230, ry + r * 40, 230, 32, fill, '#333', 1, 0)
            s.text(140 + k * 230 + 115, ry + r * 40 + 21, f'row v={r}: word {3*r+k} (u = {32*k}…{32*k+31})', 13)
    s.text(490, ry + 175, '…  96 rows per slice, 96 slices per face direction, 6 face directions = 165,888 words of masks', 13)
    s.text(490, ry + 205, 'Dirty range: each write lowers dirtyStart / raises dirtyEnd, so an edit uploads only the words between them', 13, style='italic')
    s.save('fig_bit_layout')


def greedy():
    s = Svg(1000, 430)
    grid = [
        '1111000111',
        '1111000111',
        '1111011000',
        '0000011000',
        '1110000000',
        '1110001111',
        '0000001111',
    ]
    rects = [(0, 0, 4, 3, '#7fb3e6'), (7, 0, 3, 2, '#9ad29a'), (5, 2, 2, 2, '#f2b880'), (0, 4, 3, 2, '#d7a8e8'), (6, 5, 4, 2, '#f0d58a')]

    def draw(ox, merged):
        c = 34
        for r, row in enumerate(grid):
            for k, ch in enumerate(row):
                fill = 'white'
                if ch == '1':
                    fill = '#cfd8e3'
                    if merged:
                        for (x, y, w, h, col) in rects:
                            if x <= k < x + w and y <= r < y + h:
                                fill = col
                s.rect(ox + k * c, 60 + r * c, c, c, fill, '#888', 0.8, 0)
        if merged:
            for (x, y, w, h, col) in rects:
                s.rect(ox + x * c, 60 + y * c, w * c, h * c, 'none', '#111', 2.4, 0)
    draw(40, False)
    draw(560, True)
    s.text(210, 40, 'Exposure mask of one slice: 36 exposed faces (naive: 36 quads)', 14, 'bold')
    s.text(730, 40, 'Greedy merge: 5 rectangles = 5 quads', 14, 'bold')
    s.line(400, 180, 545, 180, sw=2)
    s.label(472, 170, 'grow right, then down', 13)
    s.text(500, 340, 'For each set cell, in row order: extend right while cells are set (width w), then extend down while the whole', 13)
    s.text(500, 362, 'width is set (height h); clear those cells and emit one quad. The bit-run version does the same with whole 32-bit words.', 13)
    s.text(500, 395, 'Default terrain chunk: 116,820 exposed faces → 50,112 greedy quads (57% fewer).', 14, 'bold')
    s.save('fig_greedy')


def gpu_passes():
    s = Svg(1000, 470)
    s.box(20, 170, 170, 120, 'Voxel buffer', ['storage, 108 KB/chunk', 'updated by dirty', 'word range only'], LGREEN, GREEN)
    s.box(20, 330, 170, 110, 'Border planes', ['6 × 288 words', '(6,912 B) from the', 'neighbour chunks'], LGREEN, GREEN)
    s.box(250, 150, 200, 160, 'Pass 1: mask', ['24×24×24 workgroups', 'of 4×4×4 threads', '1 thread per voxel', 'atomicOr into', '6 × 96 slice masks'], LRED, RED)
    s.box(500, 150, 200, 160, 'Pass 2: bit-run merge', ['72 workgroups × 8 threads', '1 thread per slice', 'slice in workgroup memory', 'ctz runs, AND tests', 'atomicAdd 6 vertices'], LRED, RED)
    s.box(750, 150, 210, 160, 'Pass 3: finalize', ['1 thread', 'clamp vertex count', 'to capacity', 'keep requested total', '(overflow → grow)'], LRED, RED)
    s.box(500, 360, 200, 90, 'Mask buffer', ['165,888 words', 'cleared each mesh'], LGREY, GREY)
    s.box(750, 20, 210, 100, 'Vertex buffer (Three.js)', ['vec4: xyz + face id', '6 per quad, 6 MiB/chunk'], LBLUE, BLUE)
    s.box(750, 350, 210, 100, 'Indirect buffer', ['[vertexCount, 1, 0, 0,', 'requested, capacity]'], LBLUE, BLUE)
    s.line(190, 230, 250, 230)
    s.line(190, 385, 250, 290)
    s.line(450, 230, 500, 230)
    s.line(700, 230, 750, 230)
    s.line(350, 310, 520, 380, dash='4,3')
    s.line(600, 360, 600, 310, dash='4,3')
    s.line(650, 150, 800, 120)
    s.line(680, 310, 780, 350)
    s.line(855, 310, 855, 350)
    s.text(500, 30, 'One remesh = one command buffer with three compute passes', 15, 'bold', anchor='middle')
    s.text(360, 60, 'timestamp query per pass (mask / merge / finalize)', 13, style='italic', anchor='middle')
    s.save('fig_gpu_passes')


def data_paths():
    s = Svg(1000, 430)
    rows = [('CPU greedy', BLUE, LBLUE, ['voxels (CPU)', 'greedy mesh (main thread)', 'BufferGeometry', 'upload to GPU', 'draw'], '≈4.1 MB up per edit; main thread blocked ~100 ms'),
            ('GPU + readback', RED, LRED, ['dirty words up', 'compute passes', 'copy vertices down', 'BufferGeometry', 'upload again'], '≈3.2 MB down and ≈3.2 MB up per edit'),
            ('GPU direct', GREEN, LGREEN, ['dirty words up', 'compute passes', 'buffers owned by Three.js', 'drawIndirect', '(nothing comes back)'], '34.8 KB up per edit; only 32 B of counters read')]
    for r, (name, c, lc, steps, note) in enumerate(rows):
        y = 40 + r * 130
        s.text(20, y + 32, name, 16, 'bold', 'start', c)
        for i, st in enumerate(steps):
            x = 170 + i * 162
            s.rect(x, y + 8, 145, 44, lc, c, 1.4, 5)
            s.text(x + 72, y + 35, st, 12)
            if i:
                s.line(x - 17, y + 30, x, y + 30, c)
        s.text(170, y + 80, note, 13, anchor='start', style='italic', color=c)
    s.save('fig_data_paths')


def borders():
    s = Svg(1000, 400)
    c = 22
    for k in range(6):
        for r in range(6):
            fill = '#9ad29a' if (k + r) % 3 else '#cfe8cf'
            s.rect(80 + k * c, 80 + r * c, c, c, fill, '#888', 0.7, 0)
            fill2 = '#7fb3e6' if (k * 2 + r) % 4 else '#cfe0f3'
            s.rect(80 + (6 + k) * c, 80 + r * c, c, c, fill2, '#888', 0.7, 0)
    s.add(f'<line x1="{80+6*c}" y1="60" x2="{80+6*c}" y2="{80+6*c+20}" stroke="#b23a3a" stroke-width="3"/>')
    s.text(80 + 3 * c, 70, 'chunk A (x = 0…95)', 13, 'bold')
    s.text(80 + 9 * c, 70, 'chunk B (x = 96…)', 13, 'bold')
    s.text(80 + 6 * c, 250, 'shared border: a face here is hidden', 12, color=RED)
    s.text(80 + 6 * c, 268, 'if the voxel on the other side is solid', 12, color=RED)
    s.box(430, 60, 250, 130, 'Border planes for chunk A', ['plane 0 (+X): layer x = 0 of B', 'plane 1 (−X), 2 (+Y), 3 (−Y),', '4 (+Z), 5 (−Z): other neighbours', '288 words each, (u, v) order', '= same indexing as the masks'], LGREEN, GREEN, size=12)
    s.box(720, 60, 250, 130, 'Mask pass reads', ['inside chunk → voxel buffer', 'outside chunk → border plane', 'no neighbour → air', '(edge of the world)'], LRED, RED, size=12)
    s.line(366, 125, 430, 125)
    s.line(680, 125, 720, 125)
    s.text(600, 260, '2×2 terrain: 205,361 quads without neighbours → 204,826 with them (535 hidden border faces removed)', 13, 'bold')
    s.text(600, 290, 'An edit on a border voxel also marks the neighbour dirty; dirty chunks are remeshed one per frame.', 13)
    s.save('fig_borders')


def sdlc():
    s = Svg(1000, 230)
    phases = [('Phase 1', 'Single-chunk renderer', 'CPU greedy baseline'), ('Phase 2', 'GPU mesher', 'WGSL 3 passes + readback'),
              ('Phase 3', 'Zero-copy drawing', 'shared device, drawIndirect'), ('Phase 4', 'Dynamic terrain', 'editing, dirty ranges, DDA'),
              ('Phase 5', 'Bit-run + multi-chunk', 'neighbour planes, sweep, A/B')]
    for i, (p, t, d) in enumerate(phases):
        x = 15 + i * 197
        s.rect(x, 50, 180, 120, [LBLUE, LRED, LGREEN, LORANGE, LPURPLE][i], [BLUE, RED, GREEN, ORANGE, PURPLE][i], 1.5, 8)
        s.text(x + 90, 80, p, 15, 'bold')
        s.text(x + 90, 108, t, 13, 'bold')
        s.text(x + 90, 130, d, 12)
        if i:
            s.line(x - 17, 110, x, 110)
    s.text(500, 30, 'Incremental development: each phase was benchmarked before the next began', 15, 'bold')
    s.text(500, 205, 'Correctness gate between phases: GPU output must match the CPU mesher quad for quad', 13, style='italic')
    s.save('fig_phases')


if __name__ == '__main__':
    for f in (architecture, use_case, flow, sequence, bit_layout, greedy, gpu_passes, data_paths, borders, sdlc):
        f()
    print('ok', sorted(os.listdir(OUT)))
