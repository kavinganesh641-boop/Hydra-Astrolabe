/**
 * Hydra Astrolabe - Astral Shield & HP System (Phase 10)
 */

const STRIKE_DAMAGE = {
  easy: 15,
  medium: 20,
  hard: 25,
};

export class ShieldSystem {
  constructor() {
    this.maxHp = 100;
    this.hp = 100;
    this.shieldActive = false;
    this.shieldTimer = 0;
    this.shieldDuration = 4.0;
    this.cooldown = 0;
    this.cooldownDuration = 8.0;
    this.strikeFlash = 0;
    this.blockFlash = 0;
  }

  reset() {
    this.hp = this.maxHp;
    this.shieldActive = false;
    this.shieldTimer = 0;
    this.cooldown = 0;
    this.strikeFlash = 0;
    this.blockFlash = 0;
  }

  activate() {
    if (this.shieldActive || this.cooldown > 0) return false;
    this.shieldActive = true;
    this.shieldTimer = this.shieldDuration;
    this.cooldown = this.cooldownDuration;
    return true;
  }

  /**
   * Applies a Hydra strike scaled by difficulty.
   * @param {string} difficultyKey
   * @returns {{ blocked: boolean, damage: number }}
   */
  applyStrike(difficultyKey) {
    const baseDmg = STRIKE_DAMAGE[difficultyKey] || 15;
    if (this.shieldActive) {
      const reduced = Math.round(baseDmg * 0.2);
      this.hp = Math.max(0, this.hp - reduced);
      this.blockFlash = 0.45;
      return { blocked: true, damage: reduced };
    }

    this.hp = Math.max(0, this.hp - baseDmg);
    this.strikeFlash = 0.45;
    return { blocked: false, damage: baseDmg };
  }

  update(dt) {
    if (this.shieldActive) {
      this.shieldTimer = Math.max(0, this.shieldTimer - dt);
      if (this.shieldTimer <= 0) {
        this.shieldActive = false;
      }
    }

    if (this.cooldown > 0 && !this.shieldActive) {
      this.cooldown = Math.max(0, this.cooldown - dt);
    }

    if (this.strikeFlash > 0) {
      this.strikeFlash = Math.max(0, this.strikeFlash - dt);
    }

    if (this.blockFlash > 0) {
      this.blockFlash = Math.max(0, this.blockFlash - dt);
    }
  }
}
