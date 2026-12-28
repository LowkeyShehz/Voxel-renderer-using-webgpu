import { CHUNK_SIZE } from './ChunkData.js';

/** Width and depth of the castle scene in voxels (2 x 2 chunks). */
export const CASTLE_SIZE = 2 * CHUNK_SIZE;

// Shapes are applied in order; `add` false carves. Boxes are [min, max) per axis.
const box = (x0, y0, z0, x1, y1, z1, add = true) => ({
  add, lo: [x0, y0, z0], hi: [x1, y1, z1], inside: () => true,
});
/** Vertical cylinder, or a cone when r1 differs from r0 (radius at the top). */
const round = (cx, cz, r0, y0, y1, add = true, r1 = r0) => {
  const r = Math.max(r0, r1);
  return {
    add,
    lo: [Math.floor(cx - r), y0, Math.floor(cz - r)],
    hi: [Math.ceil(cx + r) + 1, y1, Math.ceil(cz + r) + 1],
    inside: (x, y, z) => {
      const at = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0);
      return (x - cx) ** 2 + (z - cz) ** 2 <= at * at;
    },
  };
};

const GROUND = 5;

/** Teeth along the top of a straight wall. axis 0 = runs along x, 2 = along z. */
function battlements(axis, from, to, across0, across1, y) {
  const teeth = [];
  for (let a = from; a < to; a += 8) {
    const b = Math.min(a + 4, to);
    teeth.push(axis === 0 ? box(a, y, across0, b, y + 4, across1) : box(across0, y, a, across1, y + 4, b));
  }
  return teeth;
}

/** Hollow round tower with floors, window slits, a battlement ring and a cone roof. */
function tower(cx, cz, r, top) {
  const s = [round(cx, cz, r, GROUND, top), round(cx, cz, r - 4, GROUND, top - 2, false)];
  for (let y = GROUND + 14; y < top - 6; y += 14) s.push(round(cx, cz, r - 4, y, y + 2));
  for (let y = GROUND + 6; y < top - 8; y += 14) {
    s.push(box(cx - r - 1, y, cz - 1, cx + r + 2, y + 6, cz + 1, false));
    s.push(box(cx - 1, y, cz - r - 1, cx + 1, y + 6, cz + r + 2, false));
  }
  s.push(round(cx, cz, r + 2, top - 2, top + 2), round(cx, cz, r - 1, top + 2, top + 22, true, 0));
  return s;
}

function house(x, z, w, d) {
  const s = [box(x, GROUND, z, x + w, GROUND + 9, z + d), box(x + 2, GROUND, z + 2, x + w - 2, GROUND + 9, z + d - 2, false)];
  s.push(box(x + (w >> 1) - 2, GROUND, z - 1, x + (w >> 1) + 2, GROUND + 6, z + 3, false)); // door
  for (let i = 0; i * 2 < w + 2; i++) s.push(box(x - 1 + i, GROUND + 9 + i, z - 1, x + w + 1 - i, GROUND + 10 + i, z + d + 1));
  return s;
}

