/**
 * Hydra Astrolabe - Achievements & Constellation Codex (Phase 17)
 */

const ACHIEVEMENTS_KEY = 'hydra_astrolabe_achievements_v1';

export const ACHIEVEMENTS = [
  {
    id: 'first_alignment',
    icon: '✦',
    title: 'First Alignment',
    desc: 'Align your first constellation.',
    check: () => true,
  },
  {
    id: 'unscathed',
    icon: '🛡',
    title: 'Unscathed',
    desc: 'Clear a constellation with 100% Astral HP.',
    check: ({ hp }) => hp >= 100,
  },
  {
    id: 'speedrunner',
    icon: '⚡',
    title: 'Starlight Speedrunner',
    desc: 'Clear a constellation in 15 seconds or less.',
    check: ({ clearTimeSec }) => clearTimeSec <= 15,
  },
  {
    id: 'hard_master',
    icon: '🐉',
    title: 'Hydra Slayer',
    desc: 'Clear a constellation on Hard difficulty.',
    check: ({ difficulty }) => difficulty === 'hard',
  },
  {
    id: 'relic_saver',
    icon: '💎',
    title: 'Purist Astronomer',
    desc: 'Clear a constellation without using any Celestial Relics.',
    check: ({ relicsUsed }) => relicsUsed === 0,
  },
  {
    id: 'combo_streak',
    icon: '🔥',
    title: 'Harmonic Resonance',
    desc: 'Achieve a 3-win combo streak.',
    check: ({ combo }) => combo >= 3,
  },
];

export function loadUnlockedAchievements() {
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function saveUnlockedAchievements(ids) {
  try {
    window.localStorage.setItem(ACHIEVEMENTS_KEY, JSON.stringify(ids));
  } catch (_) {
    // Ignore storage errors
  }
}

/**
 * Evaluates achievement conditions after a victory and returns newly unlocked badges.
 * @param {Object} context
 */
export function evaluateAchievements(context) {
  const unlocked = new Set(loadUnlockedAchievements());
  const newlyUnlocked = [];

  for (const badge of ACHIEVEMENTS) {
    if (!unlocked.has(badge.id) && badge.check(context)) {
      unlocked.add(badge.id);
      newlyUnlocked.push(badge);
    }
  }

  if (newlyUnlocked.length > 0) {
    saveUnlockedAchievements([...unlocked]);
  }

  return newlyUnlocked;
}
