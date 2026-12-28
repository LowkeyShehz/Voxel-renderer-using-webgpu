// Builds the project report (.docx) in the layout of the department's reference report.
// node build.js [pages.json]  -- pages.json (from a first render) fills the TOC / list page numbers.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, AlignmentType,
  BorderStyle, Header, Footer, PageNumber, TabStopType, LevelFormat, HeadingLevel, PageBreak,
  VerticalAlign, ShadingType, PageBorderDisplay, PageBorderOffsetFrom, PageBorderZOrder, NumberFormat,
} = require('docx');
const content = require('./content.js');

const IMG = path.join(__dirname, 'img');
const TNR = 'Times New Roman';
const PAGES = process.argv[2] && fs.existsSync(process.argv[2]) ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : {};
const META = content.meta;

// A4, margins as in the reference (≈1.25" left, 1" elsewhere)
const PAGE = { width: 11906, height: 16838 };
const MARGIN = { top: 1300, bottom: 1200, left: 1800, right: 1300, header: 650, footer: 600 };
const TEXT_W = PAGE.width - MARGIN.left - MARGIN.right; // 8806 twips
const TEXT_PX = Math.round(TEXT_W / 15); // ImageRun works in px at 96 dpi

const COLORS = { brown: '843C0C', green: '00602B', red: 'C00000', blue: '1F3864', orange: 'C55A11', black: '000000' };

