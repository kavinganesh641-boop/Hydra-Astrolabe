/**
 * Hydra Astrolabe - Hydra Head Mechanics (Phase 6)
 * Manages multi-head threats orbiting the outer rim, scaled by difficulty.
 */

import { isRingAligned } from './puzzleGenerator.js';

const CHARGE_RATES = {
  easy: 4.5,
  medium: 7.5,
  hard: 11.5,
};

export class HydraManager {
  constructor() {
    this.heads = [];
    this.difficulty = 'easy';
  }

  /**
   * Initializes Hydra heads for the given difficulty and head count.
   * @param {string} difficultyKey
   * @param {number} headCount
   */
  reset(difficultyKey, headCount) {
    this.difficulty = difficultyKey;
    this.heads = [];

    for (let i = 0; i < headCount; i++) {
      this.heads.push({
        id: i,
        orbitAngle: (i * 360) / headCount,
        orbitSpeed: difficultyKey === 'hard' ? 14 : difficultyKey === 'medium' ? 10 : 6,
        charge: 20,
        status: 'awakening', // 'dormant' | 'awakening' | 'charged' | 'silenced'
      });
    }
  }

  /**
   * Updates head orbit, charge, and silenced state each frame.
   * Returns the number of Hydra strikes unleashed this frame.
   * @param {number} dt Seconds since last frame
   * @param {Array} rings
   * @returns {number} strikesCount
   */
  update(dt, rings) {
    if (!this.heads.length || !rings.length) return 0;

    const rate = CHARGE_RATES[this.difficulty] || 5;
    const alignedFlags = rings.map((r) => isRingAligned(r));
    const alignedCount = alignedFlags.filter(Boolean).length;
    const allAligned = alignedCount === rings.length;
    let strikes = 0;

    this.heads.forEach((head, idx) => {
      head.orbitAngle = (head.orbitAngle + head.orbitSpeed * dt) % 360;

      // Map each head to a ring (or all rings if allAligned)
      const linkedAligned = allAligned || alignedFlags[idx % rings.length];

      if (linkedAligned) {
        head.charge = Math.max(0, head.charge - 45 * dt);
        head.status = head.charge <= 1 ? 'silenced' : 'dormant';
      } else {
        head.charge = Math.min(100, head.charge + rate * dt);
        if (head.charge >= 100) {
          strikes += 1;
          head.charge = 25;
          head.status = 'awakening';
        } else {
          head.status = head.charge >= 80 ? 'charged' : 'awakening';
        }
      }
    });

    return strikes;
  }

  /**
   * Adds a small threat surge when the player makes a move that leaves rings misaligned.
   * @param {Array} rings
   */
  onMove(rings) {
    const alignedFlags = rings.map((r) => isRingAligned(r));
    this.heads.forEach((head, idx) => {
      if (!alignedFlags[idx % rings.length]) {
        head.charge = Math.min(100, head.charge + 6);
        if (head.charge >= 99) head.status = 'charged';
      }
    });
  }

  getActiveCount() {
    return this.heads.filter((h) => h.status !== 'silenced').length;
  }

  getMaxCharge() {
    if (!this.heads.length) return 0;
    return Math.round(Math.max(...this.heads.map((h) => h.charge)));
  }
}
