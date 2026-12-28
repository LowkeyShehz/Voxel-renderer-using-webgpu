// Final (100% completion) presentation for the GPU-accelerated voxel rendering project.
// All numbers: IJESTM paper / committed benchmark exports (benchmarks/phase4, phase5).
const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');
const { applyTheme } = require(process.env.SKILL + '/scripts/apply_theme.js');

const IMG = path.join(__dirname, 'img');
const SHOT = path.join(__dirname, 'shots');
const THEME = {
  name: 'Voxel Engine',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '111827', lt1: 'FFFFFF', dk2: '1F2A44', lt2: 'F1F3F6',
    accent1: '2E86C1', accent2: 'D9433A', accent3: '1E9E64', accent4: '8E44AD', accent5: 'C08A08', accent6: '5D6D7E',
    hlink: '2E86C1', folHlink: '8E44AD',
  },
};
// hex for options that need it, and light tints for card fills
const HEX = { cpu: '2E86C1', gpu: 'D9433A', zc: '1E9E64', ui: '8E44AD', bench: 'C08A08', grey: '5D6D7E', ink: '111827', navy: '1F2A44', muted: '6B7280', grid: 'E5E7EB' };
const TINT = { cpu: 'E4F0F9', gpu: 'FBE7E5', zc: 'E2F4EA', ui: 'F2E7F7', bench: 'F8EFD8', grey: 'F1F3F6' };

const pres = new pptxgen();
pres.layout = 'LAYOUT_16x9'; // 10 x 5.625 in
pres.author = 'Faqqih Mohammed Shehzan, Abdul Waris';
pres.title = 'GPU-Accelerated Voxel Rendering — Final Review';
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;
const COL = { cpu: C.accent1, gpu: C.accent2, zc: C.accent3, ui: C.accent4, bench: C.accent5, grey: C.accent6 };

const FOOT = 'GPU-Accelerated Voxel Rendering · Final Review · Dept. of CSE, AITM Bhatkal';
pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: 'FFFFFF' },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.5, y: 0.28, w: 8.2, h: 0.7, fontFace: 'Cambria', fontSize: 28, bold: true, color: C.text1, align: 'left', valign: 'middle', margin: 0 }, text: '' } },
    { text: { text: FOOT, options: { x: 0.5, y: 5.2, w: 7, h: 0.25, fontFace: 'Calibri', fontSize: 9, color: C.accent6, margin: 0 } } },
  ],
  slideNumber: { x: 9.0, y: 5.2, w: 0.5, h: 0.25, fontFace: 'Calibri', fontSize: 9, color: C.accent6, align: 'right' },
});
pres.defineSlideMaster({
  title: 'DIVIDER',
  background: { color: HEX.navy },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.7, y: 2.0, w: 6.2, h: 0.9, fontFace: 'Cambria', fontSize: 36, bold: true, color: C.background1, align: 'left', valign: 'middle', margin: 0 }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 0.7, y: 2.95, w: 6.2, h: 0.9, fontFace: 'Calibri', fontSize: 16, color: 'CBD5E1', align: 'left', valign: 'top', margin: 0 }, text: '' } },
  ],
});
pres.defineSlideMaster({ title: 'BLANK', background: { color: 'FFFFFF' }, objects: [] });

