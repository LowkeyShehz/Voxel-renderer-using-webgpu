// New slides and the spoken script for the project review deck. assemble.py merges this
// with the unchanged slides in build.js. SAY is the script: [speaker, words]; it becomes
// the speaker notes and docs/presentation/project-review-script.md.
//
// ORDER TITLE | PROBLEM | LIT 1 | LIT 2 | GAPS | OBJECTIVES | METHODOLOGY | ARCHITECTURE | PIPELINE | BIT-RUN | MULTI-CHUNK | IMPLEMENTATION | UI | LIVE EDITING | MEDICAL | GAMING | ENGINEERING | TESTS 1 | TESTS 2 | CORRECTNESS | DEFECTS | FULL REMESH | FRAMES | EDIT COST | SCALING | COMPARISON | NOVELTY | CONTRIBUTION | LIMITS & FUTURE | CONCLUSION | REFERENCES | THANK YOU
//
// PATCH Final Review · Project Completion (100%) => Major Project Review
// PATCH From the literature survey of 12 papers (Aokana, GigaVoxels DP, FusionRender, RenderCore, GPU SVDAG editing, Dynamic Mesh Processing on the GPU, …). => Gaps identified from the literature survey on the previous two slides.
// PATCH npm test: 14 / 14 pass (full quad sets, not just counts) => npm test: 21 / 21 pass (full quad sets, not just counts)
// PATCH 'Proof 1: the GPU mesh equals the CPU mesh' => 'Unit tests: the GPU mesh equals the CPU mesh'
// PATCH During 40 explosions the CPU stuttered on every edit; => During 40 explosions the CPU stuttered on 39;
// PATCH instead of 4.1 MB.', => instead of 3.9 MB.',
// PATCH 34.8 KB per explosion instead of 4.1 MB => 34.8 KB per explosion instead of 3.9 MB
// PATCH Merge pass GPU time (ms, median of 55) => Merge pass, GPU time (ms)
// PATCH and 36-chunk worlds mesh in 129 ms.', => and the same engine shows a CT skeleton, a destructible castle and a live flood.',
// PATCH 'One terrain type, one desktop GPU, one 60 Hz display', => 'Benchmarked on one desktop GPU and one 60 Hz display; the demo scenes were timed in one session',
// PATCH 'Block types, textures, ambient occlusion; streaming and saving worlds', => 'Colours and materials per voxel; stacked chunks for finer CT detail; physics for loose parts',
// PATCH slide('CONTENT', 'Introduction', 'Research gaps addressed') => slide('CONTENT', 'Literature', 'Research gaps addressed')
// PATCH slide('CONTENT', 'Introduction', 'Objectives — all five achieved') => slide('CONTENT', 'Literature', 'Objectives — all five achieved')
// PATCH slide('CONTENT', 'Phase 5', 'Bit-run => slide('CONTENT', 'System', 'Bit-run
// PATCH slide('CONTENT', 'Proofs & results', 'Unit tests => slide('CONTENT', 'Testing', 'Unit tests
// PRELUDE
const A = 'Shehzan', B = 'Abdul Waris';
const SAY = {
  Title: [A, 'Good morning respected examiners. I am Shehzan and this is my teammate Abdul Waris. Our project is GPU-accelerated greedy meshing for real-time voxel rendering on the web. In simple words: we show and edit 3D worlds made of tiny blocks, inside a normal web browser, without the picture freezing. Our guide is Mr. Sarfraz Mirzanaik.'],
  'Introduction and problem statement': [A, 'A voxel is a small cube, like a pixel but in 3D. Games such as Minecraft use them, and medical scanners also store their results as voxels. A graphics card cannot draw voxels directly. It needs flat surfaces, so the program must first convert blocks into a mesh. Normally the main processor, the CPU, does this one step at a time. Each time you break a block it has to do it again, and the screen freezes for about a tenth of a second. Our idea is to let the graphics card do this work itself.'],
  'Literature survey (1/2)': [B, 'We studied work on fast voxel rendering. These five papers are about using the graphics card for voxels and meshes. They are fast, but three of them draw by ray casting and do not produce a mesh at all, and others are written in CUDA, which only runs on NVIDIA cards and not in a web page.'],
  'Literature survey (2/2)': [B, 'These five are closer to the web. FusionRender and RenderCore make drawing faster in a browser, but the mesh itself is still made by the CPU. The last one, greedy meshing, is the classic method. It joins neighbouring faces into big rectangles so there is less to draw. That is the method we moved to the graphics card.'],
  'Research gaps addressed': [B, 'From the survey we chose four gaps. The CPU does all the work. Large data is sent back and forth. Browsers rarely use the graphics card for anything except drawing. And live edits make big worlds stutter. Under each gap you can see our answer and the measured result.'],
  'Objectives — all five achieved': [B, 'We set five objectives. Do the meshing fully on the graphics card. Send only the small amount of data that changed. Draw directly from graphics memory. Keep the picture smooth during edits. And measure everything against the CPU fairly. All five are achieved, and the right side shows the proof.'],
  'Methodology': [A, 'We worked in five steps. First we stored the voxels in a compact form, one bit per block. Then we moved greedy meshing to the graphics card. Then we removed the copy back to the CPU. Then we added live editing. Finally we added bigger worlds and benchmarks. After every step we checked that the new mesh was exactly the same as the CPU mesh.'],
  'Final system architecture': [A, 'This is the complete system. The user clicks on the screen, the voxel data is changed, and the controller decides which method rebuilds the mesh: the CPU, the graphics card with a copy back, or the graphics card directly. The important point is that the mesh maker and the drawing library share one graphics device, so nothing has to be copied between them.'],
  'GPU pipeline: three compute passes': [A, 'The graphics card works in three passes. The first pass marks every face that can be seen. The second pass joins neighbouring faces into large rectangles. The third pass counts the result and checks that it fits in memory. The second pass takes nearly all the time, so that is where we improved.'],
  'Bit-run merge: 32 cells at a time': [B, 'This is our main improvement. The old way checked faces one by one. But a row of faces is stored as bits, zeros and ones, in a 32-bit number. So we can find a whole run of ones with a single instruction. The answer is exactly the same, but this step is 2.8 times faster on our desktop card and 2.3 times faster on a laptop.'],
  'Multi-chunk worlds without seams': [B, 'A big world is divided into chunks of 96 by 96 by 96 blocks. If each chunk is built alone, hidden walls appear where two chunks touch. So every chunk also looks at the edge of its neighbours. When you edit near a border, the neighbour is rebuilt as well.'],
  'Implementation': [A, 'We used JavaScript and React for the page, Three.js for drawing, WebGPU to reach the graphics card, and WGSL, which is the language for programs that run on it. The table shows our main source files, so we can open any of them if you want to see the code.'],
  'The application': [A, 'This is the running application, here with the castle. On the left we choose the method, the scene and the world size. Below are the tools for editing and the benchmarks. At the top right you can always see how long each frame takes.'],
  'Live terrain editing in zero-copy mode': [A, 'Here is live editing. The outline shows where the explosion will be. After a click the crater appears at once, and only the changed data is sent to the graphics card.'],
  'Application 1: medical imaging': [B, 'This is a real CT scan of a whole body from the US National Library of Medicine, made for research and teaching. We keep only the bone. With a slider we can show all bone, or only the hardest bone, and we can cut into the skull to look inside. Every step rebuilds the full skeleton. The CPU needs about one second, the graphics card 37 milliseconds. Please note this is for visualisation, not for diagnosis.'],
  'Application 2: destructible game world': [B, 'The second use is games. This castle is hollow, with rooms and floors, and every part of it can be destroyed. With the CPU, one explosion froze the picture for up to 183 milliseconds. With the graphics card the picture stayed completely smooth. There is no physics yet, so loose parts stay in the air.'],
  'Application 3: flood simulation': [B, 'The third use is engineering. This is a valley with a dam and a village. When we break the dam, the water runs out and floods the village. The water is calculated with a simplified form of the equations used for flood maps, and one block is one metre. The water shape changes all the time, so its mesh must be rebuilt again and again. The graphics card needs about 10 milliseconds for that, and the CPU needs 330. This is a demonstration, not a prediction for a real place.'],
  'System test cases (1/2)': [A, 'These are our system test cases. For each one we wrote what should happen and what really happened. We ran all of them on the working application. For example, all three methods give exactly 50,112 rectangles, and without WebGPU the program still works in CPU mode. Test ten failed at first in one mode. We found the mistake, fixed it and tested again, and now it passes.'],
  'System test cases (2/2)': [A, 'The second half covers harder cases: a hidden browser tab, a long benchmark, and the three new scenes. In the flood test we check that no water is lost.'],
  'Unit tests: the GPU mesh equals the CPU mesh': [B, 'Besides the system tests we have 21 automatic tests. The mesh tests compare every single rectangle, not only the total number. The picture on the right is a check inside the application, which runs the real graphics card program and compares it with the CPU.'],
  'Defects found by testing': [B, 'Testing found real problems. The largest world crashed because old meshes were never released, and memory grew to 6.5 gigabytes. After two fixes it stays near 610 megabytes. The second is the buffer problem from test ten. The third was an edit that changed nothing and blocked later updates. All three are fixed.'],
  'Result: full-chunk meshing (final code)': [A, 'Now the results. To rebuild one complete chunk the CPU needs about 119 milliseconds and our direct method needs 3.5. That is 34 times faster. The version that copies the mesh back spends 8.5 milliseconds on copying alone, which is more than our whole direct method.'],
  'Result: smooth frames under edits': [A, 'We then made 40 explosions and watched the slowest frame. A smooth picture needs a new frame every 16.7 milliseconds. The CPU version froze for up to 117 and stuttered on 39 of the 40 explosions. Both graphics card versions never missed a frame.'],
  'Result: what each edit costs': [A, 'For each explosion the CPU version has to send nearly 4 megabytes to the graphics card. Ours sends only about 35 kilobytes, because it sends just the voxels that changed. To be fair, the version with a copy back is also smooth, but it is slower and moves far more data.'],
  'Result: scaling from 1 to 16 chunks': [B, 'What happens in bigger worlds? With 16 chunks the CPU needs almost 2 seconds for the first build and we need 62 milliseconds. While editing, the CPU freezes for half a second and ours stays smooth.'],
  'Comparison with existing systems': [B, 'This table compares our work with the systems from the survey. We did not run those systems ourselves, we compared their published descriptions. Among them, ours is the only one that rebuilds a mesh on the graphics card after an edit, inside a browser, without copying it back.'],
  'Novelty and relevance': [A, 'What is new in our work is the combination: bit-run merging, drawing without a copy, and chunks that know their neighbours, all inside a web page. This is useful because nothing has to be installed. A student can open an anatomy model, and a game or a mapping tool can run on an ordinary computer.'],
  'Individual contributions': [A, 'This slide shows who did what. I will explain my part first. Then Abdul Waris will explain his part.'],
  'Limitations and future enhancements': [B, 'We also want to be honest about the limits. Each slice is still handled by one worker, and we measured on one desktop computer. In future we want to split the busy slices, add colours and materials, and test on more devices, including phones.'],
  Conclusion: [B, 'To conclude: the graphics card can do the whole meshing job, with exactly the same result as the CPU, 34 times faster, and without stutter. So worlds that can be edited and destroyed are practical in an ordinary web page.'],
  References: [B, 'These are the main references. The complete list is in our report.'],
  'Thank you': [A, 'Thank you for listening. We would now like to show the live demonstration, and we are happy to answer your questions.'],
};
const said = [];
function sayFor(s, title) {
  if (!SAY[title]) throw new Error('No script for slide: ' + title);
  const [who, words] = SAY[title];
  said.push([title, who, words]);
  s.addNotes(`[${who}] ${words}`);
}
function writeScript(file) {
  const count = (w) => said.filter((x) => x[1] === w).reduce((n, x) => n + x[2].split(/\s+/).length, 0);
  const min = (w) => (count(w) / 130).toFixed(0);
  let md = `# Speaking script: project review\n\nOne part per slide, in simple words. The same text is in the speaker notes of the PowerPoint file.\n\n`;
  md += `At a calm speed (about 130 words a minute) the talk takes about ${((count(A) + count(B)) / 130).toFixed(0)} minutes: ${A} ${min(A)}, ${B} ${min(B)}. The live demo is extra.\n`;
  said.forEach(([t, who, words], i) => { md += `\n## ${i + 1}. ${t === 'Title' ? 'Title slide' : t}\n\n**${who}:** ${words}\n`; });
  md += fs.readFileSync(path.join(__dirname, 'demo-and-viva.md'), 'utf8');
  fs.writeFileSync(file, md);
}
const testTable = (s, rows) => {
  const data = [['TC', 'Test', 'Expected result', 'Actual result', 'Status'], ...rows.map((r) => [...r, 'Pass'])].map((r, i) => r.map((c, j) => ({ text: c, options: {
    bold: i === 0 || j === 0 || j === 4, color: i === 0 ? 'FFFFFF' : j === 4 ? HEX.zc : HEX.ink, fill: { color: i === 0 ? HEX.navy : i % 2 ? 'FFFFFF' : 'F7F5FB' },
    align: j === 4 ? 'center' : 'left', fontSize: 10.5, valign: 'middle', margin: [0.02, 0.07, 0.02, 0.07] } })));
  s.addTable(data, { x: 0.5, y: 1.05, w: 9, colW: [0.55, 2.55, 2.45, 2.8, 0.65], rowH: rows.length > 9 ? 0.345 : 0.385, border: { type: 'solid', pt: 0.75, color: 'D1D5DB' }, autoPage: false, objectName: 'test cases' });
};
const litTable = (s, rows) => {
  const data = [['Ref', 'Study', 'Method', 'Reported result', 'Gap for our problem'], ...rows].map((r, i) => r.map((c, j) => ({ text: c, options: {
    bold: i === 0 || j === 1, color: i === 0 ? 'FFFFFF' : HEX.ink, fill: { color: i === 0 ? HEX.ui : i % 2 ? 'FFFFFF' : 'F7F5FB' }, fontSize: 11.5, valign: 'middle', margin: [0.03, 0.08, 0.03, 0.08] } })));
  s.addTable(data, { x: 0.5, y: 1.1, w: 9, colW: [0.5, 2.1, 2.3, 2.05, 2.05], rowH: [0.35, 0.7, 0.7, 0.7, 0.7, 0.7], border: { type: 'solid', pt: 0.75, color: 'D1D5DB' }, autoPage: false, objectName: 'literature survey' });
};
// SLIDES

  // ==== PROBLEM
  {
    const s = slide('CONTENT', 'Introduction', 'Introduction and problem statement');
    await badge(s, 'FaBullseye', 'ui');
    const row = (y, label, key, steps) => {
      s.addText(label, { x: 0.5, y, w: 9, h: 0.3, fontSize: 14, bold: true, color: COL[key], margin: 0, isTextBox: true });
      steps.forEach((t, i) => {
        const x = 0.5 + i * 2.3;
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: y + 0.36, w: 2.1, h: 0.72, rectRadius: 0.08, fill: { color: TINT[key] }, line: { color: COL[key], width: 1.25 }, objectName: 'step' });
        s.addText(t, { x: x + 0.08, y: y + 0.36, w: 1.94, h: 0.72, fontSize: 12.5, color: C.text1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
        if (i < steps.length - 1) s.addShape(pres.shapes.LINE, { x: x + 2.12, y: y + 0.72, w: 0.16, h: 0, line: { color: HEX.grey, width: 1.5, endArrowType: 'triangle' }, objectName: 'arrow' });
      });
    };
    s.addText(rich('A **voxel** is a small cube in a 3D grid, as used in block games and CT scans. To draw voxels, the program must first turn them into a **mesh** of flat faces, and do it again after every edit.', { fontSize: 14, color: HEX.ink }), { x: 0.5, y: 1.05, w: 9, h: 0.55, margin: 0, valign: 'top', isTextBox: true });
    row(1.75, 'Existing system: the CPU builds the mesh', 'cpu', ['Voxels in main memory', 'CPU merges faces one by one', 'Upload about 4 MB per edit', 'GPU draws']);
    row(3.0, 'Proposed system: the GPU builds and draws the mesh', 'zc', ['Voxels in main memory', 'Send only the changed words', 'GPU merges faces in parallel', 'GPU draws the same buffer']);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y: 4.25, w: 9, h: 0.75, rectRadius: 0.08, fill: { color: TINT.gpu }, line: { color: COL.gpu, width: 1.25 }, objectName: 'problem statement' });
    s.addText(rich('**Problem:** meshing one chunk on the CPU takes 100–120 ms, about seven display frames, so every edit freezes the picture. Can the GPU do it in a web browser, with exactly the same mesh?', { fontSize: 13.5, color: HEX.ink }), { x: 0.68, y: 4.25, w: 8.64, h: 0.75, margin: 0, valign: 'middle', isTextBox: true });
  }

  // ==== LIT 1
  {
    const s = slide('CONTENT', 'Literature', 'Literature survey (1/2)');
    await badge(s, 'FaBook', 'ui');
    litTable(s, [
      ['[1]', 'Aokana, Fang et al., 2025', 'Compressed voxel tree (SVDAG), level of detail, streaming', 'Up to 4.8× faster, 9× less memory', 'Ray-cast, mostly static worlds; no mesh after edits'],
      ['[2]', 'Editing compact voxels, Molenaar & Eisemann, 2024', 'GPU hash tables to edit SVDAGs', 'Large edits at real-time rates', 'Ray-traced; no triangle mesh'],
      ['[3]', 'GigaVoxels DP, Richermoz & Neyret, 2024', 'CUDA dynamic parallelism, visible bricks made on demand', 'About 2× over static scheduling', 'Some GPU work still waits on the CPU'],
      ['[4]', 'Dynamic mesh processing, Mahmoud et al., 2025', 'Mesh split into patches in shared GPU memory', 'Faster than multi-threaded CPU libraries', 'CUDA only; cannot run in a web page'],
      ['[5]', 'LOD for point clouds, Schütz et al., 2023', 'CUDA counting sort and octree', '80–400× faster construction than CPU', 'CUDA only; limited by GPU memory'],
    ]);
  }

  // ==== LIT 2
  {
    const s = slide('CONTENT', 'Literature', 'Literature survey (2/2)');
    await badge(s, 'FaBook', 'ui');
    litTable(s, [
      ['[6]', 'FusionRender, Bi et al., 2024', 'Groups similar objects so draw work is merged (WebGPU)', 'Large gains as object count grows', 'Speeds up drawing, not mesh generation'],
      ['[7]', 'RenderCore, Bohak et al., 2024', 'WebGPU engine with custom shaders and instancing', 'About a million hexagons, interactive', 'Geometry is still built on the CPU'],
      ['[8]', 'Occlusion culling, Ye et al., 2023', 'Visible sets computed with WebGPU compute', 'Up to 97% better rendering efficiency', 'Culls existing meshes; does not make them'],
      ['[9]', 'Voxel-mesh hybrid (Vosh), Zhang et al., 2025', 'Voxel grid plus a mesh from a density field', 'Real-time views, also on mobiles', 'Static scenes; trades detail for speed'],
      ['[10], [11]', 'Greedy meshing, Lysenko, 2012; binary version, cgerikj', 'Merges faces into rectangles; bitwise rows', 'The standard method for block worlds', 'CPU only; blocks the page during edits'],
    ]);
  }

  // ==== METHODOLOGY
  {
    const s = slide('CONTENT', 'System', 'Methodology');
    await badge(s, 'FaRoute', 'zc');
    const steps = [
      ['1', 'Voxel data', 'One bit per voxel: a 96³ chunk is 108 KB. Track which words change.', 'cpu'],
      ['2', 'GPU meshing', 'Greedy meshing rewritten as WGSL compute shaders.', 'gpu'],
      ['3', 'Zero-copy', 'Draw straight from the buffer the GPU wrote.', 'zc'],
      ['4', 'Live edits', 'Pick, place, explode; remesh only what changed.', 'ui'],
      ['5', 'Scale and measure', 'Many chunks, faster merge, benchmarks.', 'bench'],
    ];
    steps.forEach(([n, t, d, key], i) => {
      const w = 1.62, x = 0.5 + i * 1.845;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.2, w, h: 2.2, rectRadius: 0.08, fill: { color: TINT[key] }, line: { color: COL[key], width: 1.25 }, objectName: 'phase ' + n });
      s.addShape(pres.shapes.OVAL, { x: x + 0.12, y: 1.32, w: 0.42, h: 0.42, fill: { color: COL[key] }, line: { color: COL[key] }, objectName: 'phase number' });
      s.addText(n, { x: x + 0.12, y: 1.32, w: 0.42, h: 0.42, fontSize: 14, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
      s.addText(t, { x: x + 0.12, y: 1.84, w: w - 0.2, h: 0.5, fontSize: 14, bold: true, color: COL[key], margin: 0, valign: 'top', isTextBox: true });
      s.addText(d, { x: x + 0.12, y: 2.34, w: w - 0.2, h: 1.02, fontSize: 12, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
      if (i < 4) s.addShape(pres.shapes.LINE, { x: x + w + 0.03, y: 2.3, w: 0.17, h: 0, line: { color: HEX.grey, width: 1.5, endArrowType: 'triangle' }, objectName: 'arrow' });
    });
    s.addText('How every step was checked', { x: 0.5, y: 3.6, w: 9, h: 0.3, fontSize: 15, bold: true, color: C.text1, margin: 0, isTextBox: true });
    s.addText(bulletList([
      '**Same output:** every rectangle from the GPU is compared with the CPU mesh',
      '**Fair timing:** same machine, same session, seeded explosions, medians after warm-up runs',
      '**Traceable:** each benchmark exports a JSON file; tables are generated from those files',
    ], 13.5), { x: 0.5, y: 3.95, w: 9, h: 1.1, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
  }

  // ==== ARCHITECTURE
  {
    const s = slide('CONTENT', 'System', 'Final system architecture');
    await badge(s, 'FaProjectDiagram', 'grey');
    const box = (x, y, w, h, key, t, lines, dash) => {
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.07, fill: { color: TINT[key] }, line: { color: COL[key], width: 1.5, dashType: dash ? 'dash' : 'solid' }, objectName: t });
      s.addText([{ text: t, options: { bold: true, fontSize: 13.5, color: HEX[key], breakLine: true } }, ...lines.map((l, i) => ({ text: l, options: { fontSize: 11.5, color: HEX.ink, breakLine: i < lines.length - 1 } }))],
        { x: x + 0.05, y, w: w - 0.1, h, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    };
    const arrow = (x1, y1, x2, y2, o = {}) => s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1), flipV: y2 < y1, line: { color: o.color || HEX.grey, width: o.width || 1.5, dashType: o.dash ? 'dash' : 'solid', endArrowType: 'triangle' }, objectName: 'arrow' });
    const label = (t, x, y, w, key) => s.addText(t, { x, y, w, h: 0.36, fontSize: 10.5, italic: true, color: COL[key], align: 'center', valign: 'bottom', margin: 0, isTextBox: true });
    box(0.5, 1.15, 1.75, 0.95, 'ui', 'User interface', ['mode, scene, world', 'tools, benchmarks']);
    box(0.5, 2.5, 1.75, 1.15, 'ui', 'Interaction', ['camera', 'pick the voxel', 'block or explosion']);
    box(0.5, 4.0, 1.75, 0.8, 'bench', 'Benchmarks', ['frame and GPU times']);
    box(2.75, 1.15, 1.85, 0.95, 'grey', 'MeshController', ['one path for all', 'three modes']);
    box(2.75, 2.5, 1.85, 1.15, 'cpu', 'Voxel data', ['96³ chunks, 1 bit', 'per voxel; tracks', 'changed words']);
    box(5.35, 1.15, 1.75, 0.95, 'cpu', 'CPU mesher', ['greedy meshing', '(baseline)']);
    box(5.35, 2.5, 1.75, 1.15, 'gpu', 'GPU mesher', ['1 mask', '2 bit-run merge', '3 finalize']);
    box(5.35, 4.0, 1.75, 0.8, 'gpu', 'GPU + readback', ['copy mesh to CPU'], true);
    box(7.75, 2.5, 1.75, 1.15, 'zc', 'Drawing', ['Three.js', 'WebGPU renderer', 'drawIndirect']);
    arrow(2.25, 1.62, 2.75, 1.62);
    arrow(2.25, 3.07, 2.75, 3.07);
    arrow(3.67, 2.1, 3.67, 2.5);
    arrow(4.6, 1.62, 5.35, 1.62);
    arrow(4.6, 3.07, 5.35, 3.07);
    arrow(7.1, 3.07, 7.75, 3.07, { color: HEX.zc, width: 3 });
    arrow(7.1, 1.62, 8.62, 2.5);
    arrow(6.22, 3.65, 6.22, 4.0, { dash: true });
    arrow(7.1, 4.4, 8.62, 3.65, { dash: true });
    label('changed words', 4.62, 2.67, 0.7, 'cpu');
    label('zero-copy', 7.12, 2.62, 0.6, 'zc');
    label('about 4 MB per edit', 7.9, 1.5, 1.6, 'cpu');
    label('about 6 MB per edit, both ways', 7.95, 4.05, 1.55, 'gpu');
    note(s, 'The mesher and Three.js share one GPU device, so the finished mesh can be drawn where it was written.', 4.88);
  }

  // ==== MULTI-CHUNK
  {
    const s = slide('CONTENT', 'System', 'Multi-chunk worlds without seams');
    await badge(s, 'FaThLarge', 'zc');
    const c = 0.24, x0 = 0.7, y0 = 1.5;
    s.addText('Chunk A', { x: x0, y: 1.15, w: 6 * c, h: 0.3, fontSize: 13, bold: true, color: C.text1, align: 'center', margin: 0, isTextBox: true });
    s.addText('Chunk B', { x: x0 + 6 * c, y: 1.15, w: 6 * c, h: 0.3, fontSize: 13, bold: true, color: C.text1, align: 'center', margin: 0, isTextBox: true });
    const solid = ['011011101011', '110110111111', '101101111011', '011111111111', '110110101101', '101101111111'];
    solid.forEach((r, j) => [...r].forEach((v, i) => s.addShape(pres.shapes.RECTANGLE, { x: x0 + i * c, y: y0 + j * c, w: c, h: c, fill: { color: v === '1' ? (i < 6 ? '7FC99A' : '7FB2E5') : 'FFFFFF' }, line: { color: 'B8BEC8', width: 0.5 }, objectName: 'cell' })));
    s.addShape(pres.shapes.LINE, { x: x0 + 6 * c, y: y0 - 0.08, w: 0, h: 6 * c + 0.16, line: { color: HEX.gpu, width: 3 }, objectName: 'shared border' });
    s.addText('Shared border: a face here is hidden if the block on the other side is solid', { x: 3.85, y: 1.5, w: 2.25, h: 1.44, fontSize: 13.5, color: C.text1, margin: 0, valign: 'middle', isTextBox: true });
    s.addText(bulletList([
      '**World:** a grid of 1×1 to 6×6 chunks, each 96×96×96 voxels',
      '**Border data:** the edge layer of all six neighbours, only 6.9 KB, goes to the GPU with each chunk',
      '**Edits on a border** also mark the neighbour; changed chunks are rebuilt one per frame',
    ], 14), { x: 0.5, y: 3.2, w: 5.6, h: 1.65, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    stat(s, 6.4, 1.1, 3.1, 1.15, '535', 'hidden border faces removed on 2×2 (204,826 vs 205,361 quads)', 'zc', { valueSize: 26 });
    stat(s, 6.4, 2.4, 3.1, 1.15, '36 chunks', '1.82 million quads meshed in 129 ms (GPU direct)', 'zc', { valueSize: 24 });
    stat(s, 6.4, 3.7, 3.1, 1.15, '5 quads', 'per chunk for a block spanning two chunks: no face on the shared plane', 'zc', { valueSize: 24 });
  }

  // ==== IMPLEMENTATION
  {
    const s = slide('CONTENT', 'System', 'Implementation');
    await badge(s, 'FaCode', 'cpu');
    const tech = [['WebGPU', 'GPU access in the browser', 'gpu'], ['WGSL', 'language of the GPU programs', 'gpu'], ['Three.js r185', 'drawing and camera', 'zc'], ['React + Vite', 'interface and build', 'cpu'], ['Node.js', 'tests and scripts', 'bench']];
    tech.forEach(([t, d, key], i) => {
      const x = 0.5 + i * 1.825;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.1, w: 1.7, h: 0.82, rectRadius: 0.08, fill: { color: TINT[key] }, line: { color: COL[key], width: 1.25 }, objectName: 'tech ' + t });
      s.addText([{ text: t, options: { bold: true, fontSize: 13.5, color: HEX[key], breakLine: true } }, { text: d, options: { fontSize: 11, color: HEX.ink } }], { x: x + 0.06, y: 1.1, w: 1.58, h: 0.82, align: 'center', valign: 'middle', margin: 0, isTextBox: true });
    });
    table(s, [
      ['Module', 'Main source file', 'What it does'],
      ['Voxel data', 'src/voxel/ChunkData.js, ChunkManager.js', 'Bit-packed chunks, changed-word tracking, world of 1×1 to 6×6 chunks'],
      ['Scenes', 'src/voxel/scenes.js', 'Terrain, CT skeleton, castle, dam valley'],
      ['Flood simulation', 'src/simulation/ShallowWater.js', 'Water model; its result becomes voxels'],
      ['GPU meshing', 'src/meshing/gpuMeshShader.js', 'The three compute passes in WGSL'],
      ['CPU baseline', 'src/meshing/cpuGreedyMesh.js', 'Classic greedy meshing, used for comparison'],
      ['Zero-copy drawing', 'src/render/DirectRenderBridge.js', 'Shares the GPU buffer with Three.js (drawIndirect)'],
      ['Editing', 'src/interaction/raycastVoxels.js', 'Finds the clicked voxel by walking the grid'],
      ['Benchmarks', 'src/benchmark/', 'Remesh, edit, sweep and merge A/B, with JSON export'],
    ], 0.5, 2.15, 9, [1.6, 3.4, 4.0], { size: 11.5 });
  }

  // ==== UI
  {
    const s = slide('CONTENT', 'Working system', 'The application');
    await badge(s, 'FaDesktop', 'ui');
    pic(s, path.join(SHOT, 'ui_castle.png'), 0.5, 1.1, 6.6, 3.72, { alt: 'Application window showing the castle scene in GPU Direct mode' });
    const callouts = [
      ['Method', 'CPU · GPU + readback · GPU direct'],
      ['Scene', 'terrain, CT skeleton, castle, flood'],
      ['Editing', 'remove or place blocks, explosions of radius 3–24'],
      ['Checks', 'correctness check, four benchmarks, JSON export'],
      ['Live readout', 'average and worst frame time, top right'],
    ];
    callouts.forEach(([t, d], i) => s.addText([{ text: t, options: { bold: true, color: HEX.ui, breakLine: true, fontSize: 14 } }, { text: d, options: { fontSize: 12.5, color: HEX.ink } }],
      { x: 7.3, y: 1.1 + i * 0.75, w: 2.2, h: 0.72, margin: 0, valign: 'top', isTextBox: true }));
    caption(s, 'Castle scene in GPU direct mode: 4 chunks, 14,151 quads', 0.5, 4.86, 6.6);
  }

  // ==== MEDICAL
  {
    const s = slide('CONTENT', 'Working system', 'Application 1: medical imaging');
    await badge(s, 'FaHeartbeat', 'gpu');
    pic(s, path.join(SHOT, 'ct_full.png'), 0.5, 1.05, 4.4, 1.2, { alt: 'Full skeleton from the CT scan' });
    const shots = [['ct_skull.png', 'Before the cut', 0.5], ['ct_cut.png', 'After a virtual cut', 2.78]];
    shots.forEach(([f, t, x]) => { pic(s, path.join(SHOT, f), x, 2.35, 2.12, 1.6, { alt: t }); caption(s, t, x, 3.98, 2.12); });
    [['ct_176.png', 'All bone (≥ 176 HU)'], ['ct_410.png', 'Denser bone (≥ 410 HU)'], ['ct_650.png', 'Hardest bone (≥ 650 HU)']].forEach(([f, t], i) => {
      const x = 5.1 + i * 1.5;
      pic(s, path.join(SHOT, f), x, 1.05, 1.4, 1.06, { alt: t });
      s.addText(t, { x, y: 2.13, w: 1.4, h: 0.36, fontSize: 10, color: C.accent6, align: 'center', valign: 'top', margin: 0, isTextBox: true });
    });
    stat(s, 5.1, 2.6, 2.1, 1.1, '37 ms', 'GPU direct, per density step', 'zc', { valueSize: 24 });
    stat(s, 7.4, 2.6, 2.1, 1.1, '1,015 ms', 'CPU, same step', 'cpu', { valueSize: 24 });
    s.addText(bulletList(['Real whole-body CT, 186,242 bone voxels of 3.3 mm', 'Same 116,463 quads in all three modes'], 12.5), { x: 5.1, y: 3.78, w: 4.4, h: 0.55, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    s.addText(rich('**For visualisation only, not for diagnosis.** Meshing time over 12 chunks, median of 10 steps on the RX 5600 XT; preparing the voxels adds about 40 ms in every mode. HU = Hounsfield units, the density scale of CT.', { fontSize: 11, color: HEX.ink }), { x: 0.5, y: 4.33, w: 9, h: 0.4, margin: 0, valign: 'top', isTextBox: true });
    note(s, 'CT data: Visible Human Project [12]. Courtesy of the U.S. National Library of Medicine. Processed copy; may not be the most current version.', 4.82);
  }

  // ==== GAMING
  {
    const s = slide('CONTENT', 'Working system', 'Application 2: destructible game world');
    await badge(s, 'FaGamepad', 'ui');
    pic(s, path.join(SHOT, 'castle_before.png'), 0.5, 1.05, 4.4, 2.6, { alt: 'Castle before the explosions' });
    pic(s, path.join(SHOT, 'castle_after.png'), 5.1, 1.05, 4.4, 2.6, { alt: 'Castle after six explosions' });
    caption(s, 'Before: hollow walls, towers and floors', 0.5, 3.68, 4.4);
    caption(s, 'After six explosions: 29,128 voxels removed', 5.1, 3.68, 4.4);
    stat(s, 0.5, 4.0, 2.1, 0.85, '4.8 ms', 'GPU direct, per blast', 'zc', { valueSize: 20 });
    stat(s, 2.8, 4.0, 2.1, 0.85, '136 ms', 'CPU, per blast', 'cpu', { valueSize: 20 });
    stat(s, 5.1, 4.0, 2.1, 0.85, '16.7 ms', 'worst frame, GPU direct', 'zc', { valueSize: 20 });
    stat(s, 7.4, 4.0, 2.1, 0.85, '183 ms', 'worst frame, CPU', 'cpu', { valueSize: 20 });
    note(s, 'Median meshing time of 20 seeded explosions of radius 14, one every 250 ms, on the RX 5600 XT. No physics: loose parts stay in the air.', 4.9);
  }

  // ==== ENGINEERING
  {
    const s = slide('CONTENT', 'Working system', 'Application 3: flood simulation');
    await badge(s, 'FaWater', 'cpu');
    [['flood_a.png', 'Dam intact: 115,602 m³ of water'], ['flood_b.png', '4 seconds after the breach'], ['flood_c.png', '14 seconds: the village is flooded']].forEach(([f, t], i) => {
      const x = 0.5 + i * 3.075;
      pic(s, path.join(SHOT, f), x, 1.05, 2.85, 2.217, { alt: t });
      caption(s, t, x, 3.29, 2.85);
    });
    stat(s, 0.5, 3.62, 2.1, 0.85, '10 ms', 'GPU direct water mesh', 'zc', { valueSize: 20 });
    stat(s, 2.8, 3.62, 2.1, 0.85, '330 ms', 'CPU water mesh', 'cpu', { valueSize: 20 });
    s.addText(bulletList(['**Shallow-water model** [15], 1 voxel = 1 m', '**Water follows edits:** blast or build anywhere', '**Worst frame** 16.7 ms on the GPU, 100 ms on the CPU'], 12.5), { x: 5.1, y: 3.6, w: 4.4, h: 0.9, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    note(s, 'Demonstration in an invented valley, not calibrated against a real flood. The water model itself runs on the CPU in every mode (about 2 ms per update). Median time to mesh 4 water chunks, one 9 s run per mode, RX 5600 XT.', 4.6);
  }

  // ==== TESTS 1
  {
    const s = slide('CONTENT', 'Testing', 'System test cases (1/2)');
    await badge(s, 'FaClipboardCheck', 'zc');
    testTable(s, [
      ['TC1', 'Open the page in a WebGPU browser', 'All three modes available', 'CPU, GPU + readback, GPU direct enabled'],
      ['TC2', 'Open the page with WebGPU turned off', 'CPU mode still works, message shown', 'CPU mesh of 50,112 quads; warning shown'],
      ['TC3', 'Generate Mesh in each mode', '50,112 quads in every mode', '50,112 / 50,112 / 50,112'],
      ['TC4', 'Change the world size, 2×2 to 6×6', 'World rebuilt with 4 to 36 chunks', '204,826 quads (2×2) to 1,816,914 (6×6)'],
      ['TC5', 'Left click on a block', 'One voxel removed, chunk remeshed', '1 voxel removed in all three modes'],
      ['TC6', 'Right click on a block', 'One block placed on that face', '1 block placed in all three modes'],
      ['TC7', 'Explosion on a chunk border', 'Both chunks remeshed, no seam', '2 chunks; every quad equal to the CPU mesh'],
      ['TC8', '20 rapid explosions', 'No edit is lost', '25,864 voxels removed in every mode, none pending'],
      ['TC9', 'Run correctness check', 'GPU mesh equals CPU mesh', 'Same quads for 1 chunk and for 2×2'],
      ['TC10', '40³ checkerboard (overfills the buffer)', 'Buffer grows, mesh complete', '192,000 quads, nothing cut off *'],
    ]);
    note(s, '* Failed at first in GPU + readback mode; fixed and retested.', 4.97);
  }

  // ==== TESTS 2
  {
    const s = slide('CONTENT', 'Testing', 'System test cases (2/2)');
    await badge(s, 'FaClipboardCheck', 'zc');
    testTable(s, [
      ['TC11', 'Start a benchmark in a hidden tab', 'Refused with a message', 'Did not start; message shown'],
      ['TC12', 'Sweep: 1×1 to 4×4, 3 modes, 3 runs each', 'All 36 runs finish', '36 of 36 runs finished, JSON exported'],
      ['TC13', 'Export JSON from each benchmark', 'File saved and converts to tables', 'All 4 export types saved and converted'],
      ['TC14', 'Load the CT skeleton', 'All bone voxels shown, same in all modes', '186,242 voxels; 116,463 quads in each mode'],
      ['TC15', 'Move the bone density slider', 'Mesh equals a full rebuild', 'Same quads at 176 and 410 HU in each mode'],
      ['TC16', 'Blast the castle, then reset', 'Hole appears; reset restores it', '885 voxels removed; back to 14,151 quads'],
      ['TC17', 'Return to Terrain', 'Original world and benchmarks back', '50,112 quads; benchmarks enabled again'],
      ['TC18', 'Break the dam in the flood scene', 'Water flows out, none is lost', '115,602 m³ kept; same mesh in each mode'],
      ['TC19', 'Automatic unit tests (npm test)', 'All pass', '21 of 21 pass'],
    ]);
    note(s, 'All cases run on 28 Dec 2026, RX 5600 XT, Chromium-based browser (Brave).', 4.95);
  }

  // ==== DEFECTS
  {
    const s = slide('CONTENT', 'Testing', 'Defects found by testing');
    await badge(s, 'FaBug', 'ui');
    const cols = [
      ['Crash on 4×4 worlds', 'gpu', 'Sweep stopped with “Array buffer allocation failed”; the tab had grown to 6.5 GB.', 'Three.js kept every replaced mesh, and mapped buffers leaked in Chromium 155.', 'One reused mesh per chunk; upload with writeBuffer.', 'Peak 610 MB; 60 remeshes add 5 MB (was 346 MB)'],
      ['Crash on very dense chunks', 'bench', 'TC10 failed in GPU + readback mode instead of growing the buffer.', 'The needed size was not passed back to the code that makes the bigger buffer.', 'Return the requested size with the result.', 'TC10 passes: 192,000 quads'],
      ['Updates stuck', 'cpu', 'After an edit that changed nothing, later edits were not shown.', 'A finished job was remembered as still running.', 'Clear the job only when it has really finished.', 'TC8: 20 rapid edits, none lost'],
    ];
    cols.forEach(([t, key, sym, cause, fix, now], i) => {
      const x = 0.5 + i * 3.075, w = 2.85;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.15, w, h: 3.75, rectRadius: 0.08, fill: { color: TINT[key] }, line: { color: COL[key], width: 1.25 }, objectName: 'defect ' + t });
      s.addText(t, { x: x + 0.16, y: 1.25, w: w - 0.32, h: 0.32, fontSize: 15, bold: true, color: COL[key], margin: 0, isTextBox: true });
      s.addText([['Symptom', sym], ['Cause', cause], ['Fix', fix], ['Now', now]].flatMap(([k, v], j) => [
        { text: k, options: { bold: true, fontSize: 11.5, color: HEX[key], breakLine: true } }, { text: v, options: { fontSize: 12.5, color: HEX.ink, paraSpaceAfter: 5, breakLine: j < 3 } }]),
      { x: x + 0.16, y: 1.62, w: w - 0.32, h: 3.2, margin: 0, valign: 'top', isTextBox: true });
    });
  }

  // ==== NOVELTY
  {
    const s = slide('CONTENT', 'Conclusion', 'Novelty and relevance');
    await badge(s, 'FaLightbulb', 'bench');
    card(s, 0.5, 1.15, 9, 1.3, 'ui', 'What is new', null);
    s.addText(rich('**Bit-run merging** on the GPU, **zero-copy drawing** through Three.js, and **neighbour-aware chunks**, combined in one web page. None of the systems we reviewed rebuilds a triangle mesh on the GPU after an edit, in a browser, without copying it back.', { fontSize: 13.5, color: HEX.ink }), { x: 0.68, y: 1.6, w: 8.64, h: 0.8, margin: 0, valign: 'top', isTextBox: true });
    const items = [
      ['FaHeartbeat', 'gpu', 'Healthcare and education', 'Explore CT anatomy in a browser: teaching, patient explanation, preparing 3D prints. Shown in our demo.'],
      ['FaGamepad', 'ui', 'Games and media', 'Destructible worlds without a download or a console. Shown in our demo.'],
      ['FaWater', 'zc', 'Engineering and safety', 'See how a flood spreads after a dam fails or the ground changes. Shown in our demo.'],
      ['FaMapMarkedAlt', 'bench', 'Mapping and planning', 'Real terrain and LiDAR scans that can be cut and changed. Possible next use.'],
    ];
    for (let i = 0; i < 4; i++) {
      const [ic, key, t, d] = items[i], x = 0.5 + (i % 2) * 4.6, y = 2.75 + Math.floor(i / 2) * 1.1;
      s.addShape(pres.shapes.OVAL, { x, y: y + 0.05, w: 0.55, h: 0.55, fill: { color: COL[key] }, line: { color: COL[key] }, objectName: 'icon circle' });
      s.addImage({ data: await iconPng(ic), x: x + 0.14, y: y + 0.19, w: 0.27, h: 0.27, objectName: 'icon ' + t });
      s.addText(t, { x: x + 0.7, y, w: 3.7, h: 0.3, fontSize: 14.5, bold: true, color: COL[key], margin: 0, isTextBox: true });
      s.addText(d, { x: x + 0.7, y: y + 0.31, w: 3.7, h: 0.65, fontSize: 12.5, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    }
  }

  // ==== CONTRIBUTION
  {
    const s = slide('CONTENT', 'Conclusion', 'Individual contributions');
    await badge(s, 'FaUsers', 'cpu');
    const people = [
      ['Faqqih Mohammed Shehzan', '2AB23CS023', 'cpu', ['**Voxel data layer:** bit-packed 96³ chunks and terrain', '**GPU greedy meshing** in WGSL (Phase 3)', '**Zero-copy drawing** through a shared WebGPU device', '**Live editing:** voxel picking, blocks, explosions', '**Edit benchmark** and GPU timing per pass (Phase 4)']],
      ['Abdul Waris', '2AB23CS005', 'zc', ['**Bit-run merge pass** and its CPU reference', '**Multi-chunk world** with neighbour borders', '**Free-fly camera** and queued remeshing', '**Correctness check,** unit tests, sweep and merge A/B', '**Memory-leak fixes** and technical documentation']],
    ];
    people.forEach(([n, usn, key, list], i) => {
      const x = 0.5 + i * 4.6;
      card(s, x, 1.15, 4.4, 3.55, key, n, null, { titleSize: 17 });
      s.addText(usn, { x: x + 0.18, y: 1.66, w: 4, h: 0.26, fontSize: 12, color: C.accent6, margin: 0, isTextBox: true });
      s.addText(bulletList(list, 14), { x: x + 0.18, y: 2.05, w: 4.05, h: 2.5, color: C.text1, margin: 0, valign: 'top', isTextBox: true });
    });
    note(s, 'Based on the commit history of the project repository.', 4.82);
  }

  // ==== REFERENCES
  {
    const s = slide('CONTENT', 'Conclusion', 'References');
    await badge(s, 'FaBook', 'grey');
    const refs = [
      'Y. Fang, Q. Wang, W. Wang, “Aokana: A GPU-driven voxel rendering framework for open world games,” Proc. ACM CGIT, 8(1), 2025. doi:10.1145/3728299',
      'M. Molenaar, E. Eisemann, “Editing compact voxel representations on the GPU,” Pacific Graphics, 2024. doi:10.2312/pg.20241310',
      'A. Richermoz, F. Neyret, “GigaVoxels DP: Starvation-less render and production…,” High-Performance Graphics, 2024. hal-04654692',
      'A. H. Mahmoud, S. D. Porumbescu, J. D. Owens, “Dynamic mesh processing on the GPU,” ACM Trans. Graph., 44(4), 2025. doi:10.1145/3731162',
      'M. Schütz et al., “GPU-accelerated LOD generation for point clouds,” Comput. Graph. Forum, 42(8), 2023. doi:10.1111/cgf.14877',
      'W. Bi et al., “FusionRender: Harnessing WebGPU’s power…,” Proc. ACM Web Conf., 2024. doi:10.1145/3589334.3645395',
      'C. Bohak et al., “RenderCore – a new WebGPU-based rendering engine for ROOT-EVE,” EPJ Web Conf., 295, 2024. doi:10.1051/epjconf/202429503035',
      'L. Ye, G. Liu et al., “3D model occlusion culling optimization method based on WebGPU computing pipeline,” CSSE, 47(2), 2023. doi:10.32604/csse.2023.041488',
      'C. Zhang, Y. Zhou, L. Zhang, “Voxel-mesh hybrid representation for real-time view synthesis…,” IEEE TVCG, 31(9), 2025. doi:10.1109/TVCG.2024.3502672',
      'M. Lysenko, “Meshing in a Minecraft game,” 0 FPS (blog), 2012. 0fps.net',
      'cgerikj, “binary-greedy-meshing,” GitHub repository. github.com/cgerikj/binary-greedy-meshing',
      'U.S. National Library of Medicine, “The Visible Human Project,” male CT data. nlm.nih.gov/research/visible (accessed Dec. 2026)',
      'W3C, “WebGPU” and “WebGPU Shading Language,” Candidate Recommendation Drafts. w3.org/TR/webgpu, w3.org/TR/WGSL',
      'three.js authors, “three.js – JavaScript 3D library,” release r185. threejs.org',
      'P. D. Bates, M. S. Horritt, T. J. Fewtrell, J. Hydrology, 387, 2010; G. A. M. de Almeida et al., Water Resour. Res., 48, 2012 (flood model)',
    ];
    [refs.slice(0, 7), refs.slice(7)].forEach((part, c) => s.addText(part.map((r, i) => ({ text: `[${c * 7 + i + 1}] ${r}`, options: { breakLine: i < part.length - 1, paraSpaceAfter: 6 } })),
      { x: 0.5 + c * 4.6, y: 1.1, w: 4.4, h: 3.75, fontSize: 10, color: C.text1, margin: 0, valign: 'top', isTextBox: true }));
    note(s, 'The full reference list is in the project report.', 4.9);
  }
