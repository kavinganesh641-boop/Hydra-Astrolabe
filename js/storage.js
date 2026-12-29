/**
 * Hydra Astrolabe - LocalStorage Save & High Score Leaderboard (Phase 16)
 */

const STORAGE_KEY = 'hydra_astrolabe_records_v1';

function createDefaults() {
  return {
    easy: { bestScore: 0, highestLevel: 1, fastestClearSec: null, clears: 0 },
    medium: { bestScore: 0, highestLevel: 1, fastestClearSec: null, clears: 0 },
    hard: { bestScore: 0, highestLevel: 1, fastestClearSec: null, clears: 0 },
  };
}

export function loadRecords() {
  const defaults = createDefaults();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    for (const key of ['easy', 'medium', 'hard']) {
      if (parsed[key] && typeof parsed[key] === 'object') {
        defaults[key] = { ...defaults[key], ...parsed[key] };
      }
    }
    return defaults;
  } catch (_) {
    return defaults;
  }
}

export function saveRecords(records) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch (_) {
    // Ignore storage quota or private browsing errors
  }
}

/**
 * Updates persisted records on a level victory.
 * @param {Object} params
 * @param {string} params.difficulty
 * @param {number} params.score
 * @param {number} params.level
 * @param {number} params.clearTimeSec
 */
export function recordVictory({ difficulty, score, level, clearTimeSec }) {
  const records = loadRecords();
  const entry = records[difficulty] || records.easy;
  let isNewBest = false;

  if (score > entry.bestScore) {
    entry.bestScore = score;
    isNewBest = true;
  }
  if (level > entry.highestLevel) {
    entry.highestLevel = level;
  }
  const roundedClear = Math.max(1, Math.round(clearTimeSec));
  if (entry.fastestClearSec === null || roundedClear < entry.fastestClearSec) {
    entry.fastestClearSec = roundedClear;
  }
  entry.clears += 1;

  saveRecords(records);
  return { records, isNewBest };
}

export function resetRecords() {
  const defaults = createDefaults();
  saveRecords(defaults);
  return defaults;
}
