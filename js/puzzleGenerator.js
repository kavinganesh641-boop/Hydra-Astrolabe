/**
 * Hydra Astrolabe - Target Alignment & Constellation Puzzle Generator (Phase 5)
 */

import { getDifficultyConfig } from './difficulty.js';

const CONSTELLATION_TITLES = [
  "Hydra's Fang",
  'Celestial Crown',
  'Serpent Spire',
  'Astral Crucible',
  'Orion Gate',
  'Draco Nexus',
  'Vega Meridian',
  'Polaris Arc',
];

/**
 * Normalizes an angle in degrees to [0, 360).
 * @param {number} deg
 */
export function normalizeAngle(deg) {
  return ((deg % 360) + 360) % 360;
}

/**
 * Checks whether a ring's logical desiredAngle matches its targetAngle.
 * @param {{desiredAngle: number, targetAngle: number}} ring
 */
export function isRingAligned(ring) {
  return normalizeAngle(Math.round(ring.desiredAngle)) === normalizeAngle(Math.round(ring.targetAngle));
}

/**
 * Counts how many rings in the array are currently aligned.
 * @param {Array} rings
 */
export function countAlignedRings(rings) {
  return rings.reduce((acc, r) => acc + (isRingAligned(r) ? 1 : 0), 0);
}

/**
 * Generates a guaranteed-solvable astrolabe puzzle for the given difficulty and level.
 * @param {string} difficultyKey
 * @param {number} level
 */
export function generatePuzzle(difficultyKey, level = 1) {
  const cfg = getDifficultyConfig(difficultyKey);
  const step = cfg.rotationStep;
  const totalSteps = Math.floor(360 / step);
  const rings = [];

  // Pick a primary target sector and spread/offset per ring based on difficulty
  const baseTargetStep = Math.floor(Math.random() * totalSteps);

  for (let i = 0; i < cfg.ringCount; i++) {
    // Easy shares closer target angles; Medium/Hard spread targets across the dial
    const spread =
      cfg.id === 'easy'
        ? (i % 2 === 0 ? 0 : 1)
        : cfg.id === 'medium'
          ? i * 2
          : i * 3 + level;

    const targetStep = (baseTargetStep + spread) % totalSteps;
    const targetAngle = normalizeAngle(targetStep * step);

    // Scramble starting angle at least 2 steps away from targetAngle
    const minOffset = 2;
    const maxOffset = Math.max(minOffset + 1, totalSteps - 2);
    const offsetSteps = minOffset + Math.floor(Math.random() * (maxOffset - minOffset + 1));
    const startAngle = normalizeAngle((targetStep + offsetSteps) * step);

    rings.push({
      index: i,
      angle: startAngle,
      desiredAngle: startAngle,
      targetAngle,
      color: cfg.ringColors[i % cfg.ringColors.length],
      rotationSpeed: cfg.rotationSpeed,
      step,
    });
  }

  const constellationName = CONSTELLATION_TITLES[(level - 1 + Math.floor(Math.random() * CONSTELLATION_TITLES.length)) % CONSTELLATION_TITLES.length];

  return {
    level,
    constellationName,
    rings,
  };
}
