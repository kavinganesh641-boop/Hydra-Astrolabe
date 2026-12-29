/**
 * Hydra Astrolabe - Scoring System (Phase 8)
 * Calculates difficulty-scaled points, precision bonus, time bonus, and combo multiplier.
 */

const DIFFICULTY_MULTIPLIERS = {
  easy: 1.0,
  medium: 1.5,
  hard: 2.25,
};

/**
 * Computes the score breakdown for completing a constellation.
 * @param {Object} params
 * @param {string} params.difficulty
 * @param {number} params.moves
 * @param {number} params.moveLimit
 * @param {number} params.timeLeft
 * @param {number} params.combo
 */
export function calculateLevelScore({ difficulty, moves, moveLimit, timeLeft, combo }) {
  const diffMult = DIFFICULTY_MULTIPLIERS[difficulty] || 1.0;
  const comboMult = 1 + Math.min(Math.max(0, combo), 5) * 0.25;

  const basePoints = Math.round(500 * diffMult);
  const movesSaved = Math.max(0, moveLimit - moves);
  const precisionBonus = Math.round(movesSaved * 25 * diffMult);
  const timeBonus = Math.round(Math.max(0, timeLeft) * 10 * diffMult);

  const subtotal = basePoints + precisionBonus + timeBonus;
  const total = Math.round(subtotal * comboMult);

  return {
    basePoints,
    precisionBonus,
    timeBonus,
    comboMult,
    total,
  };
}