// ---------------------------------------------------------------- helpers
const iconCache = {};
async function iconPng(name, color = 'FFFFFF') {
  const key = name + color;
  if (!iconCache[key]) {
    const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(fa[name], { color: '#' + color, size: 256 }));
    iconCache[key] = 'image/png;base64,' + (await sharp(Buffer.from(svg)).resize(256, 256).png().toBuffer()).toString('base64');
  }
  return iconCache[key];
}
async function badge(slide, name, key) {
  slide.addShape(pres.shapes.OVAL, { x: 9.0, y: 0.3, w: 0.62, h: 0.62, fill: { color: COL[key] }, line: { color: COL[key] }, objectName: 'icon circle' });
  slide.addImage({ data: await iconPng(name), x: 9.15, y: 0.45, w: 0.32, h: 0.32, objectName: 'icon' });
}
function pngSize(file) { const b = fs.readFileSync(file); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }
// image fitted into a box, centred; optional thin border
function pic(slide, file, x, y, w, h, { border = true, alt = '' } = {}) {
  const { w: iw, h: ih } = file.endsWith('.png') ? pngSize(file) : { w: 1, h: 1 };
  let W = w, H = (w * ih) / iw;
  if (H > h) { H = h; W = (h * iw) / ih; }
  const X = x + (w - W) / 2, Y = y + (h - H) / 2;
  slide.addImage({ path: file, x: X, y: Y, w: W, h: H, altText: alt, objectName: alt || path.basename(file),
    ...(border ? { line: { color: 'D1D5DB', width: 0.75 } } : {}) });
  return { X, Y, W, H };
}
function card(slide, x, y, w, h, key, title, body, { titleSize = 15, bodySize = 13, tag } = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: TINT[key] }, line: { color: COL[key], width: 1.25 }, objectName: 'card ' + title });
  if (tag) slide.addText(tag, { x: x + 0.18, y: y + 0.12, w: w - 0.36, h: 0.22, fontSize: 9, bold: true, color: COL[key], margin: 0, isTextBox: true, charSpacing: 1 });
  slide.addText(title, { x: x + 0.18, y: y + (tag ? 0.34 : 0.14), w: w - 0.36, h: 0.36, fontSize: titleSize, bold: true, color: COL[key], margin: 0, valign: 'top', isTextBox: true });
  if (body) slide.addText(body, { x: x + 0.18, y: y + (tag ? 0.72 : 0.52), w: w - 0.36, h: h - (tag ? 0.84 : 0.64), fontSize: bodySize, color: C.text1, margin: 0, valign: 'top', isTextBox: true, paraSpaceAfter: 4 });
}
function stat(slide, x, y, w, h, value, label, key, { valueSize = 30 } = {}) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: TINT[key] }, line: { color: COL[key], width: 1.25 }, objectName: 'stat ' + value });
  slide.addText(value, { x: x + 0.18, y: y + 0.1, w: w - 0.36, h: h * 0.5, fontFace: 'Cambria', fontSize: valueSize, bold: true, color: COL[key], margin: 0, valign: 'middle', isTextBox: true });
  slide.addText(label, { x: x + 0.18, y: y + h * 0.55, w: w - 0.36, h: h * 0.42, fontSize: 12, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
}
const note = (slide, text, y = 4.85) => slide.addText(text, { x: 0.5, y, w: 9, h: 0.3, fontSize: 10, italic: true, color: C.accent6, margin: 0, isTextBox: true });
const caption = (slide, text, x, y, w) => slide.addText(text, { x, y, w, h: 0.26, fontSize: 10.5, color: C.accent6, align: 'center', margin: 0, isTextBox: true });
const bulletList = (items, size = 14) => items.map((t, i) => {
  const parts = t.split('**').map((p, j) => ({ p, bold: j % 2 === 1 })).filter((x) => x.p.length);
  return parts.map(({ p, bold }, j) => ({ text: p, options: { bold, bullet: j === 0 ? { indent: 14 } : undefined, breakLine: j === parts.length - 1 && i < items.length - 1, fontSize: size, paraSpaceAfter: 6 } }));
}).flat();
// rich text with **bold** for one paragraph
const rich = (t, extra = {}) => t.split('**').map((p, j) => ({ text: p, options: { bold: j % 2 === 1, ...extra } }));
function table(slide, rows, x, y, w, colW, { size = 12, headFill = HEX.navy, boldRow = [], align = [] } = {}) {
  const data = rows.map((r, i) => r.map((c, j) => ({ text: String(c), options: {
    bold: i === 0 || boldRow.includes(i), color: i === 0 ? 'FFFFFF' : HEX.ink, fill: { color: i === 0 ? headFill : (i % 2 ? 'FFFFFF' : 'F7F8FA') },
    align: align[j] || 'left', fontSize: size, valign: 'middle', margin: [0.04, 0.08, 0.04, 0.08] } })));
  slide.addTable(data, { x, y, w, colW, border: { type: 'solid', pt: 0.75, color: 'D1D5DB' }, autoPage: false });
}
const chartBase = (extra) => ({
  catAxisLabelColor: '374151', valAxisLabelColor: '374151', catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt', catAxisLabelFontSize: 11, valAxisLabelFontSize: 10,
  valGridLine: { color: HEX.grid, size: 0.75 }, catGridLine: { style: 'none' }, dataLabelFontFace: '+mn-lt', dataLabelFontSize: 11, dataLabelColor: '111827',
  titleFontFace: '+mn-lt', titleFontSize: 13, titleColor: '374151', legendFontFace: '+mn-lt', legendFontSize: 11, ...extra,
});

let section = '';
function slide(master, sec, title) {
  if (sec !== section) { pres.addSection({ title: sec }); section = sec; }
  const s = pres.addSlide({ masterName: master, sectionTitle: sec });
  if (title) s.addText(title, { placeholder: 'title' });
  return s;
}

(async () => {
  // ================================================================= 1 TITLE
  {
    const s = slide('BLANK', 'Introduction');
    s.background = { color: 'FBF7FD' };
    pic(s, path.join(IMG, 'cubes.png'), 6.25, 0, 3.75, 5.625, { border: false, alt: 'Voxel cube illustration' });
    s.addImage({ path: path.join(IMG, 'aitm.jpg'), x: 0.5, y: 0.3, w: 0.8, h: 0.8 * 183 / 127, altText: 'AITM logo', objectName: 'AITM logo' });
    s.addText([
      { text: 'Department of Computer Science & Engineering', options: { breakLine: true, fontSize: 13 } },
      { text: 'Anjuman Institute of Technology and Management, Bhatkal', options: { breakLine: true, fontSize: 13 } },
      { text: 'Visvesvaraya Technological University (VTU)', options: { bold: true, fontSize: 11 } },
    ], { x: 1.45, y: 0.4, w: 4.7, h: 0.95, fontFace: 'Times New Roman', color: C.text1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    s.addText('Final Review · Project Completion (100%)', { x: 0.5, y: 1.75, w: 5.6, h: 0.3, fontSize: 12, bold: true, color: C.accent4, margin: 0, isTextBox: true, charSpacing: 1 });
    s.addText('GPU-Accelerated Greedy Meshing for Real-Time Voxel Rendering on the Web', { x: 0.5, y: 2.1, w: 5.6, h: 1.15, fontFace: 'Cambria', fontSize: 21, bold: true, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    s.addText('Bit-run merging · zero-copy drawing · neighbour-aware chunks with WebGPU', { x: 0.5, y: 3.35, w: 5.6, h: 0.3, fontSize: 13, italic: true, color: C.accent6, margin: 0, isTextBox: true });
    s.addText([
      { text: 'By:', options: { bold: true, breakLine: true } },
      { text: 'Abdul Waris (2AB23CS005)', options: { breakLine: true } },
      { text: 'Faqqih Mohammed Shehzan (2AB23CS023)' },
    ], { x: 0.5, y: 4.0, w: 3.0, h: 0.95, fontSize: 11.5, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    s.addText([
      { text: 'Under the Guidance of', options: { bold: true, breakLine: true } },
      { text: 'Mr. Sarfraz Mirzanaik', options: { breakLine: true } },
      { text: 'Assistant Professor, Dept. of CSE, AITM' },
    ], { x: 3.6, y: 4.0, w: 2.6, h: 0.95, fontSize: 11.5, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    s.addNotes('Good morning. This is our final review: the project is complete. We built a voxel engine that runs in the browser and moves greedy meshing onto the GPU with WebGPU. Since the last review we finished Phase 5 — a faster merge pass, multi-chunk worlds, the full benchmark suite — and published the results in IJESTM.');
  }

  // ================================================================= 2 AT A GLANCE
  {
    const s = slide('CONTENT', 'Introduction', 'The project at a glance');
    await badge(s, 'FaBullseye', 'ui');
    card(s, 0.5, 1.2, 2.85, 2.0, 'cpu', 'Problem', 'CPU greedy meshing blocks the main thread for 100–120 ms per chunk, so every terrain edit is a visible stutter and re-uploads ~4 MB of geometry.', { bodySize: 12.5 });
    card(s, 3.575, 1.2, 2.85, 2.0, 'gpu', 'What we built', 'A browser voxel engine whose greedy mesher runs in three WebGPU compute passes and draws straight from GPU memory (zero-copy).', { bodySize: 12.5 });
    card(s, 6.65, 1.2, 2.85, 2.0, 'zc', 'Outcome', 'Same mesh as the CPU, quad for quad — 34× faster remesh, zero stutters during edits, and kilobytes instead of megabytes per edit.', { bodySize: 12.5 });
    stat(s, 0.5, 3.45, 2.12, 1.2, '34×', 'faster full-chunk remesh (3.48 vs 118.56 ms)', 'zc', { valueSize: 26 });
    stat(s, 2.79, 3.45, 2.12, 1.2, '0', 'stutters in 40 explosions (CPU: 39–40)', 'zc', { valueSize: 26 });
    stat(s, 5.08, 3.45, 2.12, 1.2, '34.8 KB', 'uploaded per edit (CPU: 4.1 MB)', 'zc', { valueSize: 26 });
    stat(s, 7.37, 3.45, 2.13, 1.2, '2.8×', 'faster merge pass with bit-run merging', 'gpu', { valueSize: 26 });
    note(s, 'Measured on an AMD Radeon RX 5600 XT, 1920×999 at 60 Hz. Every number in this deck comes from an exported benchmark file.');
    s.addNotes('In one slide: the problem, what we built, and the outcome. The four numbers are the headline results that the rest of the deck proves.');
  }

  // ================================================================= 3 OBJECTIVES
  {
    const s = slide('CONTENT', 'Introduction', 'Objectives — all five achieved');
    await badge(s, 'FaCheckCircle', 'zc');
    const rows = [
      ['O1', 'Greedy meshing entirely in WebGPU compute shaders, same mesh as CPU', 'Quad-for-quad identical on 10 test chunks and 2×2 worlds'],
      ['O2', 'Transfer only minimal voxel occupancy data', 'Dirty word ranges: 34.8 KB per explosion instead of 4.1 MB'],
      ['O3', 'Render from the GPU buffer, no CPU round trip', 'drawIndirect on Three.js buffers; only 32 B of counters read'],
      ['O4', 'Stable frame times during terrain edits', 'Every frame 16.7 ms during 40 explosions, up to 16 chunks'],
      ['O5', 'Benchmark GPU vs CPU under the same edits', 'Full remesh, edit, sweep and merge A/B benchmarks with JSON export'],
    ];
    const y0 = 1.2, rh = 0.68;
    rows.forEach(([id, obj, ev], i) => {
      const y = y0 + i * (rh + 0.08);
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y, w: 9, h: rh, rectRadius: 0.06, fill: { color: i % 2 ? 'FFFFFF' : 'F7F8FA' }, line: { color: 'E5E7EB', width: 0.75 }, objectName: 'objective row ' + id });
      s.addShape(pres.shapes.OVAL, { x: 0.65, y: y + 0.12, w: 0.44, h: 0.44, fill: { color: C.accent3 }, line: { color: C.accent3 }, objectName: 'objective id' });
      s.addText(id, { x: 0.65, y: y + 0.12, w: 0.44, h: 0.44, fontSize: 12, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
      s.addText(obj, { x: 1.25, y, w: 4.0, h: rh, fontSize: 13, bold: true, color: C.text1, valign: 'middle', margin: 0, isTextBox: true });
      s.addText(ev, { x: 5.4, y, w: 3.55, h: rh, fontSize: 12.5, color: C.text1, valign: 'middle', margin: 0, isTextBox: true });
    });
    for (let i = 0; i < 5; i++) s.addImage({ data: await iconPng('FaCheck', HEX.zc), x: 9.07, y: y0 + i * (rh + 0.08) + 0.2, w: 0.28, h: 0.28, objectName: 'achieved' });
    s.addNotes('These are the five objectives from the approved proposal. Each one is met, and the right column is the evidence we will show later.');
  }

  // ================================================================= 4 GAPS
  {
    const s = slide('CONTENT', 'Introduction', 'Research gaps addressed');
    await badge(s, 'FaBook', 'ui');
    const gaps = [
      ['G1', 'CPU carries the whole meshing workload; live updates are slow', 'Meshing moved to 3 WGSL passes: 3.48 ms vs 118.56 ms', 'gpu'],
      ['G2', 'Geometry moves back and forth between CPU and GPU', 'Zero-copy drawIndirect; 34.8 KB up, nothing down', 'zc'],
      ['G3', 'Web apps rarely use GPU compute for non-visual work', 'Mesh generation itself runs as WebGPU compute', 'ui'],
      ['G4', 'Live edits to large voxel worlds drop frames', '16.7 ms frames on worlds up to 4×4 chunks', 'cpu'],
    ];
    gaps.forEach(([id, gap, fix, key], i) => {
      const x = 0.5 + (i % 2) * 4.6, y = 1.2 + Math.floor(i / 2) * 1.85;
      card(s, x, y, 4.4, 1.7, key, id + ' — gap', gap, { bodySize: 13 });
      s.addText(rich('**Our answer:** ' + fix, { fontSize: 12.5, color: HEX.ink }), { x: x + 0.18, y: y + 1.12, w: 4.04, h: 0.45, margin: 0, valign: 'top', isTextBox: true });
    });
    note(s, 'From the literature survey of 12 papers (Aokana, GigaVoxels DP, FusionRender, RenderCore, GPU SVDAG editing, Dynamic Mesh Processing on the GPU, …).');
    s.addNotes('In the first review we identified about 15 gaps and chose four. Each card shows the gap and the measured answer.');
  }

  // ================================================================= 5 ARCHITECTURE
  {
    const s = slide('CONTENT', 'System', 'Final system architecture');
    await badge(s, 'FaProjectDiagram', 'grey');
    pic(s, path.join(IMG, 'fig_architecture.png'), 0.5, 1.05, 9, 3.75, { border: false, alt: 'Final system architecture diagram' });
    note(s, 'One GPUDevice is shared by the mesher and Three.js. The ChunkManager, planned at the last review, is now complete.', 4.85);
    s.addNotes('Compared with the last review, the ChunkManager is no longer a dashed box: worlds of up to 6×6 chunks work. The UI, the editor and all benchmarks go through one MeshController, so they measure exactly the same code path.');
  }

  // ================================================================= 6 PHASES
  {
    const s = slide('CONTENT', 'System', 'Project modules — all complete');
    await badge(s, 'FaFlagCheckered', 'zc');
    const mods = [
      ['01', 'Voxel data layer', 'Bit-packed 96³ chunks (108 KB), dirty word ranges, terrain generator.', 'zc'],
      ['02', 'GPU greedy meshing', 'WGSL mask → merge → finalize passes, identical to the CPU mesh.', 'gpu'],
      ['03', 'Zero-copy rendering', 'Shared GPUDevice; Three.js buffers drawn with drawIndirect.', 'zc'],
      ['04', 'Dynamic terrain', 'DDA ray picking, blocks, explosions, partial remeshing.', 'ui'],
      ['05', 'Multi-chunk & benchmarking', 'Bit-run merge, neighbour planes, sweep, A/B, memory fixes.', 'bench'],
    ];
    mods.forEach(([n, t, d, key], i) => {
      const w = 1.7, x = 0.5 + i * (w + 0.125), y = 1.25;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 2.9, rectRadius: 0.1, fill: { color: 'FFFFFF' }, line: { color: COL[key], width: 1.25 }, shadow: { type: 'outer', blur: 4, offset: 1.5, angle: 90, opacity: 0.18, color: '000000' }, objectName: 'module ' + n });
      s.addShape(pres.shapes.OVAL, { x: x + 0.15, y: y + 0.18, w: 0.5, h: 0.5, fill: { color: 'FFFFFF' }, line: { color: COL[key], width: 1.5 }, objectName: 'module number' });
      s.addText(n, { x: x + 0.15, y: y + 0.18, w: 0.5, h: 0.5, fontSize: 12, bold: true, color: COL[key], align: 'center', valign: 'middle', margin: 0, isTextBox: true });
      s.addText('COMPLETE', { x: x + 0.7, y: y + 0.3, w: w - 0.82, h: 0.25, fontSize: 9, bold: true, color: C.accent3, align: 'right', margin: 0, isTextBox: true });
      s.addText(t, { x: x + 0.15, y: y + 0.85, w: w - 0.3, h: 0.7, fontFace: 'Cambria', fontSize: 14, bold: true, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
      s.addText(d, { x: x + 0.15, y: y + 1.6, w: w - 0.3, h: 1.2, fontSize: 11.5, color: C.text1, valign: 'top', margin: 0, isTextBox: true });
    });
    s.addText(rich('**Last review:** 01–02 complete, 03 partial, 04–05 next.   **Now:** all five complete, tested and benchmarked on the RX 5600 XT.', { fontSize: 13, color: HEX.ink }), { x: 0.5, y: 4.35, w: 9, h: 0.4, margin: 0, isTextBox: true });
    s.addNotes('At the last review modules 3 was partial and 4 and 5 were next. All five are now complete.');
  }

  // ================================================================= 7 PIPELINE
  {
    const s = slide('CONTENT', 'System', 'GPU pipeline: three compute passes');
    await badge(s, 'FaBolt', 'gpu');
    const passes = [
      ['PASS 1', 'mask', 'One thread per voxel sets a bit in the slice mask of every exposed face (atomic OR). Neighbour chunks are read from border planes.', '884,736 threads', '0.03 ms'],
      ['PASS 2', 'bit-run merge', 'One thread per slice merges whole 32-bit words into quads in workgroup memory; each quad reserves 6 vertices with one atomic add.', '576 slices · 72 workgroups', '2.23 ms'],
      ['PASS 3', 'finalize', 'One thread clamps the vertex count to the buffer capacity and records overflow, so the buffer can grow and remesh.', '1 thread', '0.003 ms'],
    ];
    passes.forEach(([tag, t, d, thr, ms], i) => {
      const x = 0.5 + i * 3.1, w = 2.8;
      card(s, x, 1.2, w, 2.75, 'gpu', t, d, { tag, titleSize: 18, bodySize: 12 });
      s.addText(thr, { x: x + 0.18, y: 3.2, w: w - 0.36, h: 0.3, fontSize: 13, bold: true, color: C.accent2, margin: 0, isTextBox: true });
      s.addText('GPU time: ' + ms, { x: x + 0.18, y: 3.5, w: w - 0.36, h: 0.3, fontSize: 12, color: C.accent6, margin: 0, isTextBox: true });
      if (i < 2) s.addShape(pres.shapes.LINE, { x: x + w + 0.03, y: 2.55, w: 0.24, h: 0, line: { color: HEX.grey, width: 1.5, endArrowType: 'triangle' }, objectName: 'arrow' });
    });
    s.addText(rich('**Then vs now:** the merge pass took 13.85 ms of a 13.9 ms remesh during edits (99.7%). The bit-run merge brings it to 2.23 ms timed on its own (legacy 6.30 ms in the same session).', { fontSize: 13, color: HEX.ink }), { x: 0.5, y: 4.15, w: 9, h: 0.6, margin: 0, isTextBox: true, valign: 'top' });
    s.addNotes('The last review ended with the merge pass as the bottleneck. Phase 5 rewrote it; the next slide explains how.');
  }

  // ================================================================= 8 PHASE 5 DIVIDER
  {
    const s = slide('DIVIDER', 'Phase 5', 'Phase 5: what is new');
    s.addText('Bit-run merging, multi-chunk worlds, the full benchmark suite, and the bugs we found on the way', { placeholder: 'body' });
    pic(s, path.join(SHOT, 'crop_normal_3x3.png'), 6.9, 1.4, 2.8, 2.8, { border: false, alt: '3x3 world render' });
    s.addNotes('Phase 5 was the remaining 40% of the project at the last review.');
  }

  // ================================================================= 9 PHASE 5 OVERVIEW
  {
    const s = slide('CONTENT', 'Phase 5', 'Phase 5 deliverables');
    await badge(s, 'FaLayerGroup', 'bench');
    const items = [
      ['FaBolt', 'gpu', 'Bit-run merge pass', 'Scans rows as 32-bit words (trailing-zero counts, AND tests). 2.8× faster merge, same quads.'],
      ['FaThLarge', 'zc', 'Multi-chunk world', 'ChunkManager up to 6×6 chunks; faces between chunks culled with packed neighbour planes.'],
      ['FaTachometerAlt', 'bench', 'Benchmark suite', 'World-size sweep, alternating merge A/B, mesh/memory export, JSON → tables script.'],
      ['FaCheckDouble', 'cpu', 'Proof of correctness', '14 automated tests incl. the 10 paper cases; in-app GPU-vs-CPU quad-set check.'],
      ['FaBug', 'ui', 'Memory leaks fixed', 'Sweeps crashed at 4×4 (6.5 GB). Two leaks found and fixed; now peaks at ~610 MB.'],
      ['FaFileAlt', 'grey', 'Paper and report', 'IJESTM paper and a 70-page project report with every benchmark export.'],
    ];
    for (let i = 0; i < items.length; i++) {
      const [ic, key, t, d] = items[i];
      const x = 0.5 + (i % 2) * 4.6, y = 1.15 + Math.floor(i / 2) * 1.22;
      s.addShape(pres.shapes.OVAL, { x, y: y + 0.05, w: 0.55, h: 0.55, fill: { color: COL[key] }, line: { color: COL[key] }, objectName: 'icon circle' });
      s.addImage({ data: await iconPng(ic), x: x + 0.14, y: y + 0.19, w: 0.27, h: 0.27, objectName: 'icon ' + t });
      s.addText(t, { x: x + 0.7, y, w: 3.7, h: 0.32, fontSize: 15, bold: true, color: COL[key], margin: 0, isTextBox: true });
      s.addText(d, { x: x + 0.7, y: y + 0.33, w: 3.7, h: 0.75, fontSize: 12.5, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    }
    s.addNotes('Six deliverables. The next three slides explain the first three; the proofs and results come after.');
  }

  // ================================================================= 10 BIT-RUN
  {
    const s = slide('CONTENT', 'Phase 5', 'Bit-run merge: 32 cells at a time');
    await badge(s, 'FaBolt', 'gpu');
    // row illustration: 3 words, cells
    s.addText('One mask row = 96 cells = exactly 3 words', { x: 0.5, y: 1.1, w: 5, h: 0.3, fontSize: 12, color: C.accent6, margin: 0, isTextBox: true });
    const bits = '0001111111000000111000000000000011111111111111111110000000001100'.split('');
    const cw = 0.155;
    bits.slice(0, 32).forEach((b, k) => s.addShape(pres.shapes.RECTANGLE, { x: 0.5 + k * cw, y: 1.45, w: cw, h: 0.3, fill: { color: b === '1' ? (k >= 3 && k < 10 ? HEX.gpu : '9CC3E6') : 'FFFFFF' }, line: { color: 'B0B7C3', width: 0.5 }, objectName: 'bit' }));
    s.addText('ctz → first set cell u = 3        run length w = 7        clear bits, emit quad', { x: 0.5, y: 1.82, w: 5.0, h: 0.28, fontSize: 11, italic: true, color: C.accent2, margin: 0, isTextBox: true });
    s.addText(bulletList([
      '**Start:** trailing-zero count of the row word gives the first exposed cell',
      '**Width:** run of set bits from there, continuing into the next word',
      '**Height:** grow down while the row below contains the whole run — one AND per word',
      '**Emit:** clear the quad\'s bits, reserve 6 vertices with one atomic add',
      '**Occupancy:** 8 slices per workgroup in workgroup memory (stride 289) → 72 workgroups instead of 6',
    ], 13), { x: 0.5, y: 2.2, w: 5.15, h: 2.55, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    // chart legacy vs bitrun
    s.addChart(pres.charts.BAR, [
      { name: 'Legacy merge', labels: ['Laptop NVIDIA', 'RX 5600 XT'], values: [2.82, 6.30] },
      { name: 'Bit-run merge', labels: ['Laptop NVIDIA', 'RX 5600 XT'], values: [1.25, 2.23] },
    ], chartBase({ x: 5.85, y: 1.05, w: 3.65, h: 3.05, barDir: 'col', chartColors: ['9CA3AF', HEX.gpu], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00',
      showTitle: true, title: 'Merge pass GPU time (ms, median of 55)', showLegend: true, legendPos: 'b', valAxisMinVal: 0, valAxisMaxVal: 7.5, valAxisMajorUnit: 1, valAxisLabelFormatCode: '0', barGapWidthPct: 60 }));
    s.addText(rich('**2.3× and 2.8× faster** with identical output; a repeat RX run gave 2.9×.', { fontSize: 12.5, color: HEX.ink }), { x: 5.85, y: 4.2, w: 3.65, h: 0.55, margin: 0, isTextBox: true, valign: 'top' });
    s.addNotes('The legacy pass copied the CPU loop cell by cell in one thread per slice, with only six workgroups busy. The bit-run pass keeps the same greedy rule but handles 32 cells per instruction. Both merges were timed alternately 55 times in one session so GPU clock changes affect both equally.');
  }

  // ================================================================= 11 MULTI-CHUNK
  {
    const s = slide('CONTENT', 'Phase 5', 'Multi-chunk worlds without seams');
    await badge(s, 'FaThLarge', 'zc');
    pic(s, path.join(IMG, 'fig_borders.png'), 0.5, 1.1, 5.6, 2.3, { border: false, alt: 'Neighbour border planes diagram' });
    s.addText(bulletList([
      '**ChunkManager:** N×N chunks (1×1 … 6×6), world coordinates, carving across borders',
      '**Border planes:** 6 × 288 words (6,912 B) from the neighbours, in the same layout as the masks',
      '**Edits on a border** mark the neighbour dirty; dirty chunks remesh one per frame',
    ], 12.5), { x: 0.5, y: 3.5, w: 5.6, h: 1.35, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    stat(s, 6.4, 1.1, 3.1, 1.15, '535', 'hidden border faces removed on 2×2 (204,826 vs 205,361 quads)', 'zc', { valueSize: 26 });
    stat(s, 6.4, 2.4, 3.1, 1.15, '36 chunks', '1.82 million quads meshed in 129 ms (GPU direct)', 'zc', { valueSize: 24 });
    stat(s, 6.4, 3.7, 3.1, 1.15, '5 quads', 'per chunk for a block spanning two chunks — no face on the shared plane', 'zc', { valueSize: 24 });
    s.addNotes('Meshing each chunk alone would draw thousands of faces between two solid chunks. The mask pass reads a neighbour through a border plane with the same indexing as an interior voxel, and the CPU mesher reads the neighbour directly, so both still agree exactly.');
  }

  // ================================================================= 12 BENCHMARK TOOLING
  {
    const s = slide('CONTENT', 'Phase 5', 'Benchmarks anyone can reproduce');
    await badge(s, 'FaTachometerAlt', 'bench');
    const items = [
      ['Benchmark ×20', 'Full remesh, median of 20 after 2 warm-up runs; exports times + GPU memory'],
      ['Edit benchmark', '40 seeded explosions (r = 24), every frame recorded'],
      ['Sweep', '1×1 … 4×4 worlds × 3 modes × 3 runs'],
      ['Merge A/B', 'Legacy vs bit-run alternately, 55 rounds'],
      ['Validity checks', 'Refuses hidden tabs; frame coverage must be ≥ 80%'],
    ];
    items.forEach(([t, d], i) => {
      const w = 1.7, x = 0.5 + i * (w + 0.125), y = 1.1;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 1.45, rectRadius: 0.08, fill: { color: TINT.bench }, line: { color: C.accent5, width: 1.25 }, objectName: 'benchmark ' + t });
      s.addText(t, { x: x + 0.12, y: y + 0.1, w: w - 0.24, h: 0.32, fontSize: 13.5, bold: true, color: C.accent5, margin: 0, isTextBox: true });
      s.addText(d, { x: x + 0.12, y: y + 0.45, w: w - 0.24, h: 0.95, fontSize: 11.5, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    });
    pic(s, path.join(SHOT, 't_sweep.png'), 0.5, 2.75, 9, 2.1, { alt: 'Sweep results panel in the app' });
    s.addText(rich('Live capture of the in-app sweep panel (1×1 and 2×2). **Export JSON → benchmarks-to-md → tables**: the paper and report tables come straight from these files.', { fontSize: 10.5, color: '6B7280' }), { x: 0.5, y: 4.88, w: 9, h: 0.28, margin: 0, isTextBox: true });
    s.addNotes('Every benchmark exports JSON with the browser and GPU recorded. Runs in a hidden tab are refused because browsers pause rendering there.');
  }

  // ================================================================= 13 DEMO DIVIDER
  {
    const s = slide('DIVIDER', 'Working system', 'The working system');
    s.addText('Screenshots captured from the running application on the RX 5600 XT', { placeholder: 'body' });
    pic(s, path.join(SHOT, 'c_after3.png'), 6.9, 1.3, 2.9, 2.9, { border: false, alt: 'Carved terrain' });
  }

  // ================================================================= 14 UI
  {
    const s = slide('CONTENT', 'Working system', 'The application');
    await badge(s, 'FaDesktop', 'ui');
    pic(s, path.join(SHOT, 'direct_bench_1x1.png'), 0.5, 1.1, 6.3, 3.55, { alt: 'Full application window in GPU Direct mode' });
    const callouts = [
      ['Mode', 'CPU greedy · GPU + readback · GPU direct (zero-copy)'],
      ['World', '1×1 to 6×6 chunks'],
      ['Live stats', 'total time, GPU time per pass, bytes moved, quads, GPU memory'],
      ['Tools', 'blocks, explosions (r 3–24), orbit / free-fly camera'],
      ['Frame readout', 'avg and worst frame, top right'],
    ];
    callouts.forEach(([t, d], i) => s.addText([{ text: t, options: { bold: true, color: HEX.ui, breakLine: true, fontSize: 13 } }, { text: d, options: { fontSize: 11.5, color: HEX.ink } }],
      { x: 7.0, y: 1.1 + i * 0.72, w: 2.5, h: 0.68, margin: 0, valign: 'top', isTextBox: true }));
    caption(s, 'GPU Direct after Benchmark ×20: 3.56 ms remesh, 2.30 ms GPU, 0 bytes read back', 0.5, 4.7, 6.3);
    s.addNotes('This is the real application. The left panel picks the mode and world size and shows the statistics of the last run.');
  }

  // ================================================================= 15 LIVE EDITING
  {
    const s = slide('CONTENT', 'Working system', 'Live terrain editing in zero-copy mode');
    await badge(s, 'FaMousePointer', 'ui');
    const shots = [['c_before.png', '1. Terrain meshed on the GPU', '50,112 quads'], ['c_hover.png', '2. Hover: DDA ray picks the voxel', 'radius-20 outline'], ['c_after1.png', '3. Click: crater carved', '50,107 quads'], ['c_after3.png', '4. Three more explosions', '49,980 quads']];
    shots.forEach(([f, t, q], i) => {
      const x = 0.5 + i * 2.28;
      pic(s, path.join(SHOT, f), x, 1.15, 2.13, 2.13, { alt: t });
      s.addText([{ text: t, options: { bold: true, breakLine: true, fontSize: 12 } }, { text: q, options: { fontSize: 11, color: HEX.muted } }], { x, y: 3.35, w: 2.13, h: 0.55, align: 'center', margin: 0, isTextBox: true, color: C.text1 });
    });
    s.addText(rich('Each edit uploads **only the changed words** and remeshes on the GPU; frames stayed at **16.7 ms** throughout. Picking walks the voxel grid, so it works although the mesh never exists on the CPU.', { fontSize: 13, color: HEX.ink }), { x: 0.5, y: 4.05, w: 9, h: 0.65, margin: 0, isTextBox: true, valign: 'top' });
    note(s, 'Faces coloured by direction (debug material) to show the caves; the normal view is flat-shaded green.', 4.85);
    s.addNotes('Four frames of one session: the hover outline shows the blast radius, and each click carves a crater immediately. The quad count changes with every edit.');
  }

  // ================================================================= 16 SCALE
  {
    const s = slide('CONTENT', 'Working system', 'Rendering at scale');
    await badge(s, 'FaCubes', 'zc');
    const items = [['crop_wire_close.png', 'Wireframe: the greedy quads of one chunk'], ['crop_normal_3x3.png', '3×3 world: 9 chunks, 446,399 quads'], ['crop_direct_6x6.png', '6×6 world: 36 chunks, 1.82 M quads']];
    items.forEach(([f, t], i) => {
      const x = 0.5 + i * 3.05;
      pic(s, path.join(SHOT, f), x, 1.2, 2.9, 2.6, { alt: t });
      caption(s, t, x, 3.88, 2.9);
    });
    s.addText(rich('All rendered in GPU direct mode at **16.7 ms** per frame. Memory grows linearly: **6 MiB per chunk** of vertex buffers, **216 MiB** for the 6×6 world.', { fontSize: 13, color: HEX.ink }), { x: 0.5, y: 4.3, w: 9, h: 0.5, margin: 0, isTextBox: true });
    s.addNotes('The wireframe shows the merged rectangles. The largest world has 36 chunks and 1.82 million quads, meshed in 129 ms.');
  }

  // ================================================================= 17 PROOFS DIVIDER
  {
    const s = slide('DIVIDER', 'Proofs & results', 'Proofs and results');
    s.addText('RQ1 correctness · RQ2 full remesh · RQ3 frames under edits · RQ4 merge pass and scaling', { placeholder: 'body' });
    pic(s, path.join(SHOT, 't_correct.png'), 6.9, 1.6, 2.8, 1.8, { border: false, alt: 'Correctness check' });
  }

  // ================================================================= 18 CORRECTNESS
  {
    const s = slide('CONTENT', 'Proofs & results', 'Proof 1: the GPU mesh equals the CPU mesh');
    await badge(s, 'FaCheckDouble', 'cpu');
    table(s, [
      ['Test case', 'Result'],
      ['Default terrain chunk', '50,112 quads ✓'],
      ['Empty / full chunk', '0 / 6 quads ✓'],
      ['Runs across bits 31/32 and 63/64', 'identical ✓'],
      ['40³ checkerboard (overflows buffer)', '192,000 quads ✓'],
      ['Random chunks, density 0.05–0.95', 'up to 232,354 ✓'],
      ['Terrain after 10 explosions', 'identical ✓'],
      ['Block spanning two chunks', '5 + 5 quads ✓'],
      ['2×2 terrain with neighbours', '204,826 quads ✓'],
    ], 0.5, 1.1, 4.9, [3.2, 1.7], { size: 11.5, headFill: HEX.cpu });
    s.addText('npm test: 14 / 14 pass (full quad sets, not just counts)', { x: 0.5, y: 4.55, w: 4.9, h: 0.3, fontSize: 12, bold: true, color: C.accent1, margin: 0, isTextBox: true });
    pic(s, path.join(SHOT, 't_correct.png'), 5.7, 1.1, 3.8, 2.55, { alt: 'In-app correctness check result' });
    caption(s, 'In-app check running the real WGSL shaders on the RX 5600 XT', 5.7, 3.7, 3.8);
    s.addText(rich('Both GPU merges return the **same quad set** as the CPU — corners in order, so a wrong or flipped quad would fail.', { fontSize: 12.5, color: HEX.ink }), { x: 5.7, y: 4.05, w: 3.8, h: 0.7, margin: 0, isTextBox: true, valign: 'top' });
    s.addNotes('RQ1. The unit tests compare complete sets of quads. The checkerboard also proves overflow is detected and the buffer grows. The in-app check reads the real GPU output back and compares.');
  }

  // ================================================================= 19 FULL REMESH
  {
    const s = slide('CONTENT', 'Proofs & results', 'Result: full-chunk meshing (final code)');
    await badge(s, 'FaChartBar', 'zc');
    s.addChart(pres.charts.BAR, [{ name: 'Median remesh (ms)', labels: ['CPU greedy', 'GPU + readback', 'GPU direct'], values: [118.56, 13.36, 3.48] }],
      chartBase({ x: 0.5, y: 1.05, w: 5.6, h: 3.6, barDir: 'col', chartColors: [HEX.cpu, HEX.gpu, HEX.zc], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00',
        showTitle: true, title: 'Median full-chunk remesh, 50,112 quads (ms)', showLegend: false, valAxisMinVal: 0, valAxisMaxVal: 140, barGapWidthPct: 55 }));
    stat(s, 6.4, 1.05, 3.1, 1.1, '34×', 'faster than the CPU (13.1× with the old merge)', 'zc', { valueSize: 28 });
    stat(s, 6.4, 2.3, 3.1, 1.1, '3.8×', 'faster than GPU + readback (13.36 ms)', 'zc', { valueSize: 28 });
    stat(s, 6.4, 3.55, 3.1, 1.1, '8.51 ms', 'for the readback alone — longer than the whole direct path', 'gpu', { valueSize: 26 });
    note(s, 'Median of 20 runs after 2 warm-up runs, same session (Brave/Chromium 155). CPU time excludes its geometry upload, so the real gap is larger.');
    s.addNotes('RQ2. With the bit-run merge the direct path remeshes a chunk in 3.48 ms. We quote speed-ups only against CPU times from the same session.');
  }

  // ================================================================= 20 FRAMES
  {
    const s = slide('CONTENT', 'Proofs & results', 'Result: smooth frames under edits');
    await badge(s, 'FaWaveSquare', 'zc');
    s.addChart(pres.charts.BAR, [{ name: 'Worst frame (ms)', labels: ['Idle', 'CPU greedy', 'GPU + readback', 'GPU direct'], values: [16.69, 116.7, 16.67, 16.67] }],
      chartBase({ x: 0.5, y: 1.05, w: 5.6, h: 3.6, barDir: 'col', chartColors: [HEX.grey, HEX.cpu, HEX.gpu, HEX.zc], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0',
        showTitle: true, title: 'Worst single frame during 40 explosions (ms)', showLegend: false, valAxisMinVal: 0, valAxisMaxVal: 140, barGapWidthPct: 55 }));
    stat(s, 6.4, 1.05, 3.1, 1.1, '39 / 40', 'CPU edits caused a visible stutter', 'cpu', { valueSize: 28 });
    stat(s, 6.4, 2.3, 3.1, 1.1, '0', 'stutters in either GPU mode — same as idle', 'zc', { valueSize: 28 });
    stat(s, 6.4, 3.55, 3.1, 1.1, '100%', 'frame coverage in every run (no paused rendering)', 'bench', { valueSize: 28 });
    note(s, 'Bit-run code, medians of 3 runs; 40 seeded explosions of radius 24, one every 250 ms. One frame at 60 Hz = 16.67 ms. Legacy run: CPU worst 150 ms, 40/40.');
    s.addNotes('RQ3. The CPU path stutters on almost every edit. Both GPU modes deliver every frame on time.');
  }

  // ================================================================= 21 EDIT COST
  {
    const s = slide('CONTENT', 'Proofs & results', 'Result: what each edit costs');
    await badge(s, 'FaExchangeAlt', 'zc');
    table(s, [
      ['Mode', 'Edit time', 'CPU → GPU', 'GPU → CPU', 'GPU compute'],
      ['CPU greedy', '103.2 ms', '3,943 KB', '0', 'n/a'],
      ['GPU + readback', '11.6 ms', '3,189 KB', '3,155 KB', '3.91 ms'],
      ['GPU direct', '4.9 ms', '34.8 KB', '0', '3.90 ms'],
    ], 0.5, 1.05, 9, [2.4, 1.6, 1.7, 1.7, 1.6], { size: 12.5, boldRow: [3], align: ['left', 'right', 'right', 'right', 'right'] });
    stat(s, 0.5, 2.3, 2.9, 1.0, '−58%', 'edit latency vs readback (4.9 vs 11.6 ms)', 'zc', { valueSize: 24 });
    stat(s, 3.55, 2.3, 2.9, 1.0, '~180×', 'less traffic than readback (35 KB vs 6.3 MB)', 'zc', { valueSize: 24 });
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 6.6, y: 2.3, w: 2.9, h: 1.0, rectRadius: 0.08, fill: { color: TINT.grey }, line: { color: C.accent6, width: 1.25 }, objectName: 'honest note' });
    s.addText(rich('**Honest note.** Readback is just as smooth at 60 Hz (it is asynchronous); zero-copy wins on latency and bandwidth.', { fontSize: 11.5, color: HEX.ink }), { x: 6.75, y: 2.35, w: 2.6, h: 0.9, margin: 0, isTextBox: true, valign: 'middle' });
    pic(s, path.join(SHOT, 't_editbench.png'), 0.5, 3.45, 9, 1.38, { alt: 'Edit benchmark table in the app' });
    caption(s, 'Live capture of the in-app edit benchmark: GPU direct 5.02 ms per edit, 35 KB, 0 hitches', 0.5, 4.86, 9);
    s.addNotes('Per edit the direct path moves 34.8 KB in one direction; readback moves over 3 MB each way and the CPU path rebuilds and uploads 4 MB.');
  }

  // ================================================================= 22 MERGE PROOF (live)
  {
    const s = slide('CONTENT', 'Proofs & results', 'Result: the merge pass A/B test');
    await badge(s, 'FaBalanceScale', 'gpu');
    s.addChart(pres.charts.BAR, [
      { name: 'Legacy (cell by cell)', labels: ['Laptop NVIDIA', 'RX 5600 XT', 'RX 5600 XT (repeat)'], values: [2.82, 6.30, 6.37] },
      { name: 'Bit-run (whole words)', labels: ['Laptop NVIDIA', 'RX 5600 XT', 'RX 5600 XT (repeat)'], values: [1.25, 2.23, 2.17] },
    ], chartBase({ x: 0.5, y: 1.05, w: 5.6, h: 3.6, barDir: 'col', chartColors: ['9CA3AF', HEX.gpu], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00',
      showTitle: true, title: 'Merge pass GPU time, median of 55 alternating rounds (ms)', showLegend: true, legendPos: 'b', valAxisMinVal: 0, valAxisMaxVal: 7.5, valAxisMajorUnit: 1, barGapWidthPct: 50 }));
    pic(s, path.join(SHOT, 't_mergeab.png'), 6.4, 1.1, 3.1, 1.4, { alt: 'Merge A/B result panel' });
    caption(s, 'Live capture: 6.43 vs 2.25 ms, 2.86×', 6.4, 2.55, 3.1);
    s.addText(bulletList([
      '**Same output:** 50,112 quads from both',
      '**Alternated** in one session so clock changes hit both equally',
      '**Limit left:** one thread per slice; the busiest slice holds 366 quads (17× average)',
    ], 12.5), { x: 6.4, y: 2.95, w: 3.1, h: 1.8, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    s.addNotes('RQ4 part one: 2.3× on the laptop, 2.8× and 2.9× on the RX 5600 XT. Changing the workgroup size barely mattered, so the remaining cost is the serial work inside the busiest slice.');
  }

  // ================================================================= 23 SCALING
  {
    const s = slide('CONTENT', 'Proofs & results', 'Result: scaling from 1 to 16 chunks');
    await badge(s, 'FaChartLine', 'bench');
    const labels = ['1×1', '2×2', '3×3', '4×4'];
    s.addChart(pres.charts.LINE, [
      { name: 'CPU greedy', labels, values: [120.6, 490.8, 1064.5, 1892.7] },
      { name: 'GPU + readback', labels, values: [16.7, 59.7, 126.7, 231.5] },
      { name: 'GPU direct', labels, values: [6.2, 17.3, 36.5, 61.6] },
    ], chartBase({ x: 0.5, y: 1.05, w: 5.4, h: 3.65, chartColors: [HEX.cpu, HEX.gpu, HEX.zc], lineSize: 2.5, lineDataSymbol: 'circle', lineDataSymbolSize: 7,
      showValue: true, dataLabelPosition: 't', dataLabelFormatCode: '0.0', dataLabelFontSize: 9, valAxisLogScaleBase: 10, valAxisMinVal: 1, valAxisMaxVal: 10000,
      showTitle: true, title: 'Initial meshing of the whole world (ms, log scale)', showLegend: true, legendPos: 'b' }));
    table(s, [['Grid', 'CPU worst frame', 'GPU direct worst'], ['1×1', '116.7 ms', '16.7 ms'], ['2×2', '500.0 ms', '16.7 ms'], ['3×3', '500.0 ms', '16.7 ms'], ['4×4', '483.3 ms', '16.7 ms']],
      6.15, 1.1, 3.35, [0.8, 1.3, 1.25], { size: 11.5, headFill: HEX.bench, align: ['left', 'right', 'right'] });
    s.addText(rich('**31× gap at 4×4.** On the 4×4 world the CPU never recovered between edits (median frame 125 ms); GPU direct moved 70–78 KB per edit vs 9–13 MB.', { fontSize: 12, color: HEX.ink }), { x: 6.15, y: 3.2, w: 3.35, h: 1.5, margin: 0, isTextBox: true, valign: 'top' });
    note(s, 'Sweep, bit-run merge, radius 24, medians of 3 runs, coverage 99.9–100.1%. 4×4 measured separately after the memory-leak fix.');
    s.addNotes('RQ4 part two: both paths grow linearly with chunks, about 120 ms per chunk on the CPU against 4–6 ms on the GPU. During edits the CPU worst frame reaches half a second; GPU direct stays at one display frame.');
  }

  // ================================================================= 24 MEMORY
  {
    const s = slide('CONTENT', 'Proofs & results', 'Result: memory per chunk');
    await badge(s, 'FaMemory', 'zc');
    s.addChart(pres.charts.BAR, [{ name: 'Zero-copy vertex buffers (MiB)', labels: ['1', '4', '9', '16', '25', '36'], values: [6, 24, 54, 96, 150, 216] }],
      chartBase({ x: 0.5, y: 1.05, w: 5.6, h: 3.6, barDir: 'col', chartColors: [HEX.zc], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0',
        showTitle: true, title: 'GPU vertex buffers vs number of chunks (MiB)', showLegend: false, valAxisMinVal: 0, valAxisMaxVal: 250, catAxisTitle: 'chunks', showCatAxisTitle: true, catAxisTitleFontSize: 11, catAxisTitleColor: '374151', barGapWidthPct: 45 }));
    stat(s, 6.4, 1.05, 3.1, 1.1, '6.0 MiB', 'vertex buffer per chunk (room for 65,536 quads)', 'zc', { valueSize: 26 });
    stat(s, 6.4, 2.3, 3.1, 1.1, '108 KB', 'voxel mirror per chunk; 0.64 MiB scratch shared', 'zc', { valueSize: 26 });
    stat(s, 6.4, 3.55, 3.1, 1.1, '26–73 MB', 'JS heap from 1 to 36 chunks — no CPU copy of vertices', 'cpu', { valueSize: 24 });
    note(s, 'Mesh-runs export: GPU direct, Generate Mesh at each world size; no chunk overflowed its buffer.');
    s.addNotes('Memory grows exactly linearly. The heap does not grow with chunk count because no CPU copy of the vertices is kept — that would have added 6 MiB per chunk.');
  }

  // ================================================================= 25 MEMORY LEAK
  {
    const s = slide('CONTENT', 'Proofs & results', 'Engineering challenge: the 4×4 crash');
    await badge(s, 'FaBug', 'ui');
    card(s, 0.5, 1.15, 2.85, 2.6, 'gpu', 'Symptom', 'Sweeps failed when they reached 4×4 with “Array buffer allocation failed”; then Generate Mesh failed too. The tab had grown to 6.5 GB.', { bodySize: 13.5 });
    card(s, 3.575, 1.15, 2.85, 2.6, 'bench', 'How we found it', 'Drove the app headless on the same GPU, measured memory one operation at a time, then took a heap snapshot to see what kept old meshes alive.', { bodySize: 13.5 });
    card(s, 6.65, 1.15, 2.85, 2.6, 'zc', 'Two fixes', 'Three.js r185 retained every replaced mesh → reuse one mesh per chunk. mappedAtCreation buffers leaked in Chromium 155 → upload with writeBuffer.', { bodySize: 13.5 });
    stat(s, 0.5, 3.95, 4.4, 0.85, '610 MB', 'renderer peak for a full 1×1 to 4×4 sweep (was 6.5 GB)', 'zc', { valueSize: 22 });
    stat(s, 5.1, 3.95, 4.4, 0.85, '+5 MB', 'added by 60 CPU remeshes (was +346 MB)', 'zc', { valueSize: 22 });
    s.addNotes('The hardest bug of Phase 5. Garbage collection freed nothing, so something still referenced the old meshes. The heap snapshot showed Three.js keeping every render object alive until its material is disposed. After the fixes the full sweep completes.');
  }

  // ================================================================= 26 COMPARISON
  {
    const s = slide('CONTENT', 'Proofs & results', 'Comparison with existing systems');
    await badge(s, 'FaBalanceScale', 'grey');
    table(s, [
      ['System', 'GPU mesh generation after edits', 'Runs in a browser', 'No geometry round trip'],
      ['Aokana (2025)', 'No mesh (ray-cast SVDAG)', 'No', 'Yes'],
      ['GPU SVDAG editing (2024)', 'No mesh (ray-cast)', 'No', 'Yes'],
      ['FusionRender (2024)', 'No', 'Yes', 'Reduces draw traffic'],
      ['RenderCore (2024)', 'No', 'Yes', 'No'],
      ['CPU greedy meshing', 'CPU, 100–120 ms', 'Yes', 'No (~4 MB per edit)'],
      ['This work', 'Yes — identical to CPU', 'Yes', 'Yes (drawIndirect)'],
    ], 0.5, 1.2, 9, [2.4, 2.6, 1.7, 2.3], { size: 14, boldRow: [6] });
    note(s, 'Other systems compared on their published descriptions; not benchmarked by us. CPU greedy and this work measured on the same machine.', 4.6);
    s.addNotes('No other system we reviewed regenerates a triangle mesh on the GPU after edits inside a browser and draws it without a round trip.');
  }

  // ================================================================= 27 DELIVERABLES
  {
    const s = slide('CONTENT', 'Conclusion', 'Publication and deliverables');
    await badge(s, 'FaFileAlt', 'grey');
    card(s, 0.5, 1.15, 4.4, 1.75, 'ui', 'Research paper — IJESTM', '“GPU-Accelerated Greedy Meshing for Real-Time Voxel Rendering on the Web: Bit-Run Merging, Zero-Copy Drawing and Neighbour-Aware Chunks with WebGPU”', { bodySize: 12 });
    card(s, 5.1, 1.15, 4.4, 1.75, 'cpu', 'Project report — 70 pages', '10 chapters in the VTU format: design, implementation with code, testing, results, 24 figures and 12 tables.', { bodySize: 12.5 });
    card(s, 0.5, 3.05, 4.4, 1.7, 'zc', 'Source code on GitHub', 'JavaScript + WGSL engine, React UI, 14 automated tests, benchmark scripts.', { bodySize: 12.5 });
    card(s, 5.1, 3.05, 4.4, 1.7, 'bench', 'Benchmark data', 'Every JSON export behind the paper and report (Phase 4 and 5), with Markdown/CSV tables.', { bodySize: 12.5 });
    s.addNotes('The results are published and fully documented; every figure can be traced to an export file in the repository.');
  }

  // ================================================================= 28 CONCLUSION
  {
    const s = slide('CONTENT', 'Conclusion', 'Conclusion');
    await badge(s, 'FaLightbulb', 'bench');
    s.addText(bulletList([
      'Greedy meshing runs **entirely on the GPU** in three WGSL passes and produces **exactly the same mesh** as the CPU.',
      'A full remesh takes **3.5 ms vs 118.6 ms** on the CPU (**34×**); zero-copy drawing removes the readback.',
      'During 40 explosions the CPU stuttered on every edit; GPU direct held **16.7 ms** frames and sent **34.8 KB** per edit instead of 4.1 MB.',
      'The **bit-run merge** cut merge time **2.8×** (RX 5600 XT) and **2.3×** (laptop GPU) with identical output.',
      'Neighbour planes make **multi-chunk worlds** seamless; frames stayed at 16.7 ms up to 16 chunks, and 36-chunk worlds mesh in 129 ms.',
    ], 15), { x: 0.5, y: 1.15, w: 9, h: 3.3, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    s.addText('Destructible voxel worlds are practical in an ordinary web page when the GPU does the meshing.', { x: 0.5, y: 4.4, w: 9, h: 0.4, fontFace: 'Cambria', fontSize: 15, italic: true, bold: true, color: C.accent3, margin: 0, isTextBox: true });
    s.addNotes('The aim was to remove the frame spikes that CPU meshing causes during edits without changing the mesh. That aim was met.');
  }

  // ================================================================= 29 LIMITS & FUTURE
  {
    const s = slide('CONTENT', 'Conclusion', 'Limitations and future enhancements');
    await badge(s, 'FaRoad', 'grey');
    card(s, 0.5, 1.15, 4.4, 3.55, 'grey', 'Limitations', null);
    s.addText(bulletList([
      'Each slice is merged by one thread; the busiest slice sets the pass time',
      'Edit benchmarks up to 4×4; 5×5 and 6×6 were meshed but not edit-benchmarked',
      'One terrain type, one desktop GPU, one 60 Hz display',
      'Zero-copy uses non-public Three.js internals, so the version is pinned',
    ], 13), { x: 0.68, y: 1.7, w: 4.05, h: 2.9, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    card(s, 5.1, 1.15, 4.4, 3.55, 'zc', 'Future enhancements', null);
    s.addText(bulletList([
      'Split crowded slices across several threads',
      'Skip meshing chunks outside the view; level of detail for large worlds',
      'Compact quad records expanded in the vertex shader (smaller buffers)',
      'Block types, textures, ambient occlusion; streaming and saving worlds',
      'Test on more GPUs, browsers, mobiles and 144 Hz displays',
    ], 13), { x: 5.28, y: 1.7, w: 4.05, h: 2.9, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    s.addNotes('We are honest about the limits: the merge is still serial within a slice. The future work follows directly from that and from scaling to bigger worlds.');
  }

  // ================================================================= 30 THANK YOU
  {
    const s = slide('BLANK', 'Conclusion');
    s.background = { color: 'FBF7FD' };
    pic(s, path.join(IMG, 'cubes.png'), 6.25, 0, 3.75, 5.625, { border: false, alt: 'Voxel cube illustration' });
    s.addText('Thank you', { x: 0.6, y: 1.7, w: 5.4, h: 1.0, fontFace: 'Cambria', fontSize: 44, bold: true, color: C.text1, margin: 0, isTextBox: true });
    s.addText('Questions?', { x: 0.6, y: 2.7, w: 5.4, h: 0.6, fontFace: 'Cambria', fontSize: 24, italic: true, color: C.accent4, margin: 0, isTextBox: true });
    s.addText([
      { text: 'Abdul Waris (2AB23CS005) · Faqqih Mohammed Shehzan (2AB23CS023)', options: { breakLine: true } },
      { text: 'Guide: Mr. Sarfraz Mirzanaik, Assistant Professor, Dept. of CSE, AITM Bhatkal' },
    ], { x: 0.6, y: 4.2, w: 5.5, h: 0.7, fontSize: 12, color: C.text1, margin: 0, isTextBox: true, valign: 'top' });
  }

  const out = path.join(__dirname, 'GPU-Accelerated-Voxel-Rendering-Final-Review.pptx');
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log('wrote', out);
})().catch((e) => { console.error(e); process.exit(1); });
