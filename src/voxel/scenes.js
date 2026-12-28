import { CHUNK_SIZE } from './ChunkData.js';
import { TerrainGenerator } from './TerrainGenerator.js';
import { CastleGenerator } from './CastleGenerator.js';
import { DamValleyGenerator } from './DamValleyGenerator.js';
import { CtVolumeGenerator, loadCtVolume } from './CtVolumeGenerator.js';

/**
 * What can be shown in the world. The meshing code is the same for all of them; only
 * the voxels differ. `terrain` is the default and the only scene the scripted
 * benchmarks run on, so their results stay comparable with the reported ones.
 *
 *   gridSize  - fixed world size, or null when the user chooses it
 *   color     - surface colour, or null to colour by meshing mode
 *   view      - camera { position, target } in voxels, or null for the default framing
 *   create    - (may load files) returns the chunk generator
 */
export const SCENES = {
  terrain: {
    label: 'Terrain',
    about: null,
    gridSize: null,
    color: null,
    view: null,
    create: async () => new TerrainGenerator(),
  },
  ct: {
    label: 'CT skeleton (medical)',
    about: 'Real CT scan of a whole body, bone only, about 3.3 mm per voxel. Visualisation only, not for diagnosis.',
    gridSize: 6,
    color: 0xe8dcc0,
    view: { position: [510, 330, 345], target: [288, 20, 345] },
    create: async (baseUrl) => {
      ctVolume ??= loadCtVolume(baseUrl).catch((err) => {
        ctVolume = null; // let the next attempt retry
        throw err;
      });
      const volume = await ctVolume;
      const middle = (6 * CHUNK_SIZE) / 2;
      return new CtVolumeGenerator(volume, [Math.round(middle - volume.size[0] / 2), 0, 0]);
    },
  },
  castle: {
    label: 'Destructible castle (gaming)',
    about: 'Hollow walls, towers and floors: use Explosion to break in. There is no physics, so loose parts stay in the air.',
    gridSize: 2,
    color: 0xb9b2a5,
    view: { position: [182, 118, 262], target: [78, 20, 96] },
    create: async () => new CastleGenerator(),
  },
  flood: {
    label: 'Dam-break flood (engineering)',
    about: 'Shallow-water flood simulation, 1 voxel = 1 m. Break the dam, or blast and build anywhere: the water follows the new ground. For demonstration, not calibrated against a real flood.',
    gridSize: 2,
    color: 0xa39a7c,
    view: { position: [212, 158, 268], target: [84, 4, 104] },
    create: async () => new DamValleyGenerator(),
  },
};

let ctVolume = null; // promise, loaded once

/** Density slider range for the CT scene, in Hounsfield units. */
export const CT_HU_RANGE = { min: 176, max: 650, step: 6 };
