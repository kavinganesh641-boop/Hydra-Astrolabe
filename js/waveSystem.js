/**
 * Hydra Astrolabe - Level Progression & Wave System (Phase 9)
 * Computes escalating wave modifiers, tightened budgets, and milestone waves.
 */

import { getDifficultyConfig } from './difficulty.js';

/**
 * Computes the wave profile and modifiers for a given difficulty and level.
 * @param {string} difficultyKey
 * @param {number} level
 */
export function getWaveProfile(difficultyKey, level = 1) {
  const cfg = getDifficultyConfig(difficultyKey);
  const safeLevel = Math.max(1, level);
  const isMilestone = safeLevel % 3 === 0;

  // Gradually tighten time and move budgets on higher levels
  const timeReduction = Math.min(Math.floor((safeLevel - 1) * 5), Math.floor(cfg.timeLimit * 0.45));
  const moveReduction = Math.min(Math.floor((safeLevel - 1) * 1), Math.max(0, cfg.moveLimit - cfg.ringCount * 3));

  const effectiveTimeLimit = Math.max(25, cfg.timeLimit - timeReduction);
  const effectiveMoveLimit = Math.max(cfg.ringCount * 3, cfg.moveLimit - moveReduction);

  // Coupled ring modifier: rotating ring A also rotates ring B
  const hasCoupling =
    (cfg.id === 'easy' && safeLevel >= 3) ||
    (cfg.id === 'medium' && safeLevel >= 2) ||
    (cfg.id === 'hard' && safeLevel >= 2);

  const coupledPair = hasCoupling && cfg.ringCount >= 2 ? [0, cfg.ringCount - 1] : null;
  const lockOnAlign = isMilestone;

  const modifiers = [];
  if (isMilestone) modifiers.push('Milestone (+300)');
  if (coupledPair) modifiers.push(`Coupled R1↔R${coupledPair[1] + 1}`);
  if (lockOnAlign) modifiers.push('Auto-Lock');

  return {
    level: safeLevel,
    isMilestone,
    milestoneBonus: isMilestone ? 300 : 0,
    effectiveTimeLimit,
    effectiveMoveLimit,
    coupledPair,
    lockOnAlign,
    modifierLabel: modifiers.length ? modifiers.join(' · ') : 'Standard Wave',
  };
}
