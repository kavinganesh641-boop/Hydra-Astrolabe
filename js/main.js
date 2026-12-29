/**
 * Hydra Astrolabe - Phase 4 Bootstrap
 */

import { AstrolabeRenderer } from './astrolabeRenderer.js';
import {
  DIFFICULTIES,
  getDifficultyConfig,
  createRingsForDifficulty,
} from './difficulty.js';
import { RingControls } from './controls.js';

const state = {
  difficulty: 'easy',
  score: 0,
  moves: 0,
  timeLeft: 120,
  phase: 4,
  selectedRing: 0,
  rings: [],
};

let renderer = null;

function selectRing(index) {
  if (index < 0 || index >= state.rings.length) return;
  state.selectedRing = index;
  if (renderer) {
    renderer.setSelectedRing(index);
  }
  renderRingSelector();
  updateHUD();
}

function rotateRingStep(index, deltaDeg) {
  const ring = state.rings[index];
  if (!ring) return;

  ring.desiredAngle = ((ring.desiredAngle + deltaDeg) % 360 + 360) % 360;
  state.moves += 1;
  updateHUD();
}

function renderRingSelector() {
  const container = document.getElementById('ring-selector');
  if (!container) return;

  container.innerHTML = '';
  state.rings.forEach((ring, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ring-pill${idx === state.selectedRing ? ' active' : ''}`;
    btn.innerHTML = `<span class="ring-dot" style="background:${ring.color}"></span>Ring ${idx + 1}`;
    btn.addEventListener('click', () => selectRing(idx));
    container.appendChild(btn);
  });
}

function applyDifficulty(difficultyKey) {
  const cfg = getDifficultyConfig(difficultyKey);
  state.difficulty = cfg.id;
  state.moves = 0;
  state.timeLeft = cfg.timeLimit;
  state.selectedRing = 0;
  state.rings = createRingsForDifficulty(cfg.id);

  if (renderer) {
    renderer.setRings(state.rings);
    renderer.setHydraHeads(cfg.hydraHeads);
    renderer.setSelectedRing(0);
  }

  renderRingSelector();
  updateHUD();
}

function updateHUD() {
  const cfg = getDifficultyConfig(state.difficulty);
  const activeRing = state.rings[state.selectedRing];
  const activeAngle = activeRing ? Math.round(activeRing.desiredAngle) : 0;

  document.getElementById('hud-difficulty').textContent = cfg.label;
  document.getElementById('hud-score').textContent = String(state.score);
  document.getElementById('hud-moves').textContent = `${state.moves} / ${cfg.moveLimit}`;
  document.getElementById('hud-time').textContent = `${state.timeLeft}s`;
  document.getElementById('hud-heads').textContent = String(cfg.hydraHeads);
  document.getElementById('hud-phase').textContent = `${state.phase} / 22`;

  const ccwBtn = document.getElementById('btn-rotate-ccw');
  const cwBtn = document.getElementById('btn-rotate-cw');
  if (ccwBtn) ccwBtn.textContent = `↺ -${cfg.rotationStep}°`;
  if (cwBtn) cwBtn.textContent = `+${cfg.rotationStep}° ↻`;

  document.getElementById('status-message').textContent =
    `Phase 4 — ${cfg.label} | Ring ${state.selectedRing + 1} (${activeAngle}°) | Drag, Arrow/WASD, or buttons`;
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

function bindRotateButtons() {
  const ccwBtn = document.getElementById('btn-rotate-ccw');
  const cwBtn = document.getElementById('btn-rotate-cw');

  if (ccwBtn) {
    ccwBtn.addEventListener('click', () => {
      const cfg = getDifficultyConfig(state.difficulty);
      rotateRingStep(state.selectedRing, -cfg.rotationStep);
    });
  }

  if (cwBtn) {
    cwBtn.addEventListener('click', () => {
      const cfg = getDifficultyConfig(state.difficulty);
      rotateRingStep(state.selectedRing, cfg.rotationStep);
    });
  }
}

function init() {
  const canvas = document.getElementById('astrolabe-canvas');
  if (canvas) {
    renderer = new AstrolabeRenderer(canvas);
    applyDifficulty(state.difficulty);
    renderer.start();

    new RingControls({
      canvas,
      renderer,
      getRings: () => state.rings,
      onSelectRing: selectRing,
      onRotateStep: rotateRingStep,
    });
  }

  bindDifficultyButtons();
  bindRotateButtons();
}

document.addEventListener('DOMContentLoaded', init);
