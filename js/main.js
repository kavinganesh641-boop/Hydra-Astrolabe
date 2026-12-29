/**
 * Hydra Astrolabe - Phase 8 Bootstrap
 */

import { AstrolabeRenderer } from './astrolabeRenderer.js';
import { DIFFICULTIES, getDifficultyConfig } from './difficulty.js';
import { RingControls } from './controls.js';
import { generatePuzzle, countAlignedRings, isRingAligned } from './puzzleGenerator.js';
import { HydraManager } from './hydraManager.js';
import { calculateLevelScore } from './scoring.js';

const state = {
  difficulty: 'easy',
  level: 1,
  constellationName: "Hydra's Fang",
  score: 0,
  combo: 0,
  moves: 0,
  timeLeft: 120,
  phase: 8,
  selectedRing: 0,
  victory: false,
  gameOver: false,
  gameOverReason: '',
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
  if (state.victory || state.gameOver) return;
  const ring = state.rings[index];
  if (!ring) return;

  ring.desiredAngle = ((ring.desiredAngle + deltaDeg) % 360 + 360) % 360;
  state.moves += 1;
  hydra.onMove(state.rings);

  checkRoundOutcome();
  renderRingSelector();
  updateHUD();
}

function triggerGameOver(reason) {
  if (state.gameOver || state.victory) return;
  state.gameOver = true;
  state.gameOverReason = reason;
  state.combo = 0;

  const goBanner = document.getElementById('gameover-banner');
  const goSub = document.getElementById('gameover-subtitle');
  if (goBanner) goBanner.classList.remove('hidden');
  if (goSub) goSub.textContent = reason;
  updateHUD();
}

function checkRoundOutcome() {
  const cfg = getDifficultyConfig(state.difficulty);
  const alignedCount = countAlignedRings(state.rings);
  const allAligned = state.rings.length > 0 && alignedCount === state.rings.length;

  if (allAligned && !state.victory) {
    state.victory = true;
    const breakdown = calculateLevelScore({
      difficulty: state.difficulty,
      moves: state.moves,
      moveLimit: cfg.moveLimit,
      timeLeft: state.timeLeft,
      combo: state.combo,
    });
    state.score += breakdown.total;
    state.combo += 1;

    const banner = document.getElementById('victory-banner');
    const subtitle = document.getElementById('victory-subtitle');
    if (banner) banner.classList.remove('hidden');
    if (subtitle) {
      subtitle.textContent =
        `+${breakdown.total} pts (Base ${breakdown.basePoints} + Precision ${breakdown.precisionBonus} + Time ${breakdown.timeBonus}, ×${breakdown.comboMult.toFixed(2)})`;
    }
    return;
  }

  if (!allAligned && state.moves >= cfg.moveLimit) {
    triggerGameOver(`Move limit (${cfg.moveLimit}) reached before full alignment.`);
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
  state.gameOver = false;
  state.gameOverReason = '';
  state.rings = puzzle.rings;

  hydra.reset(cfg.id, cfg.hydraHeads);

  const vBanner = document.getElementById('victory-banner');
  const goBanner = document.getElementById('gameover-banner');
  if (vBanner) vBanner.classList.add('hidden');
  if (goBanner) goBanner.classList.add('hidden');

  if (renderer) {
    renderer.setRings(state.rings);
    renderer.setHydraHeads(cfg.hydraHeads);
    renderer.setHydraHeadsList(hydra.heads);
    renderer.setSelectedRing(0);
  }

  renderRingSelector();
  updateHUD();
}

function updateHUD() {
  const cfg = getDifficultyConfig(state.difficulty);
  const alignedCount = countAlignedRings(state.rings);
  const activeHeads = hydra.getActiveCount();
  const maxCharge = hydra.getMaxCharge();
  const displayTime = Math.max(0, Math.ceil(state.timeLeft));
  const comboMult = 1 + Math.min(state.combo, 5) * 0.25;

  document.getElementById('hud-difficulty').textContent = cfg.label;
  document.getElementById('hud-score').textContent = state.score.toLocaleString();

  const movesEl = document.getElementById('hud-moves');
  movesEl.textContent = `${state.moves} / ${cfg.moveLimit}`;
  movesEl.classList.toggle('danger', cfg.moveLimit - state.moves <= 5 && !state.victory);

  const timeEl = document.getElementById('hud-time');
  timeEl.textContent = `${displayTime}s`;
  timeEl.classList.toggle('danger', displayTime <= 15 && !state.victory);

  document.getElementById('hud-heads').textContent = `${activeHeads} / ${cfg.hydraHeads}`;
  document.getElementById('hud-combo').textContent = `${comboMult.toFixed(2)}x`;
  document.getElementById('hud-phase').textContent = `${state.phase} / 22`;

  const ccwBtn = document.getElementById('btn-rotate-ccw');
  const cwBtn = document.getElementById('btn-rotate-cw');
  if (ccwBtn) ccwBtn.textContent = `↺ -${cfg.rotationStep}°`;
  if (cwBtn) cwBtn.textContent = `+${cfg.rotationStep}° ↻`;

  const statusEl = document.getElementById('status-message');
  if (state.victory) {
    statusEl.textContent = `Phase 8 — ${state.constellationName} ALIGNED! Score: ${state.score.toLocaleString()}`;
  } else if (state.gameOver) {
    statusEl.textContent = `Phase 8 — GAME OVER: ${state.gameOverReason}`;
  } else {
    statusEl.textContent =
      `Phase 8 — ${cfg.label} | Beams: ${alignedCount}/${state.rings.length} | Hydra Threat: ${maxCharge}%`;
  }
}

function bindDifficultyButtons() {
  const buttons = document.querySelectorAll('.diff-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.difficulty;
      if (!selected || !DIFFICULTIES[selected]) return;

      state.level = 1;
      state.score = 0;
      state.combo = 0;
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
  const retryBtn = document.getElementById('btn-retry-puzzle');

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
      state.combo = 0;
      applyDifficulty(state.difficulty, false);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      applyDifficulty(state.difficulty, true);
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      applyDifficulty(state.difficulty, false);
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
      if (!state.victory && !state.gameOver) {
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        if (state.timeLeft <= 0) {
          triggerGameOver('Time expired before full alignment.');
        }
      }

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
