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
 * Uses reverse scrambling so even coupled-ring waves remain 100% solvable.
 * @param {string} difficultyKey
 * @param {number} level
 * @param {[number, number] | null} coupledPair
 */
export function generatePuzzle(difficultyKey, level = 1, coupledPair = null) {
  const cfg = getDifficultyConfig(difficultyKey);
  const step = cfg.rotationStep;
  const totalSteps = Math.floor(360 / step);
  const rings = [];

  const baseTargetStep = Math.floor(Math.random() * totalSteps);

  for (let i = 0; i < cfg.ringCount; i++) {
    const spread =
      cfg.id === 'easy'
        ? (i % 2 === 0 ? 0 : 1)
        : cfg.id === 'medium'
          ? i * 2
          : i * 3 + level;

    const targetStep = (baseTargetStep + spread) % totalSteps;
    const targetAngle = normalizeAngle(targetStep * step);

    rings.push({
      index: i,
      angle: targetAngle,
      desiredAngle: targetAngle,
      targetAngle,
      color: cfg.ringColors[i % cfg.ringColors.length],
      rotationSpeed: cfg.rotationSpeed,
      step,
      locked: false,
    });
  }

  // Scramble by applying valid random step moves in reverse
  const scrambleMoves = cfg.ringCount * 3 + level;
  for (let m = 0; m < scrambleMoves; m++) {
    const idx = m % cfg.ringCount;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const delta = dir * step;
    rings[idx].desiredAngle = normalizeAngle(rings[idx].desiredAngle + delta);

    if (coupledPair && idx === coupledPair[0] && rings[coupledPair[1]]) {
      rings[coupledPair[1]].desiredAngle = normalizeAngle(rings[coupledPair[1]].desiredAngle + delta);
    }
  }

  // Ensure at least one ring starts unaligned
  if (rings.every((r) => isRingAligned(r)) && rings.length > 0) {
    rings[0].desiredAngle = normalizeAngle(rings[0].desiredAngle + step * 2);
  }

  rings.forEach((r) => {
    r.angle = r.desiredAngle;
  });

  const constellationName = CONSTELLATION_TITLES[(level - 1 + Math.floor(Math.random() * CONSTELLATION_TITLES.length)) % CONSTELLATION_TITLES.length];

  return {
    level,
    constellationName,
    rings,
  };
}
