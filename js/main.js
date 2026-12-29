/**
 * Hydra Astrolabe - Phase 3 Bootstrap
 */

import { AstrolabeRenderer } from './astrolabeRenderer.js';
import {
  DIFFICULTIES,
  getDifficultyConfig,
  createRingsForDifficulty,
} from './difficulty.js';

const state = {
  difficulty: 'easy',
  score: 0,
  moves: 0,
  timeLeft: 120,
  phase: 3,
  rings: [],
};

let renderer = null;

function applyDifficulty(difficultyKey) {
  const cfg = getDifficultyConfig(difficultyKey);
  state.difficulty = cfg.id;
  state.moves = 0;
  state.timeLeft = cfg.timeLimit;
  state.rings = createRingsForDifficulty(cfg.id);

  if (renderer) {
    renderer.setRings(state.rings);
    renderer.setHydraHeads(cfg.hydraHeads);
    renderer.setSelectedRing(0);
  }

  updateHUD();
}

function updateHUD() {
  const cfg = getDifficultyConfig(state.difficulty);
  document.getElementById('hud-difficulty').textContent = cfg.label;
  document.getElementById('hud-score').textContent = String(state.score);
  document.getElementById('hud-moves').textContent = `${state.moves} / ${cfg.moveLimit}`;
  document.getElementById('hud-time').textContent = `${state.timeLeft}s`;
  document.getElementById('hud-heads').textContent = String(cfg.hydraHeads);
  document.getElementById('hud-phase').textContent = `${state.phase} / 22`;
  document.getElementById('status-message').textContent =
    `Phase 3 active — ${cfg.label} (${cfg.ringCount} rings, ${cfg.rotationStep}° step, ${cfg.hydraHeads} Hydra heads)`;
}

function bindDifficultyButtons() {
  const buttons = document.querySelectorAll('.diff-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.difficulty;
      if (!selected || !DIFFICULTIES[selected]) return;

      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      applyDifficulty(selected);
    });
  });
}

function init() {
  const canvas = document.getElementById('astrolabe-canvas');
  if (canvas) {
    renderer = new AstrolabeRenderer(canvas);
    applyDifficulty(state.difficulty);
    renderer.start();
  }

  bindDifficultyButtons();
}

document.addEventListener('DOMContentLoaded', init);
