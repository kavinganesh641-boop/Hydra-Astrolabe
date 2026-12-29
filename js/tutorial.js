/**
 * Hydra Astrolabe - Interactive Tutorial & Hint System (Phase 15)
 */

import { isRingAligned, normalizeAngle } from './puzzleGenerator.js';

/**
 * Finds the next misaligned ring and computes the shortest rotation direction.
 * @param {Array} rings
 */
export function getAlignmentHint(rings) {
  const ring = rings.find((r) => !r.locked && !isRingAligned(r));
  if (!ring) return null;

  const current = normalizeAngle(Math.round(ring.desiredAngle));
  const target = normalizeAngle(Math.round(ring.targetAngle));
  const cwDiff = normalizeAngle(target - current);
  const ccwDiff = normalizeAngle(current - target);
  const step = ring.step || 30;

  if (cwDiff <= ccwDiff) {
    const stepsAway = Math.max(1, Math.round(cwDiff / step));
    return {
      ringIndex: ring.index,
      direction: 'CW',
      stepsAway,
      message: `Hint: Select Ring ${ring.index + 1} and rotate Clockwise (+${step}°) ×${stepsAway}.`,
    };
  }

  const stepsAway = Math.max(1, Math.round(ccwDiff / step));
  return {
    ringIndex: ring.index,
    direction: 'CCW',
    stepsAway,
    message: `Hint: Select Ring ${ring.index + 1} and rotate Counter-Clockwise (-${step}°) ×${stepsAway}.`,
  };
}

/**
 * Binds open/close behavior for the How-to-Play tutorial modal.
 */
export function bindTutorialModal() {
  const modal = document.getElementById('tutorial-modal');
  const openBtn = document.getElementById('btn-help');
  const closeBtn = document.getElementById('btn-close-tutorial');
  const playBtn = document.getElementById('btn-start-playing');

  if (!modal) return;

  const open = () => modal.classList.remove('hidden');
  const close = () => modal.classList.add('hidden');

  if (openBtn) openBtn.addEventListener('click', open);
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (playBtn) playBtn.addEventListener('click', close);

  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
      close();
    }
  });
}
