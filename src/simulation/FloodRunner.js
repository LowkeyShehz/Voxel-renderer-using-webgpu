import { MeshController } from '../meshing/MeshController.js';
import { VoxelWater } from './VoxelWater.js';

const WATER_COLOR = 0x3aa0e8;
const MAX_STEP_S = 0.1; // slower updates run in slow motion instead of jumping
const STILL_FLOW = 0.02; // m^2/s

/** Runs the flood in the page: simulate, update the water voxels, remesh them, repeat. */
export class FloodRunner {
  /**
   * @param {object} opts
   * @param {MeshController} opts.ground   controller of the ground world
   * @param {() => string} opts.getMode    current meshing mode
   * @param {() => boolean} opts.isPaused  true while something else is being measured
   * @param {(status: object) => void} opts.onUpdate
   * @param {(err: Error) => void} opts.onError
   */
  constructor({ ground, getMode, isPaused, onUpdate, onError }) {
    Object.assign(this, { ground, getMode, isPaused, onUpdate });
    this.water = new VoxelWater(ground.world);
    this.controller = new MeshController({
      scene: ground.scene, mesher: ground.mesher, bridge: ground.bridge, world: this.water.world,
    });
    this.controller.setColor(WATER_COLOR);
    for (const m of Object.values(this.controller.materials)) {
      m.transparent = true;
      m.opacity = 0.8;
    }
    this.seconds = 0; // simulated
    this.flowing = false;
    this._groundChanged = false;
    this._disposed = false;
    this._done = this._loop().catch((err) => { if (!this._disposed) onError(err); });
  }

  /** Call after the ground was edited. */
  groundChanged() {
    this._groundChanged = true;
    this.flowing = true;
  }

  /** Call after the ground was restored. */
  reset() {
    this.water.reset();
    this.seconds = 0;
    this.flowing = true; // one pass, to show it
    this._groundChanged = false;
  }

  async _loop() {
    let last = performance.now();
    await this._remesh();
    while (!this._disposed) {
      await new Promise((resolve) => { requestAnimationFrame(resolve); });
      const now = performance.now();
      const dt = Math.min(MAX_STEP_S, (now - last) / 1000);
      last = now;
      if (this._disposed || !this.flowing || this.isPaused()) continue;
      if (this._groundChanged) {
        this._groundChanged = false;
        this.water.readGround();
      }
      const flow = this.water.flow.advance(dt);
      this.seconds += dt;
      const simMs = performance.now() - now;
      this.water.syncVoxels();
      const voxelMs = performance.now() - now - simMs;
      this.flowing = this._groundChanged || flow > STILL_FLOW;
      await this._remesh({ simMs, voxelMs });
    }
  }

  async _remesh(times = {}) {
    const mode = this.getMode();
    // On the GPU the chunks go together, so the water has no step between them.
    const r = await this.controller.remeshDirty(mode, { spread: mode === 'cpu' });
    if (this._disposed) return;
    const { flow } = this.water;
    this.onUpdate({
      ...times, mode, meshMs: r.totalMs, chunks: r.chunks, quads: this.controller.shownQuadCount(),
      seconds: this.seconds, flowing: this.flowing, volume: flow.volume(), drained: flow.drained,
    });
  }

  async dispose() {
    this._disposed = true;
    await this._done; // the loop may be waiting for the GPU
    this.controller.dispose();
  }
}
