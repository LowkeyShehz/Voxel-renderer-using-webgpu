import { CHUNK_SIZE } from './ChunkData.js';

/** Width and depth of the flood scene in voxels (2 x 2 chunks, 1 voxel = 1 m). */
export const VALLEY_SIZE = 2 * CHUNK_SIZE;

const DAM = { crest: 50, thickness: 7, waterLevel: 45 };
/** z of the dam's upstream face: an arch that bends towards the water. */
const damFace = (x) => Math.round(52 + 14 * ((x - 96) / 96) ** 2);

/** Where "Break the dam" blasts. */
export const DAM_BREACH = { x: 96, y: 34, z: damFace(96) + 3, radius: 17 };

// Houses downstream: x, z, width, depth, wall height
const HOUSES = [
  [84, 98, 10, 9, 7], [104, 102, 9, 11, 6], [70, 112, 9, 9, 6], [90, 118, 11, 9, 8],
  [112, 122, 9, 9, 6], [78, 134, 10, 10, 7], [100, 138, 9, 9, 6], [118, 144, 10, 9, 7],
  [86, 154, 9, 11, 6], [106, 160, 11, 9, 8], [72, 166, 9, 9, 6],
];

/** Valley with an arch dam and a village below it. Every column is solid up to its height. */
export class DamValleyGenerator {
  constructor() {
    const n = VALLEY_SIZE;
    this.heights = new Uint8Array(n * n);
    this.waterLevel = DAM.waterLevel;
    for (let z = 0; z < n; z++) {
      for (let x = 0; x < n; x++) {
        const side = (x - 96 - 8 * Math.sin(z / 28)) / 96;
        const bumps = 1.6 * Math.sin(x * 0.17 + z * 0.05) * Math.cos(z * 0.13) + 1.1 * Math.sin(x * 0.31 - z * 0.23);
        const ground = 9 + 9 * (1 - z / n) + 78 * side * side + bumps;
        const face = damFace(x);
        const h = z >= face && z < face + DAM.thickness ? Math.max(ground, DAM.crest) : ground;
        this.heights[z * n + x] = Math.min(CHUNK_SIZE - 4, Math.round(h));
      }
    }
    for (const [hx, hz, w, d, wall] of HOUSES) {
      const base = this.heights[(hz + (d >> 1)) * n + hx + (w >> 1)];
      for (let z = 0; z < d; z++) {
        for (let x = 0; x < w; x++) {
          const roof = Math.min(x, w - 1 - x);
          const i = (hz + z) * n + hx + x;
          this.heights[i] = Math.max(this.heights[i], base + wall + roof);
        }
      }
    }
  }

  /** Water surface height at the start, or 0 where there is none (downstream of the dam). */
  initialWaterLevel(x, z) {
    return z < damFace(x) ? this.waterLevel : 0;
  }

  generate(chunk) {
    const [ox, oz] = [chunk.x * CHUNK_SIZE, chunk.z * CHUNK_SIZE];
    for (let z = 0; z < CHUNK_SIZE; z++) {
      for (let x = 0; x < CHUNK_SIZE; x++) {
        const top = this.heights[(z + oz) * VALLEY_SIZE + x + ox];
        for (let y = 0; y < top; y++) chunk.set(x, y, z, true);
      }
    }
  }
}
