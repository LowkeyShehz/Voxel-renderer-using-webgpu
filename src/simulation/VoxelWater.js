import { CHUNK_SIZE } from '../voxel/ChunkData.js';
import { ChunkManager } from '../voxel/ChunkManager.js';
import { ShallowWater } from './ShallowWater.js';

const ROW_WORDS = CHUNK_SIZE / 32;

/**
 * Couples the flood model to voxels: reads the ground's height from a voxel world, and
 * keeps the water as a second voxel world of the same size, so it goes through the same
 * meshers as everything else.
 */
export class VoxelWater {
  /** @param {ChunkManager} groundWorld  its generator gives `initialWaterLevel(x, z)` */
  constructor(groundWorld) {
    this.groundWorld = groundWorld;
    this.size = groundWorld.gridSize * CHUNK_SIZE;
    this.reset();
    this.world = new ChunkManager({ gridSize: groundWorld.gridSize, generator: this });
  }

  /** Back to the starting water. Call syncVoxels() afterwards. */
  reset() {
    this.flow = new ShallowWater(this.size);
    this.readGround();
    const { ground, depth } = this.flow;
    const { generator } = this.groundWorld;
    for (let i = 0; i < depth.length; i++) {
      depth[i] = Math.max(0, generator.initialWaterLevel(i % this.size, Math.floor(i / this.size)) - ground[i]);
    }
  }

  /**
   * Reads the ground again after an edit. A column counts as solid up to its first gap, so
   * water can run through a hole in the dam even if some of the wall is left above it.
   */
  readGround() {
    const { ground } = this.flow;
    for (const chunk of this.groundWorld.chunks) {
      const [ox, , oz] = this.groundWorld.origin(chunk);
      for (let z = 0; z < CHUNK_SIZE; z++) {
        for (let x = 0; x < CHUNK_SIZE; x++) {
          const bit = 1 << (x & 31);
          let word = z * CHUNK_SIZE * ROW_WORDS + (x >> 5);
          let y = 0;
          for (; y < CHUNK_SIZE && chunk.data[word] & bit; y++) word += ROW_WORDS;
          ground[(z + oz) * this.size + x + ox] = y;
        }
      }
    }
  }

  /** Fills a water chunk from the flood model (ChunkManager generator). */
  generate(chunk) {
    const { ground, depth } = this.flow;
    const [ox, oz] = [chunk.x * CHUNK_SIZE, chunk.z * CHUNK_SIZE];
    for (let z = 0; z < CHUNK_SIZE; z++) {
      for (let x = 0; x < CHUNK_SIZE; x++) {
        const i = (z + oz) * this.size + x + ox;
        const top = Math.min(CHUNK_SIZE, ground[i] + Math.ceil(depth[i] - 0.25)); // hide films under 25 cm
        const bit = 1 << (x & 31);
        let word = (z * CHUNK_SIZE + ground[i]) * ROW_WORDS + (x >> 5);
        for (let y = ground[i]; y < top; y++, word += ROW_WORDS) chunk.data[word] |= bit;
      }
    }
    // Never inside solid ground (what is left of a wall above a hole)
    const solid = this.groundWorld.getChunk(chunk.x, chunk.y, chunk.z).data;
    for (let w = 0; w < solid.length; w++) chunk.data[w] &= ~solid[w];
    chunk.markAllDirty();
  }

  /** Brings the water voxels up to date; returns how many changed. */
  syncVoxels() {
    return this.world.regenerate();
  }
}
