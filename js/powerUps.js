/**
 * Hydra Astrolabe - Power-Ups & Celestial Relics (Phase 11)
 */

import { isRingAligned } from './puzzleGenerator.js';

export class PowerUpManager {
  constructor() {
    this.charges = {
      freeze: 1,
      autoAlign: 1,
      sever: 1,
    };
    this.freezeTimer = 0;
    this.freezeDuration = 6.0;
  }

  /**
   * Resets relic charges at the start of a level.
   * @param {string} difficultyKey
   */
  reset(difficultyKey) {
    this.charges = {
      freeze: difficultyKey === 'easy' ? 2 : 1,
      autoAlign: 1,
      sever: 1,
    };
    this.freezeTimer = 0;
  }

  isFrozen() {
    return this.freezeTimer > 0;
  }

  useFreeze() {
    if (this.charges.freeze <= 0 || this.freezeTimer > 0) return false;
    this.charges.freeze -= 1;
    this.freezeTimer = this.freezeDuration;
    return true;
  }

  /**
   * Snaps the selected ring (if misaligned) or the first misaligned ring to its targetAngle.
   * @param {Array} rings
   * @param {number} selectedRingIndex
   * @returns {number} index of aligned ring, or -1 if none
   */
  useAutoAlign(rings, selectedRingIndex) {
    if (this.charges.autoAlign <= 0 || !rings.length) return -1;

    let target = rings[selectedRingIndex];
    if (!target || target.locked || isRingAligned(target)) {
      target = rings.find((r) => !r.locked && !isRingAligned(r));
    }
    if (!target) return -1;

    this.charges.autoAlign -= 1;
    target.desiredAngle = target.targetAngle;
    return target.index;
  }

  /**
   * Drains all Hydra head charges to 0 and restores +15 Astral HP.
   * @param {import('./hydraManager.js').HydraManager} hydra
   * @param {import('./shieldSystem.js').ShieldSystem} shield
   */
  useHydraSever(hydra, shield) {
    if (this.charges.sever <= 0) return false;
    this.charges.sever -= 1;

    hydra.heads.forEach((head) => {
      head.charge = 0;
      head.status = 'dormant';
    });
    shield.hp = Math.min(shield.maxHp, shield.hp + 15);
    shield.blockFlash = 0.35;
    return true;
  }

  update(dt) {
    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    }
  }
}
