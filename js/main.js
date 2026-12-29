/**
 * Hydra Astrolabe - Phase 7 Bootstrap
 */

import { AstrolabeRenderer } from './astrolabeRenderer.js';
import { DIFFICULTIES, getDifficultyConfig } from './difficulty.js';
import { RingControls } from './controls.js';
import { generatePuzzle, countAlignedRings, isRingAligned } from './puzzleGenerator.js';
import { HydraManager } from './hydraManager.js';

const state = {
  difficulty: 'easy',
  level: 1,
  constellationName: "Hydra's Fang",
  score: 0,
  moves: 0,
  timeLeft: 120,
  phase: 7,
  selectedRing: 0,
  victory: false,
  rings: [],
};

let renderer = null;
const hydra = new HydraManager();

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
  if (state.victory) return;
  const ring = state.rings[index];
  if (!ring) return;

  ring.desiredAngle = ((ring.desiredAngle + deltaDeg) % 360 + 360) % 360;
  state.moves += 1;
  hydra.onMove(state.rings);

  checkVictory();
  renderRingSelector();
  updateHUD();
}

function checkVictory() {
  const alignedCount = countAlignedRings(state.rings);
  const allAligned = state.rings.length > 0 && alignedCount === state.rings.length;
  state.victory = allAligned;

  const banner = document.getElementById('victory-banner');
  const subtitle = document.getElementById('victory-subtitle');
  if (banner) {
    banner.classList.toggle('hidden', !allAligned);
  }
  if (subtitle && allAligned) {
    subtitle.textContent = `${state.constellationName} solved in ${state.moves} moves!`;
  }
}

function renderRingSelector() {
  const container = document.getElementById('ring-selector');
  if (!container) return;

  container.innerHTML = '';
  state.rings.forEach((ring, idx) => {
    const aligned = isRingAligned(ring);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ring-pill${idx === state.selectedRing ? ' active' : ''}`;
    btn.innerHTML = `<span class="ring-dot" style="background:${aligned ? '#34d399' : ring.color}"></span>Ring ${idx + 1}${aligned ? ' ✓' : ''}`;
    btn.addEventListener('click', () => selectRing(idx));
    container.appendChild(btn);
  });
}

function applyDifficulty(difficultyKey, advanceLevel = false) {
  const cfg = getDifficultyConfig(difficultyKey);
  if (advanceLevel) {
    state.level += 1;
  }
  const puzzle = generatePuzzle(cfg.id, state.level);

  state.difficulty = cfg.id;
  state.constellationName = puzzle.constellationName;
  state.moves = 0;
  state.timeLeft = cfg.timeLimit;
  state.selectedRing = 0;
  state.victory = false;
  state.rings = puzzle.rings;

  hydra.reset(cfg.id, cfg.hydraHeads);

  if (renderer) {
    renderer.setRings(state.rings);
    renderer.setHydraHeads(cfg.hydraHeads);
    renderer.setHydraHeadsList(hydra.heads);
    renderer.setSelectedRing(0);
  }

  checkVictory();
  renderRingSelector();
  updateHUD();
}

function updateHUD() {
  const cfg = getDifficultyConfig(state.difficulty);
  const alignedCount = countAlignedRings(state.rings);
  const activeHeads = hydra.getActiveCount();
  const maxCharge = hydra.getMaxCharge();

  document.getElementById('hud-difficulty').textContent = cfg.label;
  document.getElementById('hud-score').textContent = String(state.score);
  document.getElementById('hud-moves').textContent = `${state.moves} / ${cfg.moveLimit}`;
  document.getElementById('hud-time').textContent = `${state.timeLeft}s`;
  document.getElementById('hud-heads').textContent = `${activeHeads} / ${cfg.hydraHeads}`;
  document.getElementById('hud-phase').textContent = `${state.phase} / 22`;

  const ccwBtn = document.getElementById('btn-rotate-ccw');
  const cwBtn = document.getElementById('btn-rotate-cw');
  if (ccwBtn) ccwBtn.textContent = `↺ -${cfg.rotationStep}°`;
  if (cwBtn) cwBtn.textContent = `+${cfg.rotationStep}° ↻`;

  document.getElementById('status-message').textContent = state.victory
    ? `Phase 7 — ${state.constellationName} ALIGNED! Starlight beams locked!`
    : `Phase 7 — ${cfg.label} | Beams: ${alignedCount}/${state.rings.length} | Hydra Threat: ${maxCharge}%`;
}

function bindDifficultyButtons() {
  const buttons = document.querySelectorAll('.diff-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.difficulty;
      if (!selected || !DIFFICULTIES[selected]) return;

      state.level = 1;
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      applyDifficulty(selected);
    });
  });
}

function bindRotateButtons() {
  const ccwBtn = document.getElementById('btn-rotate-ccw');
  const cwBtn = document.getElementById('btn-rotate-cw');
  const newBtn = document.getElementById('btn-new-puzzle');
  const nextBtn = document.getElementById('btn-next-puzzle');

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

  if (newBtn) {
    newBtn.addEventListener('click', () => {
      applyDifficulty(state.difficulty, false);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      applyDifficulty(state.difficulty, true);
    });
  }
}

function init() {
  const canvas = document.getElementById('astrolabe-canvas');
  if (canvas) {
    renderer = new AstrolabeRenderer(canvas);
    applyDifficulty(state.difficulty);

    let hudAccum = 0;
    renderer.setOnFrame((dt) => {
      hydra.update(dt, state.rings);
      hudAccum += dt;
      if (hudAccum >= 0.25) {
        hudAccum = 0;
        updateHUD();
      }
    });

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
