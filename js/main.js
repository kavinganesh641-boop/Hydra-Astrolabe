/**
 * Hydra Astrolabe - Phase 2 Bootstrap
 */

import { AstrolabeRenderer } from './astrolabeRenderer.js';

const state = {
  difficulty: 'easy',
  score: 0,
  moves: 0,
  phase: 2,
  rings: [
    { angle: 15, targetAngle: 0, color: '#5ce1e6', idleSpeed: 6 },
    { angle: 120, targetAngle: 0, color: '#f5c451', idleSpeed: -9 },
    { angle: 245, targetAngle: 0, color: '#ff5c7a', idleSpeed: 12 },
  ],
};

const DIFFICULTY_LABELS = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

let renderer = null;

function updateHUD() {
  const diffLabel = DIFFICULTY_LABELS[state.difficulty];
  document.getElementById('hud-difficulty').textContent = diffLabel;
  document.getElementById('hud-score').textContent = String(state.score);
  document.getElementById('hud-moves').textContent = String(state.moves);
  document.getElementById('hud-phase').textContent = `${state.phase} / 22`;
  document.getElementById('status-message').textContent =
    `Phase 2 active — ${diffLabel} mode | Astrolabe rendering engine online.`;
}

function bindDifficultyButtons() {
  const buttons = document.querySelectorAll('.diff-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.difficulty;
      if (!selected || !DIFFICULTY_LABELS[selected]) return;

      state.difficulty = selected;
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      updateHUD();
    });
  });
}

function init() {
  const canvas = document.getElementById('astrolabe-canvas');
  if (canvas) {
    renderer = new AstrolabeRenderer(canvas);
    renderer.setRings(state.rings);
    renderer.start();
  }

  bindDifficultyButtons();
  updateHUD();
}

document.addEventListener('DOMContentLoaded', init);