function castleShapes() {
  const S = CASTLE_SIZE;
  const [a, b] = [26, S - 26]; // centre lines of the curtain walls
  const m = S / 2;
  const [t, wallTop] = [4, 36]; // half thickness, height
  const shapes = [
    box(0, 0, 0, S, GROUND, S),
    // moat, with a bridge in front of the gate
    box(5, 2, 5, S - 5, GROUND, S - 5, false),
    box(13, 2, 13, S - 13, GROUND, S - 13),
    box(m - 9, 2, S - 14, m + 9, GROUND, S),
    // curtain walls
    box(a - t, GROUND, a - t, b + t, wallTop, a + t),
    box(a - t, GROUND, b - t, b + t, wallTop, b + t),
    box(a - t, GROUND, a - t, a + t, wallTop, b + t),
    box(b - t, GROUND, a - t, b + t, wallTop, b + t),
  ];
  for (const w of [a - t, b + t - 2]) {
    shapes.push(...battlements(0, a, b, w, w + 2, wallTop), ...battlements(2, a, b, w, w + 2, wallTop));
  }
  for (const [x, z] of [[a, a], [b, a], [a, b], [b, b]]) shapes.push(...tower(x, z, 13, 56));

  // gatehouse: two small towers around an arched passage
  shapes.push(box(m - 14, GROUND, b - 9, m + 14, 46, b + 9), ...battlements(0, m - 14, m + 14, b + 7, b + 9, 46));
  shapes.push(box(m - 6, GROUND, b - 10, m + 6, 20, b + 10, false));
  for (let i = 0; i < 6; i++) shapes.push(box(m - 5 + i, 20 + i, b - 10, m + 5 - i, 21 + i, b + 10, false));
  shapes.push(...tower(m - 16, b + 4, 8, 50), ...tower(m + 16, b + 4, 8, 50));

  // keep: a hollow hall with floors, pillars, windows and four corner turrets
  const [k0, k1, keepTop] = [m - 28, m + 28, 64];
  const kz = m - 12;
  const [z0, z1] = [kz - 24, kz + 24];
  shapes.push(box(k0, GROUND, z0, k1, keepTop, z1), box(k0 + 4, GROUND, z0 + 4, k1 - 4, keepTop - 3, z1 - 4, false));
  for (let y = GROUND + 18; y < keepTop - 8; y += 18) shapes.push(box(k0 + 4, y, z0 + 4, k1 - 4, y + 2, z1 - 4));
  for (const x of [m - 12, m + 12]) for (const z of [kz - 10, kz + 10]) shapes.push(round(x, z, 2.5, GROUND, keepTop - 3));
  for (let y = GROUND + 6; y < keepTop - 10; y += 18) {
    for (let x = k0 + 9; x < k1 - 8; x += 11) {
      shapes.push(box(x, y, z0 - 1, x + 4, y + 9, z0 + 5, false), box(x, y, z1 - 5, x + 4, y + 9, z1 + 1, false));
    }
    for (let z = z0 + 9; z < z1 - 8; z += 11) {
      shapes.push(box(k0 - 1, y, z, k0 + 5, y + 9, z + 4, false), box(k1 - 5, y, z, k1 + 1, y + 9, z + 4, false));
    }
  }
  shapes.push(box(m - 5, GROUND, z1 - 5, m + 5, GROUND + 13, z1 + 1, false)); // main door
  shapes.push(...battlements(0, k0, k1, z0, z0 + 2, keepTop), ...battlements(0, k0, k1, z1 - 2, z1, keepTop));
  shapes.push(...battlements(2, z0, z1, k0, k0 + 2, keepTop), ...battlements(2, z0, z1, k1 - 2, k1, keepTop));
  for (const [x, z] of [[k0, z0], [k1, z0], [k0, z1], [k1, z1]]) shapes.push(...tower(x, z, 8, 70));

  shapes.push(...house(40, 118, 20, 14), ...house(134, 116, 18, 16), ...house(40, 140, 16, 12), ...house(136, 140, 18, 12));
  return shapes;
}

/**
 * A castle built from simple shapes, hollow inside so that blasts open up rooms and
 * floors. Deterministic, so every run and every meshing mode gets the same model.
 */
export class CastleGenerator {
  constructor() {
    this.shapes = castleShapes();
  }

  generate(chunk) {
    const origin = [chunk.x, chunk.y, chunk.z].map((c) => c * CHUNK_SIZE);
    for (const { add, lo, hi, inside } of this.shapes) {
      const from = lo.map((v, i) => Math.max(0, v - origin[i]));
      const to = hi.map((v, i) => Math.min(CHUNK_SIZE, v - origin[i]));
      for (let z = from[2]; z < to[2]; z++) {
        for (let y = from[1]; y < to[1]; y++) {
          for (let x = from[0]; x < to[0]; x++) {
            if (inside(x + origin[0], y + origin[1], z + origin[2])) chunk.set(x, y, z, add);
          }
        }
      }
    }
  }
}
