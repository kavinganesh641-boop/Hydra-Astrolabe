/**
 * Hydra Astrolabe - Beam & Starlight Alignment Logic (Phase 7)
 * Computes starlight rays from the central core through ring notches
 * to outer target constellation beacons.
 */

import { isRingAligned, normalizeAngle } from './puzzleGenerator.js';

/**
 * Returns the shortest angular difference in degrees [0, 180].
 * @param {number} a
 * @param {number} b
 */
export function angularDistance(a, b) {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return diff > 180 ? 360 - diff : diff;
}

/**
 * Computes beam states for all rings.
 * Each beam originates from the core toward ring.targetAngle.
 * If the ring's visual notch is aligned within 3°, the beam pierces through
 * to the outer rim; otherwise it terminates at the ring's radius.
 *
 * @param {Array} rings
 * @param {(index: number) => number} getRingRadius
 * @param {number} maxRadius
 */
export function computeBeamStates(rings, getRingRadius, maxRadius) {
  const beams = [];
  let alignedCount = 0;

  rings.forEach((ring, idx) => {
    const logicalAligned = isRingAligned(ring);
    const visualAligned = angularDistance(ring.angle, ring.targetAngle) <= 3;
    if (logicalAligned) alignedCount += 1;

    const ringR = getRingRadius(idx);
    const endRadius = visualAligned ? maxRadius : ringR;

    beams.push({
      ringIndex: idx,
      angle: ring.targetAngle,
      ringRadius: ringR,
      endRadius,
      isAligned: visualAligned,
      logicalAligned,
      color: visualAligned ? '#34d399' : ring.color,
    });
  });

  return {
    beams,
    alignedCount,
    totalCount: rings.length,
    allAligned: rings.length > 0 && alignedCount === rings.length,
  };
}
