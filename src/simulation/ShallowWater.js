const G = 9.81; // m/s^2
const DRY = 1e-3; // m, less water than this does not flow
const THETA = 0.8; // share of a cell's own flow; the rest comes from its neighbours

/**
 * 2D flood model on a square grid of 1 m cells: the local inertial form of the shallow
 * water equations (Bates, Horritt and Fewtrell, J. Hydrology 387, 2010), which is widely
 * used for flood inundation maps, with the smoothing of de Almeida et al. (Water Resources
 * Research 48, 2012), without which calm water starts to slosh by itself. Each cell stores one water depth, so it cannot show
 * splashes, overhangs or pressure, and it is not calibrated against a real flood.
 *
 * Water leaves only through the far edge (z = size - 1); the other edges are walls.
 */
export class ShallowWater {
  constructor(size, { roughness = 0.04 } = {}) {
    this.size = size;
    this.roughness = roughness; // Manning's n
    this.ground = new Float32Array(size * size); // height of the ground, m
    this.depth = new Float64Array(size * size); // water depth, m
    this.qx = new Float64Array(size * size); // flow from (x, z) to (x + 1, z), m^2/s
    this.qz = new Float64Array(size * size); // flow from (x, z) to (x, z + 1), m^2/s
    this._qx = new Float64Array(size * size); // flows of the step before
    this._qz = new Float64Array(size * size);
    this._scale = new Float64Array(size * size);
    this.drained = 0; // m^3 that left through the far edge
  }

  volume() {
    return this.depth.reduce((a, b) => a + b, 0);
  }

  /** New flow from cell a to b. q = flow before, around = flows before it and after it, added. */
  _flow(q, around, a, b, dt) {
    const { ground, depth } = this;
    const levelA = ground[a] + depth[a];
    const levelB = ground[b] + depth[b];
    const hf = Math.max(levelA, levelB) - Math.max(ground[a], ground[b]); // depth that can flow
    if (hf <= DRY || (depth[a] <= DRY && depth[b] <= DRY)) return 0;
    const friction = (G * dt * this.roughness ** 2 * Math.abs(q)) / (hf * hf * Math.cbrt(hf));
    const smooth = THETA * q + ((1 - THETA) / 2) * around;
    const next = (smooth - G * hf * dt * (levelB - levelA)) / (1 + friction);
    const limit = hf * Math.sqrt(G * hf); // no faster than a free wave
    return Math.max(-limit, Math.min(limit, next));
  }

  _step(dt) {
    [this.qx, this._qx, this.qz, this._qz] = [this._qx, this.qx, this._qz, this.qz];
    const { size: n, depth, qx, qz, _qx: px, _qz: pz, _scale: scale } = this;
    for (let z = 0, i = 0; z < n; z++) {
      for (let x = 0; x < n; x++, i++) {
        qx[i] = x < n - 1 ? this._flow(px[i], (x > 0 ? px[i - 1] : 0) + px[i + 1], i, i + 1, dt) : 0;
        // Far edge: water runs off freely
        qz[i] = z < n - 1 ? this._flow(pz[i], (z > 0 ? pz[i - n] : 0) + pz[i + n], i, i + n, dt) : depth[i] * Math.sqrt(G * depth[i]);
      }
    }
    // A cell cannot give away more water than it holds.
    for (let z = 0, i = 0; z < n; z++) {
      for (let x = 0; x < n; x++, i++) {
        const out = Math.max(0, qx[i]) + Math.max(0, qz[i])
          + (x > 0 ? Math.max(0, -qx[i - 1]) : 0) + (z > 0 ? Math.max(0, -qz[i - n]) : 0);
        scale[i] = out * dt > depth[i] ? depth[i] / (out * dt) : 1;
      }
    }
    let moved = 0;
    for (let z = 0, i = 0; z < n; z++) {
      for (let x = 0; x < n; x++, i++) {
        if (qx[i] !== 0) {
          qx[i] *= qx[i] > 0 ? scale[i] : scale[i + 1];
          depth[i] -= qx[i] * dt;
          depth[i + 1] += qx[i] * dt;
          moved = Math.max(moved, Math.abs(qx[i]));
        }
        if (qz[i] !== 0) {
          const last = z === n - 1;
          qz[i] *= qz[i] > 0 ? scale[i] : scale[i + n];
          depth[i] -= qz[i] * dt;
          if (last) this.drained += qz[i] * dt;
          else depth[i + n] += qz[i] * dt;
          moved = Math.max(moved, Math.abs(qz[i]));
        }
        if (depth[i] < 0) depth[i] = 0; // rounding only
      }
    }
    return moved;
  }

  /**
   * Moves the water on by `seconds`, in as many steps as stability needs.
   * @returns {number} the strongest flow in the last step, m^2/s (0 = still water)
   */
  advance(seconds) {
    let moved = 0;
    for (let left = seconds; left > 1e-9;) {
      let deepest = DRY;
      for (const d of this.depth) if (d > deepest) deepest = d;
      const dt = Math.min(left, 0.5 / Math.sqrt(G * deepest));
      moved = this._step(dt);
      left -= dt;
    }
    return moved;
  }
}
