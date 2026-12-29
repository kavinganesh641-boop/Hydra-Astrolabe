/**
 * Hydra Astrolabe - Daily Challenge Mode (Phase 18)
 * Date-seeded deterministic puzzle + streak tracking in LocalStorage.
 */

import { getDifficultyConfig } from './difficulty.js';
import { normalizeAngle, isRingAligned } from './puzzleGenerator.js';

const DAILY_KEY = 'hydra_astrolabe_daily_v1';

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey() {
  const now = new Date();
  now.setDate(now.getDate() - 1);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seedStr) {
  let a = hashString(seedStr);
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateDailyPuzzle() {
  const dateKey = getTodayKey();
  const rng = createSeededRng(`hydra-daily-${dateKey}`);
  const cfg = getDifficultyConfig('medium');
  const step = cfg.rotationStep;
  const totalSteps = Math.floor(360 / step);
  const rings = [];

  const baseStep = Math.floor(rng() * totalSteps);
  for (let i = 0; i < cfg.ringCount; i++) {
    const targetStep = (baseStep + i * 3 + Math.floor(rng() * 4)) % totalSteps;
    const targetAngle = normalizeAngle(targetStep * step);
    const offsetSteps = 2 + Math.floor(rng() * (totalSteps - 4));
    const startAngle = normalizeAngle((targetStep + offsetSteps) * step);

    rings.push({
      index: i,
      angle: startAngle,
      desiredAngle: startAngle,
      targetAngle,
      color: cfg.ringColors[i % cfg.ringColors.length],
      rotationSpeed: cfg.rotationSpeed,
      step,
      locked: false,
    });
  }

  if (rings.every((r) => isRingAligned(r)) && rings.length > 0) {
    rings[0].desiredAngle = normalizeAngle(rings[0].desiredAngle + step * 2);
    rings[0].angle = rings[0].desiredAngle;
  }

  return {
    dateKey,
    constellationName: `Daily ${dateKey}`,
    rings,
  };
}

export function loadDailyState() {
  try {
    const raw = window.localStorage.getItem(DAILY_KEY);
    if (!raw) return { lastCompletedDate: null, streak: 0 };
    const parsed = JSON.parse(raw);
    return {
      lastCompletedDate: parsed.lastCompletedDate || null,
      streak: Number(parsed.streak) || 0,
    };
  } catch (_) {
    return { lastCompletedDate: null, streak: 0 };
  }
}

export function isDailyCompletedToday() {
  return loadDailyState().lastCompletedDate === getTodayKey();
}

export function markDailyCompleted() {
  const today = getTodayKey();
  const yesterday = getYesterdayKey();
  const current = loadDailyState();

  if (current.lastCompletedDate === today) {
    return current;
  }

  const nextStreak = current.lastCompletedDate === yesterday ? current.streak + 1 : 1;
  const updated = { lastCompletedDate: today, streak: nextStreak };

  try {
    window.localStorage.setItem(DAILY_KEY, JSON.stringify(updated));
  } catch (_) {
    // Ignore storage errors
  }

  return updated;
}