// ---------- inline markup: **bold**, __italic__, `code` ----------
const REF = { fig: {}, tab: {} };
function runs(text, base = {}) {
  text = text.replace(/\{(fig|tab):([\w-]+)\}/g, (m, k, l) => {
    const n = REF[k][l];
    if (!n) throw new Error('unknown ref ' + m);
    return (k === 'fig' ? 'Fig ' : 'Table ') + n;
  });
  const out = [];
  const re = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`)/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), font: TNR, size: 24, ...base }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), font: TNR, size: 24, ...base, bold: true }));
    else if (t.startsWith('__')) out.push(new TextRun({ text: t.slice(2, -2), font: TNR, size: 24, ...base, italics: true }));
    else out.push(new TextRun({ text: t.slice(1, -1), font: 'Courier New', size: 21, ...base }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), font: TNR, size: 24, ...base }));
  return out;
}

const BODY_SPACING = { line: 360, before: 0, after: 160 };
const p = (text, opts = {}) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: BODY_SPACING, children: runs(text, opts.run), ...opts.para });

// ---------- lists ----------
let listInstance = 0;
const bullets = (items) => items.map((t, i) => new Paragraph({
  numbering: { reference: 'bullets', level: 0 }, alignment: AlignmentType.JUSTIFIED,
  spacing: { line: 360, after: i === items.length - 1 ? 160 : 40 }, children: runs(t),
}));
const numbered = (items) => {
  const instance = ++listInstance;
  return items.map((t, i) => new Paragraph({
    numbering: { reference: 'numbers', level: 0, instance }, alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 360, after: i === items.length - 1 ? 160 : 40 }, children: runs(t),
  }));
};

// ---------- headings ----------
const headingEntries = []; // for the TOC
let chapterNo = 0;
function chapter(title) {
  chapterNo++;
  headingEntries.push({ level: 0, text: title.toUpperCase(), key: `ch${chapterNo}` });
  return [
    new Paragraph({ pageBreakBefore: true, spacing: { before: 0, after: 120 }, children: [new TextRun({ text: `CHAPTER ${chapterNo}`, font: TNR, size: 32, bold: true })] }),
    new Paragraph({ heading: HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, spacing: { before: 120, after: 360 },
      children: [new TextRun({ text: title.toUpperCase(), font: TNR, size: 36, bold: true })] }),
  ];
}
function section(num, title, level) {
  const key = `s${num}`;
  if (level <= 2) headingEntries.push({ level: num.split('.').length - 1, text: `${num}  ${title}`, num, title, key });
  const size = level === 1 ? 30 : level === 2 ? 27 : 25;
  return new Paragraph({
    heading: level === 1 ? HeadingLevel.HEADING_2 : level === 2 ? HeadingLevel.HEADING_3 : HeadingLevel.HEADING_4,
    keepNext: true, spacing: { before: level === 1 ? 280 : 220, after: 100 },
    children: [new TextRun({ text: `${num} ${title}`, font: TNR, size, bold: true })],
  });
}
const h2 = (num, title) => section(num, title, 1);
const h3 = (num, title) => section(num, title, 2);
const h4 = (num, title) => section(num, title, 3);
const minor = (title) => new Paragraph({ keepNext: true, spacing: { before: 200, after: 80 }, children: [new TextRun({ text: title, font: TNR, size: 25, bold: true })] });

// ---------- figures, tables, code ----------
function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}
const figures = [];
function figure(file, caption, widthFrac = 1, maxH = 560) {
  const full = path.join(IMG, file);
  const { w, h } = pngSize(full);
  let W = Math.round(TEXT_PX * widthFrac), H = Math.round(W * h / w);
  if (H > maxH) { H = maxH; W = Math.round(H * w / h); }
  figures.push({ n: figures.length + 1, caption, key: `fig${figures.length + 1}` });
  const n = figures.length;
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 160, after: 80 },
      children: [new ImageRun({ type: 'png', data: fs.readFileSync(full), transformation: { width: W, height: H },
        altText: { title: `Fig ${n}`, description: caption, name: `fig${n}` } })] }),
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, children: [new TextRun({ text: `Fig ${n}: ${caption}`, font: TNR, size: 24 })] }),
  ];
}
const tables = [];
const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const BORDERS = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };
function table(caption, headers, rows, fracs, opts = {}) {
  tables.push({ n: tables.length + 1, caption, key: `tab${tables.length + 1}` });
  const n = tables.length;
  const widths = fracs.map((f) => Math.round(f * TEXT_W));
  widths[widths.length - 1] = TEXT_W - widths.slice(0, -1).reduce((a, b) => a + b, 0);
  const size = opts.size ?? 21;
  const cell = (t, w, bold, align, shade, keep) => new TableCell({
    width: { size: w, type: WidthType.DXA }, borders: BORDERS, verticalAlign: VerticalAlign.CENTER,
    margins: { top: 50, bottom: 50, left: 90, right: 90 },
    shading: shade ? { type: ShadingType.CLEAR, color: 'auto', fill: shade } : undefined,
    children: String(t).split('\n').map((line) => new Paragraph({ alignment: align, keepNext: keep || undefined, spacing: { line: 264, after: 0 }, children: runs(line, { size, bold: bold || undefined }) })),
  });
  const align = (i) => (opts.right?.includes(i) ? AlignmentType.RIGHT : opts.center?.includes(i) ? AlignmentType.CENTER : AlignmentType.LEFT);
  const trows = [new TableRow({ tableHeader: true, children: headers.map((hd, i) => cell(hd, widths[i], true, align(i), 'E7ECF4', true)) })];
  for (const r of rows) {
    if (r.group) {
      trows.push(new TableRow({ children: [new TableCell({ columnSpan: headers.length, width: { size: TEXT_W, type: WidthType.DXA }, borders: BORDERS,
        margins: { top: 40, bottom: 40, left: 90, right: 90 }, shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F4F4F4' },
        children: [new Paragraph({ keepNext: true, spacing: { line: 264, after: 0 }, children: [new TextRun({ text: r.group, font: TNR, size, italics: true })] })] })] }));
    } else {
      trows.push(new TableRow({ cantSplit: true, children: r.map((c, i) => cell(c, widths[i], opts.boldRows?.includes(rows.indexOf(r)), align(i))) }));
    }
  }
  const out = [
    new Paragraph({ keepNext: true, spacing: { before: 200, after: 120 }, children: [new TextRun({ text: `Table ${n}: ${caption}`, font: TNR, size: 24 })] }),
    new Table({ width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: widths, rows: trows }),
  ];
  if (opts.note) out.push(new Paragraph({ spacing: { before: 60, after: 200 }, children: runs(opts.note, { size: 20, italics: true }) }));
  else out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
  return out;
}
// wrap code lines longer than MAXC at a space, continuing with the line's indent + 4
const MAXC = 72;
function wrapCode(lines) {
  const out = [];
  for (const raw of lines) {
    let line = raw.replace(/\t/g, '    ');
    const ind = ' '.repeat((line.match(/^ */)[0].length) + 4);
    while (line.length > MAXC) {
      let cut = line.lastIndexOf(' ', MAXC);
      if (cut <= ind.length) cut = MAXC;
      out.push(line.slice(0, cut));
      line = ind + line.slice(cut).trimStart();
    }
    out.push(line);
  }
  return out;
}
function code(lines, title) {
  lines = wrapCode(lines);
  const out = [];
  if (title) out.push(new Paragraph({ keepNext: true, spacing: { before: 120, after: 60 }, children: [new TextRun({ text: title, font: TNR, size: 22, italics: true })] }));
  const border = { style: BorderStyle.SINGLE, size: 4, color: 'A0A0A0', space: 4 };
  lines.forEach((l, i) => out.push(new Paragraph({
    keepLines: true, keepNext: i < lines.length - 1 && lines.length < 30,
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F6F6F6' },
    border: { left: border, right: border, top: i === 0 ? border : undefined, bottom: i === lines.length - 1 ? border : undefined },
    spacing: { line: 240, before: 0, after: i === lines.length - 1 ? 240 : 0 }, indent: { left: 120, right: 120 },
    children: [new TextRun({ text: l.length ? l.replace(/\t/g, '    ') : ' ', font: 'Courier New', size: 17 })],
  })));
  return out;
}
const blank = (n = 1) => Array.from({ length: n }, () => new Paragraph({ children: [] }));

// ---------- front matter ----------
const T = (text, o = {}) => new TextRun({ text, font: o.font ?? TNR, size: o.size ?? 24, bold: o.bold, italics: o.italics, color: o.color });
const C = (children, o = {}) => new Paragraph({ alignment: o.align ?? AlignmentType.CENTER, spacing: { before: o.before ?? 0, after: o.after ?? 0, line: o.line ?? 276 }, children, pageBreakBefore: o.pageBreak });
const logo = (file, w) => {
  const full = path.join(IMG, 'logos', file);
  const { w: iw, h: ih } = (() => { const b = fs.readFileSync(full); let i = 2; while (i < b.length) { if (b[i] !== 0xFF) break; const m = b[i + 1]; const len = b.readUInt16BE(i + 2); if (m >= 0xC0 && m <= 0xC2) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }; i += 2 + len; } return { w: 1, h: 1 }; })();
  return new ImageRun({ type: 'jpg', data: fs.readFileSync(full), transformation: { width: w, height: Math.round(w * ih / iw) }, altText: { title: file, description: file, name: file } });
};

function cover() {
  const team = META.team.map((m) => new Paragraph({ alignment: AlignmentType.CENTER, tabStops: [{ type: TabStopType.LEFT, position: 5200 }], indent: { left: 900 },
    spacing: { after: 0 }, children: [T(m.name, { bold: true, color: COLORS.green, size: 26 }), T('\t'), T(`(${m.usn})`, { bold: true, color: COLORS.green, size: 26 })] }));
  return [
    C([T('VISVESVARAYA TECHNOLOGICAL UNIVERSITY', { bold: true, size: 32 })], { before: 300 }),
    C([T('Belagavi, Karnataka-590018', { italics: true, size: 24 })]),
    C([logo('j-001.jpg', 120)], { before: 120, after: 120 }),
    C([T('A Project Report On', { size: 30, color: COLORS.orange })], { after: 160 }),
    C([T('“', { size: 34, bold: true, color: COLORS.red, font: 'Cambria' }), T(META.title.toUpperCase(), { size: 30, bold: true, color: COLORS.red, font: 'Cambria' }), T('”', { size: 34, bold: true, color: COLORS.red, font: 'Cambria' })], { after: 160 }),
    C([T('Submitted in partial fulfillment of the requirement for the award of the degree of', { italics: true, size: 22 })]),
    C([T('Bachelor of Engineering in Computer Science & Engineering', { italics: true, size: 22 })], { after: 200 }),
    C([T('Submitted by', { bold: true, size: 26, color: COLORS.green })], { after: 160 }),
    ...team,
    C([T('Under the Guidance Of', { bold: true, size: 28, color: COLORS.brown })], { before: 360, after: 100 }),
    C([T(META.guide.name, { bold: true, size: 26 })]),
    C([T(`${META.guide.designation}, Department of Computer Science & Engineering`, { bold: true, size: 20, color: COLORS.green })], { after: 160 }),
    C([logo('j-000.jpg', 120)], { after: 100 }),
    C([T('AHM’s', { size: 28, color: COLORS.brown })], { after: 100 }),
    C([T('ANJUMAN INSTITUTE OF TECHNOLOGY & MANAGEMENT', { bold: true, size: 26, color: COLORS.brown })]),
    C([T('Anjumanabad, Bhatkal – 581320', { bold: true, size: 26 })]),
    C([T('DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING', { bold: true, size: 26, color: COLORS.brown })], { after: 160 }),
    C([T(META.year, { bold: true, size: 30, color: COLORS.brown })]),
  ];
}
function instituteHead(pageBreak) {
  return [
    C([T('AHM’S', { bold: true, size: 22, color: COLORS.brown })], { pageBreak, before: 200 }),
    C([T('ANJUMAN INSTITUTE OF TECHNOLOGY & MANAGEMENT', { size: 28, color: COLORS.brown, bold: true })]),
    C([T('Anjumanabad, Bhatkal - 581320', { bold: true, size: 26 })], { after: 200 }),
    C([T('DEPARTMENT OF COMPUTER SCIENCE & ENGINEERING', { bold: true, size: 26, color: COLORS.brown })], { after: 200 }),
    C([logo('j-000.jpg', 150)], { after: 160 }),
    C([T('CERTIFICATE', { size: 32, color: COLORS.red })], { after: 240 }),
  ];
}
const namesWithUsn = () => META.team.map((m) => `${m.name} (${m.usn})`).join(', ').replace(/, ([^,]*)$/, ' and $1');
function certificate1() {
  const blueRuns = (t) => T(t, { color: COLORS.blue, size: 24 });
  const nameRuns = [];
  META.team.forEach((m, i) => {
    if (i) nameRuns.push(blueRuns(i === META.team.length - 1 ? ' and ' : ', '));
    nameRuns.push(T(`${m.name} (${m.usn})`, { bold: true, color: COLORS.red }));
  });
  const sigCell = (lines) => new TableCell({ width: { size: 2930, type: WidthType.DXA }, borders: { top: { style: BorderStyle.SINGLE, size: 8, color: '000000' }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } },
    margins: { left: 80, right: 80, top: 60 }, children: lines.map(([t, color]) => C([T(t, { bold: true, color, size: 23 })])) });
  return [
    ...instituteHead(true),
    new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 240 }, children: [
      blueRuns('Certified that the project work entitled '), T(`“${META.title.toUpperCase()}”`, { bold: true, color: COLORS.red }),
      blueRuns(' is a bonafide work carried out by '), ...nameRuns,
      blueRuns(' in partial fulfilment for the award of '), T('Bachelor of Engineering', { bold: true, color: COLORS.blue }), blueRuns(' in '),
      T('Computer Science Engineering', { bold: true, color: COLORS.blue }), blueRuns(' of the '), T('Visvesvaraya Technological University', { bold: true, color: COLORS.blue }),
      blueRuns(`, Belagavi, during the year ${META.year}. It is certified that all corrections/suggestions indicated for Internal Assessment have been incorporated in the Report deposited in the departmental library. The project report has been approved as it satisfies the academic requirements in respect of Project work prescribed for the said Degree.`),
    ] }),
    ...blank(2),
    new Table({ width: { size: 8790, type: WidthType.DXA }, columnWidths: [2930, 2930, 2930], borders: { insideHorizontal: { style: BorderStyle.NONE }, insideVertical: { style: BorderStyle.NONE } },
      rows: [new TableRow({ children: [
        sigCell([[META.guide.name, COLORS.black], [`(${META.guide.designation}, Dept. CSE)`, COLORS.red], ['(Guide)', COLORS.red]]),
        sigCell([[META.hod, COLORS.black], ['(HOD, CSE)', COLORS.red]]),
        sigCell([[META.principal, COLORS.black], ['(Principal)', COLORS.red]]),
      ] })] }),
    C([T('External Viva', { bold: true, size: 28, color: COLORS.red })], { before: 360, after: 160 }),
    new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 6200 }], spacing: { after: 80 }, children: [T('Name of the Examiner', { bold: true }), T('\t'), T('Signature with Date', { bold: true })] }),
    new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 6200 }], spacing: { after: 80 }, children: [T('1.'), T('\t'), T('1.')] }),
    new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 6200 }], children: [T('2.'), T('\t'), T('2.')] }),
  ];
}
function certificate2() {
  const nameRuns = [];
  META.team.forEach((m, i) => {
    if (i) nameRuns.push(T(i === META.team.length - 1 ? ' and ' : ', ', { color: COLORS.blue }));
    nameRuns.push(T(`${m.name} (${m.usn})`, { bold: true, color: COLORS.red }));
  });
  return [
    ...instituteHead(true),
    new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360 }, children: [
      T('This is to certify that the project work entitled ', { color: COLORS.blue }), T(`“${META.title.toUpperCase()}”`, { bold: true, color: COLORS.red }),
      T(' submitted by ', { color: COLORS.blue }), ...nameRuns,
      T(' to the Visvesvaraya Technological University, Belagavi, in partial fulfillment for the award of the degree of ', { color: COLORS.blue }),
      T('B.E in Computer Science and Engineering', { bold: true, color: COLORS.blue }), T(' is a ', { color: COLORS.blue }), T('bonafide', { italics: true, color: COLORS.blue }),
      T(' record of project work carried out by them under my supervision. The contents of this report, in full or in parts, have not been submitted to any other Institution or University for the award of any degree.', { color: COLORS.blue }),
    ] }),
    ...blank(5),
    new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 5000 }], indent: { left: 500 }, children: [T(META.guide.name, { bold: true, color: COLORS.blue }), T('\t'), T('Seal and Signature of HOD', { bold: true, color: COLORS.blue })] }),
    new Paragraph({ indent: { left: 1700 }, children: [T('Guide', { color: COLORS.red })] }),
  ];
}
function declaration() {
  return [
    C([T('DECLARATION', { bold: true, size: 32 })], { pageBreak: true, before: 1000, after: 600 }),
    new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360 }, children: [
      T('We declare that this project report titled '), T(META.title.toUpperCase(), { bold: true }), T(' submitted in partial fulfillment of the degree of '),
      T('B.E in Computer Science Engineering', { bold: true }), T(' is a record of original work carried out by us under the supervision of '),
      T(META.guide.name, { bold: true }), T(' and has not formed the basis for the award of any other degree, in this or any other Institution or University. In keeping with the ethical practice in reporting scientific information, due acknowledgements have been made wherever the findings of others have been cited.'),
    ] }),
    ...blank(2),
    new Paragraph({ spacing: { after: 200 }, children: [T('Date:')] }),
    new Paragraph({ spacing: { after: 300 }, children: [T('Place: AITM, Bhatkal')] }),
    new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 6000 }], spacing: { after: 80 }, children: [T('Name', { bold: true }), T('\t'), T('Signature', { bold: true })] }),
    ...META.team.map((m, i) => new Paragraph({ spacing: { after: 60 }, children: [T(`${i + 1}. ${m.name}`, { bold: true })] })),
  ];
}
function frontText(title, paras, pageBreak = true) {
  return [
    C([T(title, { bold: true, size: 32 })], { pageBreak, before: 800, after: 500 }),
    ...paras.map((t) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 200 }, children: runs(t) })),
  ];
}
function acknowledgement() {
  return [
    ...frontText('ACKNOWLEDGEMENT', content.acknowledgement),
    ...blank(2),
    ...META.team.map((m) => C([T(`${m.name} (${m.usn})`, { bold: true })], { align: AlignmentType.RIGHT })),
  ];
}

// TOC / lists with positional right tabs; numbers come from the first render (PAGES)
const tocLine = (text, num, { bold = false, indent = 0, size = 23 } = {}) => new Paragraph({
  tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W - 200 }], indent: { left: indent, right: 900 }, spacing: { before: bold ? 160 : 40, after: 40, line: 300 },
  children: [T(text, { bold, size }), T('\t'), T(num == null ? '' : String(num), { bold, size })],
});
function toc() {
  const out = [C([T('TABLE OF CONTENTS', { bold: true, size: 32 })], { pageBreak: true, before: 400, after: 400 })];
  out.push(tocLine('ABSTRACT', 'i', { bold: true }));
  out.push(tocLine('CHAPTERS', 'PAGE NO.', { bold: true }));
  for (const e of headingEntries) {
    if (e.level === 0) out.push(tocLine(e.text, PAGES[e.key], { bold: true }));
    else out.push(tocLine(`${e.num}   ${e.title}`, PAGES[e.key], { indent: e.level === 1 ? 700 : 1300, size: 22 }));
  }
  out.push(tocLine('REFERENCES', PAGES.refs, { bold: true }));
  return out;
}
function listOf(kind, items) {
  const out = [C([T(kind === 'fig' ? 'LIST OF FIGURES' : 'LIST OF TABLES', { bold: true, size: 28 })], { pageBreak: true, before: 400, after: 300 })];
  const head = new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 1300 }, { type: TabStopType.RIGHT, position: TEXT_W - 200 }], spacing: { after: 200 },
    children: [T(kind === 'fig' ? 'Fig No.' : 'Table No.', { bold: true }), T('\t'), T(kind === 'fig' ? 'Name of Figure' : 'Table Name', { bold: true }), T('\t'), T('Page No.', { bold: true })] });
  out.push(head);
  for (const it of items) out.push(new Paragraph({ tabStops: [{ type: TabStopType.LEFT, position: 1300 }, { type: TabStopType.RIGHT, position: TEXT_W - 200 }],
    indent: { left: 1300, hanging: 1000, right: 1000 }, spacing: { after: 80, line: 276 }, children: [T(String(it.n)), T('\t'), T(it.caption.replace(/ \([^)]*\)$/, ''), { size: 23 }), T('\t'), T(String(PAGES[it.key] ?? ''))] }));
  return out;
}

// ---------- body ----------
const H = { chapter, h2, h3, h4, minor, p, bullets, numbered, figure, table, code, blank,
  pageBreak: () => new Paragraph({ children: [new PageBreak()] }) };
{
  // dry run: number figures and tables in order of appearance so the text can refer to them
  let nf = 0, nt = 0;
  const noop = () => [];
  const D = { chapter: noop, h2: noop, h3: noop, h4: noop, minor: noop, p: noop, bullets: noop, numbered: noop, code: noop, blank: noop, pageBreak: noop,
    figure: (file) => { REF.fig[path.basename(file, '.png')] = ++nf; return []; },
    table: (cap, h, r, f, opts = {}) => { REF.tab[opts.label ?? cap] = ++nt; return []; } };
  content.body(D);
}
const body = content.body(H);
const refs = [
  new Paragraph({ pageBreakBefore: true, alignment: AlignmentType.CENTER, heading: HeadingLevel.HEADING_1, spacing: { after: 300 }, children: [T('REFERENCES', { bold: true, size: 32 })] }),
  new Paragraph({ spacing: { after: 160 }, children: [T('Research Papers :', { bold: true, size: 28 })] }),
  ...content.references.map((r, i) => new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { line: 360, after: 160 }, children: [T(`[${i + 1}] `), ...runs(r)] })),
  new Paragraph({ spacing: { before: 200, after: 160 }, children: [T('Technical Documentations:', { bold: true, size: 28 })] }),
  ...content.links.map((l) => new Paragraph({ numbering: { reference: 'bullets', level: 0 }, spacing: { after: 40 }, children: [T(l, { color: '0563C1' })] })),
];

// ---------- document ----------
const frontBorder = {
  pageBorders: { display: PageBorderDisplay.ALL_PAGES, offsetFrom: PageBorderOffsetFrom.PAGE, zOrder: PageBorderZOrder.FRONT },
  pageBorderTop: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 24 }, pageBorderBottom: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 24 },
  pageBorderLeft: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 24 }, pageBorderRight: { style: BorderStyle.SINGLE, size: 6, color: '000000', space: 24 },
};
const frontPage = { size: PAGE, margin: { top: 1200, bottom: 1000, left: 1600, right: 1400, header: 500, footer: 500 }, borders: frontBorder };
const romanFooter = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [T('i', { bold: true, italics: true })] })] });
const emptyFooter = new Footer({ children: [new Paragraph({ children: [] })] });
const emptyHeader = new Header({ children: [new Paragraph({ children: [] })] });
const ruleBottom = { bottom: { style: BorderStyle.SINGLE, size: 12, color: '000000', space: 1 } };
const ruleTop = { top: { style: BorderStyle.SINGLE, size: 12, color: '000000', space: 1 } };

const doc = new Document({
  creator: META.team.map((m) => m.name).join(', '), title: META.title, description: 'B.E. project report',
  styles: {
    default: { document: { run: { font: TNR, size: 24 } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: TNR, size: 36, bold: true, color: '000000' }, paragraph: { spacing: { before: 120, after: 360 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: TNR, size: 30, bold: true, color: '000000' }, paragraph: { spacing: { before: 280, after: 100 }, keepNext: true, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: TNR, size: 27, bold: true, color: '000000' }, paragraph: { spacing: { before: 220, after: 100 }, keepNext: true, outlineLevel: 2 } },
      { id: 'Heading4', name: 'Heading 4', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: TNR, size: 25, bold: true, color: '000000' }, paragraph: { spacing: { before: 200, after: 80 }, keepNext: true, outlineLevel: 3 } },
    ],
  },
  numbering: { config: [
    { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
    { reference: 'numbers', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
  ] },
  sections: [
    { properties: { page: frontPage }, headers: { default: emptyHeader }, footers: { default: emptyFooter }, children: [...cover(), ...certificate1(), ...certificate2(), ...declaration()] },
    { properties: { page: frontPage }, headers: { default: emptyHeader }, footers: { default: romanFooter }, children: frontText('ABSTRACT', content.abstract, false) },
    { properties: { page: frontPage }, headers: { default: emptyHeader }, footers: { default: emptyFooter }, children: [...acknowledgement().map((x, i) => (i === 0 ? new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 800, after: 500 }, children: [T('ACKNOWLEDGEMENT', { bold: true, size: 32 })] }) : x)), ...toc(), ...listOf('fig', figures), ...listOf('tab', tables)] },
    {
      properties: { page: { size: PAGE, margin: MARGIN, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } } },
      headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: ruleBottom, spacing: { after: 0 }, children: [T(META.runningHead, { size: 23 })] })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ border: ruleTop, tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W }], children: [T('Dept of CSE, AITM, Bhatkal', { size: 23 }), T('\t'), new TextRun({ children: [PageNumber.CURRENT], font: 'Calibri', size: 22 })] })] }) },
      children: [...body, ...refs],
    },
  ],
});

const out = process.argv[3] || path.join(__dirname, 'report.docx');
Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(out, buf);
  fs.writeFileSync(path.join(__dirname, 'index.json'), JSON.stringify({ headings: headingEntries, figures, tables }, null, 1));
  console.log('wrote', out, 'headings', headingEntries.length, 'figures', figures.length, 'tables', tables.length);
});
