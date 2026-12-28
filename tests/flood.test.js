// The flood scene: the water model keeps its water, and its voxels fit the ground and mesh
// the same way on both meshers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ShallowWater } from '../src/simulation/ShallowWater.js';
import { VoxelWater } from '../src/simulation/VoxelWater.js';
import { ChunkManager } from '../src/voxel/ChunkManager.js';
import { DamValleyGenerator, DAM_BREACH } from '../src/voxel/DamValleyGenerator.js';
import { cpuGreedyMeshGeneration } from '../src/meshing/cpuGreedyMesh.js';
import { bitGreedyMesh, quadCorners } from '../src/meshing/bitGreedyMerge.js';
import { buildBorderPlanes } from '../src/meshing/neighbourBorders.js';
import { compareQuadKeys, quadKeysFromCorners, quadKeysFromCpuPositions } from '../src/meshing/meshCompare.js';

const near = (a, b, tolerance, what) => assert.ok(Math.abs(a - b) <= tolerance, `${what}: ${a} vs ${b}`);

test('water model: a lake over uneven ground stays still', () => {
  const w = new ShallowWater(24);
  w.ground.forEach((_, i) => { w.ground[i] = i % 5; w.depth[i] = 8 - (i % 5); });
  w.depth.fill(0, 23 * 24); // dry last row, behind a wall, so nothing drains
  w.ground.fill(20, 22 * 24);
  w.depth.fill(0, 22 * 24);
  const before = w.depth.slice();
  assert.equal(w.advance(5), 0);
  assert.deepEqual(w.depth, before);
});

test('water model: water spreads to one level in a closed basin and none is lost', () => {
  const w = new ShallowWater(24);
  w.ground.fill(20, 23 * 24); // wall in front of the open edge
  for (let i = 0; i < 23 * 24; i++) if (i % 24 < 12) w.depth[i] = 6;
  const start = w.volume();
  w.advance(400);
  near(w.volume(), start, start * 1e-9, 'volume');
  assert.equal(w.drained, 0);
  for (let i = 0; i < 23 * 24; i++) near(w.depth[i], 3, 0.05, `depth at ${i}`);
});

test('flood scene: the dam holds until it is broken, then the village floods', (t) => {
  const world = new ChunkManager({ gridSize: 2, generator: new DamValleyGenerator() });
  const water = new VoxelWater(world);
  const start = water.flow.volume();
  const downstream = () => water.flow.depth.slice(80 * water.size).filter((d) => d > 0.25).length;
  assert.ok(start > 50_000);
  assert.equal(water.flow.advance(2), 0, 'still water behind the dam');
  assert.equal(water.syncVoxels(), 0);

  world.carveSphere(DAM_BREACH.x, DAM_BREACH.y, DAM_BREACH.z, DAM_BREACH.radius);
  water.readGround();
  water.flow.advance(12);
  assert.ok(water.syncVoxels() > 0);
  assert.ok(downstream() > 1000, `flooded cells: ${downstream()}`);
  near(water.flow.volume() + water.flow.drained, start, start * 1e-9, 'volume + drained');
  assert.ok(water.flow.depth.every((d) => d >= 0 && Number.isFinite(d)));

  let quads = 0;
  for (const chunk of water.world.chunks) {
    const ground = world.getChunk(chunk.x, chunk.y, chunk.z);
    assert.ok(chunk.data.every((w, i) => (w & ground.data[i]) === 0), 'no water inside the ground');
    const neighbours = water.world.neighbours(chunk);
    const cpu = cpuGreedyMeshGeneration(chunk, neighbours);
    const bit = bitGreedyMesh(chunk, buildBorderPlanes(neighbours));
    assert.ok(compareQuadKeys(
      quadKeysFromCpuPositions(cpu.geometry.attributes.position.array),
      quadKeysFromCorners(bit.map((q) => quadCorners(q.face, q.slice, q.u, q.v, q.w, q.h))),
    ).equal, `chunk ${chunk.id}`);
    quads += cpu.quadCount;
  }
  t.diagnostic(`${Math.round(start)} m3 at the start, ${downstream()} cells flooded after 12 s, ${quads} water quads`);
});
