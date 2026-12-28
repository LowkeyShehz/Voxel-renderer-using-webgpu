// The demo scenes (CT skeleton, castle): same meshes from both meshers, and the partial
// rebuild behind the density slider gives the same voxels as building from scratch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { ChunkData } from '../src/voxel/ChunkData.js';
import { ChunkManager } from '../src/voxel/ChunkManager.js';
import { CastleGenerator } from '../src/voxel/CastleGenerator.js';
import { CtVolumeGenerator } from '../src/voxel/CtVolumeGenerator.js';
import { SCENES } from '../src/voxel/scenes.js';
import { cpuGreedyMeshGeneration } from '../src/meshing/cpuGreedyMesh.js';
import { bitGreedyMesh, quadCorners } from '../src/meshing/bitGreedyMerge.js';
import { buildBorderPlanes } from '../src/meshing/neighbourBorders.js';
import { compareQuadKeys, quadKeysFromCorners, quadKeysFromCpuPositions } from '../src/meshing/meshCompare.js';

const scenesDir = new URL('../public/scenes/', import.meta.url);
const volume = {
  ...JSON.parse(readFileSync(new URL('ct-bones.json', scenesDir))),
  data: new Uint8Array(gunzipSync(readFileSync(new URL('ct-bones.bin', scenesDir)))),
};
const ctWorld = () => new ChunkManager({ gridSize: 6, generator: new CtVolumeGenerator(volume, [217, 0, 0]) });
const solidCount = (world) => world.chunks.reduce((n, c) => {
  for (let w of c.data) for (; w !== 0; w &= w - 1) n++;
  return n;
}, 0);

/** Meshes every non-empty chunk both ways; returns the total quad count. */
function assertSameMeshes(world) {
  let quads = 0;
  for (const chunk of world.chunks) {
    if (chunk.data.every((w) => w === 0)) continue;
    const neighbours = world.neighbours(chunk);
    const cpu = cpuGreedyMeshGeneration(chunk, neighbours);
    const bit = bitGreedyMesh(chunk, buildBorderPlanes(neighbours));
    const cmp = compareQuadKeys(
      quadKeysFromCpuPositions(cpu.geometry.attributes.position.array),
      quadKeysFromCorners(bit.map((q) => quadCorners(q.face, q.slice, q.u, q.v, q.w, q.h))),
    );
    assert.ok(cmp.equal, `chunk ${chunk.id}: cpu ${cmp.countA}, bit-run ${cmp.countB}`);
    quads += cpu.quadCount;
  }
  return quads;
}

test('castle: both meshers give the same quads', (t) => {
  const world = new ChunkManager({ gridSize: SCENES.castle.gridSize, generator: new CastleGenerator() });
  t.diagnostic(`castle: ${solidCount(world)} voxels, ${assertSameMeshes(world)} quads`);
});

test('CT skeleton: every bone voxel is placed once and both meshers agree', (t) => {
  const world = ctWorld();
  const bone = volume.data.reduce((n, v) => n + (v > 0), 0);
  assert.equal(solidCount(world), bone);
  t.diagnostic(`CT: ${bone} voxels, ${assertSameMeshes(world)} quads`);
});

test('density slider: a partial rebuild equals a fresh build and marks every changed chunk', () => {
  const world = ctWorld();
  world.chunks.forEach((c) => { c.consumeDirtyRange(); world.clearDirty(c); });
  assert.equal(world.regenerate(), 0, 'nothing changes at the same density');
  assert.equal(world.dirtyChunks.length, 0);

  const before = world.chunks.map((c) => c.data.slice());
  world.generator.minHu = 410;
  const changed = world.regenerate();
  const fresh = ctWorld();
  fresh.generator.minHu = 410;
  fresh.resetTerrain();
  let differing = 0;
  world.chunks.forEach((c, i) => {
    assert.deepEqual(c.data, fresh.chunks[i].data);
    const words = [...c.data.keys()].filter((w) => c.data[w] !== before[i][w]);
    if (words.length === 0) return;
    assert.ok(world.isDirty(c));
    const range = c.consumeDirtyRange();
    assert.deepEqual([range.start, range.end], [words[0], words.at(-1) + 1]); // what the GPU copy receives
    for (const w of words) for (let d = c.data[w] ^ before[i][w]; d !== 0; d &= d - 1) differing++;
  });
  assert.equal(changed, differing);
  assert.ok(world.dirtyChunks.length < world.chunks.length, 'empty chunks are left alone');
});

test('replaceWith: reports the exact box of changed voxels', () => {
  const a = new ChunkData();
  const b = new ChunkData();
  b.set(3, 10, 20, true);
  b.set(95, 12, 40, true);
  assert.deepEqual(a.replaceWith(b.data), { lo: [3, 10, 20], hi: [95, 12, 40], count: 2 });
  assert.equal(a.replaceWith(b.data), null);
});
