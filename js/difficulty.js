/**
 * Hydra Astrolabe - Difficulty System (Phase 3)
 * Defines Easy, Medium, and Hard configurations and ring generators.
 */

export const DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: 'Easy',
    ringCount: 3,
    rotationStep: 30,
    rotationSpeed: 180,
    moveLimit: 25,
    timeLimit: 120,
    hydraHeads: 3,
    ringColors: ['#5ce1e6', '#f5c451', '#ff5c7a'],
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    ringCount: 4,
    rotationStep: 15,
    rotationSpeed: 240,
    moveLimit: 32,
    timeLimit: 90,
    hydraHeads: 5,
    ringColors: ['#5ce1e6', '#f5c451', '#a78bfa', '#ff5c7a'],
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    ringCount: 5,
    rotationStep: 10,
    rotationSpeed: 320,
    moveLimit: 40,
    timeLimit: 60,
    hydraHeads: 7,
    ringColors: ['#5ce1e6', '#34d399', '#f5c451', '#a78bfa', '#ff5c7a'],
  },
};

/**
 * Returns the configuration object for a given difficulty key.
 * Falls back to 'easy' if unknown.
 * @param {string} key
 */
export function getDifficultyConfig(key) {
  return DIFFICULTIES[key] || DIFFICULTIES.easy;
}

/**
 * Generates initial concentric rings for the selected difficulty.
 * @param {string} difficultyKey
 */
export function createRingsForDifficulty(difficultyKey) {
  const cfg = getDifficultyConfig(difficultyKey);
  const rings = [];

  for (let i = 0; i < cfg.ringCount; i++) {
    const step = cfg.rotationStep;
    const stepsCount = Math.floor(360 / step);
    const randomSteps = ((i * 3 + 2) % (stepsCount - 1)) + 1;
    const angle = (randomSteps * step) % 360;
    const dir = i % 2 === 0 ? 1 : -1;

    rings.push({
      index: i,
      angle,
      targetAngle: 0,
      color: cfg.ringColors[i % cfg.ringColors.length],
      idleSpeed: dir * (4 + i * 2),
      step,
    });
  }

  return rings;
}
