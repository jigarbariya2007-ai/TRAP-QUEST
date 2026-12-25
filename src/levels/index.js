import { parseLevel } from './levelLoader.js';
import { WORLD1_LEVELS } from './world1Forest.js';
import { WORLD2_LEVELS } from './world2Lava.js';
import { WORLD3_LEVELS } from './world3Frozen.js';
import { WORLD4_LEVELS } from './world4Haunted.js';
import { WORLD5_LEVELS } from './world5Cyber.js';

export const RAW_LEVELS = [
  ...WORLD1_LEVELS,
  ...WORLD2_LEVELS,
  ...WORLD3_LEVELS,
  ...WORLD4_LEVELS,
  ...WORLD5_LEVELS,
];

export function buildAllLevels() {
  return RAW_LEVELS.map((def) => parseLevel(def));
}
