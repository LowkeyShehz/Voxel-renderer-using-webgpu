# System test record

Run on 28 December 2026 on the AMD Radeon RX 5600 XT, Linux, Brave (Chromium-based) in headless
mode, driven by a script that used the real page: its menus and buttons, and real mouse clicks for
TC5 and TC6. TC7, TC8, TC10 and TC16 called the engine functions behind the buttons directly, so
that the same positions could be used in all three modes.

"Equal to the CPU mesh" means the number of quads matched a fresh CPU mesh of the same world, unless
a full comparison of every quad is mentioned.

| TC | Test | Expected | Actual | Status |
|---|---|---|---|---|
| TC1 | Open the page in a WebGPU browser | All three modes available | CPU, GPU + readback and GPU direct enabled | Pass |
| TC2 | Open the page with WebGPU turned off (`navigator.gpu` removed) | CPU mode works, message shown | CPU mesh of 50,112 quads; "WebGPU is not supported on this browser"; GPU modes disabled | Pass |
| TC3 | Generate Mesh in each mode, 1×1 | 50,112 quads in every mode | 50,112 / 50,112 / 50,112 | Pass |
| TC4 | World size 2×2 to 6×6 (GPU direct) | World rebuilt and meshed | 204,826 · 446,399 · 817,291 · 1,251,263 · 1,816,914 quads | Pass |
| TC5 | Left click on a block | One voxel removed, chunk remeshed | 1 voxel removed in each mode, nothing left pending | Pass |
| TC6 | Right click on a block | One block placed on that face | 1 block placed in each mode, nothing left pending | Pass |
| TC7 | Explosion on a chunk border, 2×2 | Both chunks remeshed, no seam | 7,153 voxels removed; 2 chunks remeshed; 205,834 quads in each mode. In GPU + readback mode every quad of all 4 chunks was compared and matched | Pass |
| TC8 | 20 explosions, 15 ms apart, 2×2 | No edit is lost | 25,864 voxels removed in each mode, nothing pending, 206,902 quads, equal to the CPU mesh | Pass |
| TC9 | Run correctness check | GPU mesh equals CPU mesh | Same quad set for both merge versions, 1 chunk (50,112) and 2×2 (204,826) | Pass |
| TC10 | 40³ checkerboard | Buffer grows, mesh complete | **First run failed** in GPU + readback mode (see below). After the fix: 192,000 quads, not cut off, in both GPU modes; every readback quad matched | Pass (after fix) |
| TC11 | Start a benchmark in a hidden tab | Refused with a message | Edit benchmark and sweep both refused. The sweep was also refused once in a tab that really was in the background | Pass |
| TC12 | Sweep: 1×1 to 4×4, 3 modes, 3 runs each (production build) | All 36 runs finish | 36 of 36 runs finished, none marked unreliable, JSON exported. Other programs were running at the time, so its timings are not used as results | Pass |
| TC13 | Export JSON from each benchmark | File saved and converts to tables | Mesh runs, merge A/B, edit benchmark and sweep saved; all converted by `scripts/benchmarks-to-md.mjs` | Pass |
| TC14 | Load the CT skeleton | All bone voxels, same mesh in all modes | 186,242 voxels; 116,463 quads in each mode | Pass |
| TC15 | Move the bone density slider | Mesh equals a full rebuild | 89,806 quads at 410 HU and 116,463 at 176 HU in each mode | Pass |
| TC16 | Blast the castle, then reset | Hole appears; reset restores it | 885 voxels removed, 14,331 quads, equal to the CPU mesh; 14,151 after reset | Pass |
| TC17 | Return to Terrain | Original world and benchmarks back | 50,112 quads; benchmark buttons enabled again | Pass |
| TC18 | Break the dam in the flood scene | Water flows out, none is lost, same mesh in all modes | 115,602 m³ before and after (including what left the valley) in each mode; quads equal to a fresh CPU mesh; reset and scene change during the flood work | Pass |
| TC19 | `npm test` | All pass | 21 of 21 | Pass |

## Defects found in this run

**TC10, GPU + readback mode.** `meshWithReadback()` did not return `requestedVertices`, so the bigger
buffer was requested with an invalid size and WebGPU raised an error. Fixed in
`src/meshing/gpuMeshPipeline.js`. GPU direct mode was not affected. No benchmark was affected
either: the terrain has never needed more than the default buffer.

**Water model.** The first version failed its own unit test: water in a closed basin sloshed higher
and higher instead of settling. Fixed with the smoothing of de Almeida et al. (2012); the test now
ends with a level surface and no lost water.

TC1 to TC11 and TC13 to TC17 were run again after the flood scene was added. The full sweep (TC12)
was not; the benchmark code itself did not change.

## Timing of the demo scenes

Raw numbers: `benchmarks/phase5/demo-scenes-2026-12-28.json` (one session).

| | CPU | GPU + readback | GPU direct |
|---|---:|---:|---:|
| Castle, meshing per blast (r = 14) | 135.7 ms | 8.6 ms | 4.8 ms |
| Castle, worst frame | 183.3 ms | 16.7 ms | 16.7 ms |
| CT, meshing per density step (12 chunks) | 1,015 ms | 80.9 ms | 37.0 ms |
| CT, worst frame | 216.7 ms | 33.3 ms | 33.3 ms |
| Flood, meshing the water once (4 chunks) | 330 ms | 21.8 ms | 10.1 ms |
| Flood, worst frame in 9 s | 100 ms | 16.7 ms | 16.7 ms |

A density step also spends about 40 ms preparing the voxels on the CPU in every mode, which is why
the GPU modes miss a frame there.
