import { CHUNK_SIZE } from './ChunkData.js';

/**
 * Fills chunks from a CT density volume: a voxel is solid where the scan is at least
 * `minHu` (Hounsfield units, the scanner's density scale). The volume holds bone only;
 * see scripts/pack-ct-volume.py for how it was made.
 */
export class CtVolumeGenerator {
  /**
   * @param {{ size: [number, number, number], data: Uint8Array, huBase: number, huStep: number, huMin: number }} volume
   *   data is x fastest, then y (up), then z; 0 = not bone, else HU = huBase + value * huStep
   * @param {[number, number, number]} offset  world voxel where the volume's corner is placed
   */
  constructor(volume, offset = [0, 0, 0]) {
    this.volume = volume;
    this.offset = offset;
    this.minHu = volume.huMin;
  }

  generate(chunk) {
    const { size: [sx, sy, sz], data, huBase, huStep } = this.volume;
    const threshold = Math.max(1, Math.ceil((this.minHu - huBase) / huStep));
    // Volume coordinate of this chunk's voxel (0, 0, 0)
    const [bx, by, bz] = [chunk.x, chunk.y, chunk.z].map((c, a) => c * CHUNK_SIZE - this.offset[a]);
    const from = (b) => Math.max(0, -b);
    const to = (b, s) => Math.min(CHUNK_SIZE, s - b);
    for (let z = from(bz); z < to(bz, sz); z++) {
      for (let y = from(by); y < to(by, sy); y++) {
        const row = (z + bz) * sx * sy + (y + by) * sx + bx;
        for (let x = from(bx); x < to(bx, sx); x++) {
          if (data[row + x] >= threshold) chunk.set(x, y, z, true);
        }
      }
    }
  }
}

/** Loads public/scenes/ct-bones.{json,bin} (the .bin is gzip-compressed). */
export async function loadCtVolume(baseUrl) {
  const get = async (name) => {
    const res = await fetch(`${baseUrl}scenes/${name}`);
    if (!res.ok) throw new Error(`Could not load the CT scan (${name}: ${res.status}).`);
    return res;
  };
  const [meta, packed] = await Promise.all([
    get('ct-bones.json').then((r) => r.json()),
    get('ct-bones.bin').then((r) => r.blob()),
  ]);
  const stream = packed.stream().pipeThrough(new DecompressionStream('gzip'));
  const data = new Uint8Array(await new Response(stream).arrayBuffer());
  const [x, y, z] = meta.size;
  if (data.length !== x * y * z) throw new Error('The CT scan file is damaged (unexpected size).');
  return { ...meta, data };
}
