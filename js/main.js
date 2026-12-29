/**
 * Hydra Astrolabe - Phase 21 Bootstrap (Optimized & Refactored)
 */

import { AstrolabeRenderer } from './astrolabeRenderer.js';
import { DIFFICULTIES, getDifficultyConfig } from './difficulty.js';
import { RingControls } from './controls.js';
import { generatePuzzle, countAlignedRings, isRingAligned } from './puzzleGenerator.js';
import { HydraManager } from './hydraManager.js';
import { calculateLevelScore } from './scoring.js';
import { getWaveProfile } from './waveSystem.js';
import { ShieldSystem } from './shieldSystem.js';
import { PowerUpManager } from './powerUps.js';
import { SoundEngine } from './soundEngine.js';
import { getAlignmentHint, bindTutorialModal } from './tutorial.js';
import { loadRecords, recordVictory, resetRecords } from './storage.js';
import { ACHIEVEMENTS, loadUnlockedAchievements, evaluateAchievements } from './achievements.js';
import {
  generateDailyPuzzle,
  loadDailyState,
  isDailyCompletedToday,
  markDailyCompleted,
} from './dailyChallenge.js';
import {
  loadA11ySettings,
  saveA11ySettings,
  applyA11ySettings,
} from './accessibility.js';

const state = {
  difficulty: 'easy',
  dailyMode: false,
  level: 1,
  waveProfile: getWaveProfile('easy', 1),
  constellationName: "Hydra's Fang",
  score: 0,
  combo: 0,
  moves: 0,
  relicsUsed: 0,
  timeLeft: 120,
  phase: 21,
  selectedRing: 0,
  victory: false,
  gameOver: false,
  tabPaused: false,
  gameOverReason: '',
  rings: [],
};

let renderer = null;
const hydra = new HydraManager();
const shield = new ShieldSystem();
const powerUps = new PowerUpManager();
const sound = new SoundEngine();

// Cached DOM references to minimize repeated lookups in the render loop
const dom = {};

function cacheDom() {
  const ids = [
    'hud-difficulty', 'hud-score', 'hud-moves', 'hud-time', 'hud-hp',
    'hud-heads', 'hud-level', 'hud-combo', 'hud-phase', 'status-message',
    'btn-rotate-ccw', 'btn-rotate-cw', 'btn-shield',
    'btn-relic-freeze', 'btn-relic-align', 'btn-relic-sever',
    'victory-banner', 'victory-subtitle', 'gameover-banner', 'gameover-subtitle',
    'ring-selector', 'btn-daily', 'toast-container',
  ];
  for (const id of ids) {
    dom[id] = document.getElementById(id);
  }
}

function setText(el, text) {
  if (el && el.textContent !== text) {
    el.textContent = text;
  }
}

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
  if (!ring || ring.locked) return;

  const prevAligned = state.rings.map((r) => isRingAligned(r));
  ring.desiredAngle = ((ring.desiredAngle + deltaDeg) % 360 + 360) % 360;

  const pair = state.waveProfile.coupledPair;
  if (pair && index === pair[0]) {
    const partner = state.rings[pair[1]];
    if (partner && !partner.locked) {
      partner.desiredAngle = ((partner.desiredAngle + deltaDeg) % 360 + 360) % 360;
    }
  }

  state.rings.forEach((r, i) => {
    const nowAligned = isRingAligned(r);
    if (!prevAligned[i] && nowAligned) {
      if (renderer) renderer.triggerRingAlignBurst(i);
      sound.playAlignChime(i);
    }
    if (state.waveProfile.lockOnAlign && nowAligned) {
      r.locked = true;
    }
  });

  sound.playRotateClick(index);
  state.moves += 1;
  if (!powerUps.isFrozen()) {
    hydra.onMove(state.rings);
  }

  checkRoundOutcome();
  renderRingSelector();
  updateHUD();
}

function triggerGameOver(reason) {
  if (state.gameOver || state.victory) return;
  state.gameOver = true;
  state.gameOverReason = reason;
  state.combo = 0;
  sound.playGameOver();

  if (dom['gameover-banner']) dom['gameover-banner'].classList.remove('hidden');
  setText(dom['gameover-subtitle'], reason);
  updateHUD();
}

function checkRoundOutcome() {
  const moveLimit = state.waveProfile.effectiveMoveLimit;
  const alignedCount = countAlignedRings(state.rings);
  const allAligned = state.rings.length > 0 && alignedCount === state.rings.length;

  if (allAligned && !state.victory) {
    state.victory = true;
    if (renderer) renderer.triggerVictoryBurst();
    sound.playVictoryChord();

    const breakdown = calculateLevelScore({
      difficulty: state.difficulty,
      moves: state.moves,
      moveLimit,
      timeLeft: state.timeLeft,
      combo: state.combo,
    });
    const milestoneBonus = state.waveProfile.milestoneBonus;
    const earned = breakdown.total + milestoneBonus;
    state.score += earned;
    state.combo += 1;

    const clearTimeSec = state.waveProfile.effectiveTimeLimit - state.timeLeft;
    const { isNewBest } = recordVictory({
      difficulty: state.difficulty,
      score: state.score,
      level: state.level,
      clearTimeSec,
    });

    const newlyUnlocked = evaluateAchievements({
      difficulty: state.difficulty,
      hp: shield.hp,
      clearTimeSec,
      relicsUsed: state.relicsUsed,
      combo: state.combo,
    });
    newlyUnlocked.forEach((badge) => showAchievementToast(badge));

    if (state.dailyMode) {
      const daily = markDailyCompleted();
      showToastText(`📅 Daily Challenge Cleared! Streak: 🔥 ${daily.streak}`);
      updateDailyButtonLabel();
    }

    if (dom['victory-banner']) dom['victory-banner'].classList.remove('hidden');
    const milestoneTag = milestoneBonus ? ` + Milestone ${milestoneBonus}` : '';
    const bestTag = isNewBest ? ' ★ NEW BEST!' : '';
    setText(
      dom['victory-subtitle'],
      `+${earned} pts (Base ${breakdown.basePoints} + Precision ${breakdown.precisionBonus} + Time ${breakdown.timeBonus}${milestoneTag}, ×${breakdown.comboMult.toFixed(2)})${bestTag}`
    );
    return;
  }

  if (!allAligned && state.moves >= moveLimit) {
    triggerGameOver(`Move limit (${moveLimit}) reached before full alignment.`);
  }
}

function renderRingSelector() {
  const container = dom['ring-selector'];
  if (!container) return;

  container.innerHTML = '';
  state.rings.forEach((ring, idx) => {
    const aligned = isRingAligned(ring);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `ring-pill${idx === state.selectedRing ? ' active' : ''}${ring.locked ? ' locked' : ''}`;
    const lockIcon = ring.locked ? ' 🔒' : aligned ? ' ✓' : '';
    btn.innerHTML = `<span class="ring-dot" style="background:${aligned ? '#34d399' : ring.color}"></span>Ring ${idx + 1}${lockIcon}`;
    btn.addEventListener('click', () => selectRing(idx));
    container.appendChild(btn);
  });
}

function resetRoundState(cfg, puzzle, wave) {
  state.difficulty = cfg.id;
  state.waveProfile = wave;
  state.constellationName = puzzle.constellationName;
  state.moves = 0;
  state.relicsUsed = 0;
  state.timeLeft = wave.effectiveTimeLimit;
  state.selectedRing = 0;
  state.victory = false;
  state.gameOver = false;
  state.gameOverReason = '';
  state.rings = puzzle.rings;

  hydra.reset(cfg.id, cfg.hydraHeads);
  shield.reset();
  powerUps.reset(cfg.id);

  if (dom['victory-banner']) dom['victory-banner'].classList.add('hidden');
  if (dom['gameover-banner']) dom['gameover-banner'].classList.add('hidden');

  if (renderer) {
    renderer.setRings(state.rings);
    renderer.setHydraHeads(cfg.hydraHeads);
    renderer.setHydraHeadsList(hydra.heads);
    renderer.setShieldState(shield);
    renderer.setSelectedRing(0);
  }

  renderRingSelector();
  updateHUD();
}

function applyDifficulty(difficultyKey, advanceLevel = false) {
  const cfg = getDifficultyConfig(difficultyKey);
  if (advanceLevel) state.level += 1;
  state.dailyMode = false;

  const wave = getWaveProfile(cfg.id, state.level);
  const puzzle = generatePuzzle(cfg.id, state.level, wave.coupledPair);
  resetRoundState(cfg, puzzle, wave);
}

function applyDailyChallenge() {
  const cfg = getDifficultyConfig('medium');
  const daily = generateDailyPuzzle();
  state.dailyMode = true;
  state.level = 1;
  resetRoundState(cfg, daily, getWaveProfile('medium', 1));
}

function updateHUD() {
  const cfg = getDifficultyConfig(state.difficulty);
  const moveLimit = state.waveProfile.effectiveMoveLimit;
  const alignedCount = countAlignedRings(state.rings);
  const activeHeads = hydra.getActiveCount();
  const displayTime = Math.max(0, Math.ceil(state.timeLeft));
  const comboMult = 1 + Math.min(state.combo, 5) * 0.25;

  setText(dom['hud-difficulty'], cfg.label);
  setText(dom['hud-score'], state.score.toLocaleString());

  if (dom['hud-moves']) {
    setText(dom['hud-moves'], `${state.moves} / ${moveLimit}`);
    dom['hud-moves'].classList.toggle('danger', moveLimit - state.moves <= 5 && !state.victory);
  }

  if (dom['hud-time']) {
    setText(dom['hud-time'], powerUps.isFrozen() ? `${displayTime}s ❄` : `${displayTime}s`);
    dom['hud-time'].classList.toggle('danger', displayTime <= 15 && !state.victory && !powerUps.isFrozen());
  }

  if (dom['hud-hp']) {
    setText(dom['hud-hp'], `${shield.hp}%`);
    dom['hud-hp'].classList.toggle('danger', shield.hp <= 30);
  }

  setText(dom['hud-heads'], `${activeHeads} / ${cfg.hydraHeads}`);
  setText(dom['hud-level'], `Lv ${state.level}${state.waveProfile.isMilestone ? ' ★' : ''}`);
  setText(dom['hud-combo'], `${comboMult.toFixed(2)}x`);
  setText(dom['hud-phase'], `${state.phase} / 22`);

  const shieldBtn = dom['btn-shield'];
  if (shieldBtn) {
    shieldBtn.classList.toggle('active', shield.shieldActive);
    if (shield.shieldActive) {
      shieldBtn.disabled = false;
      setText(shieldBtn, `🛡 Active (${shield.shieldTimer.toFixed(1)}s)`);
    } else if (shield.cooldown > 0) {
      shieldBtn.disabled = true;
      setText(shieldBtn, `🛡 Cooldown (${Math.ceil(shield.cooldown)}s)`);
    } else {
      shieldBtn.disabled = false;
      setText(shieldBtn, '🛡 Shield Ready');
    }
  }

  const freezeBtn = dom['btn-relic-freeze'];
  if (freezeBtn) {
    freezeBtn.classList.toggle('active', powerUps.isFrozen());
    freezeBtn.disabled = state.victory || state.gameOver || (powerUps.charges.freeze <= 0 && !powerUps.isFrozen());
    setText(
      freezeBtn,
      powerUps.isFrozen()
        ? `❄ Frozen (${powerUps.freezeTimer.toFixed(1)}s)`
        : `❄ Starlight Freeze (${powerUps.charges.freeze})`
    );
  }

  const alignBtn = dom['btn-relic-align'];
  if (alignBtn) {
    alignBtn.disabled = state.victory || state.gameOver || powerUps.charges.autoAlign <= 0;
    setText(alignBtn, `✦ Auto-Align (${powerUps.charges.autoAlign})`);
  }

  const severBtn = dom['btn-relic-sever'];
  if (severBtn) {
    severBtn.disabled = state.victory || state.gameOver || powerUps.charges.sever <= 0;
    setText(severBtn, `⚔ Hydra Sever (${powerUps.charges.sever})`);
  }

  setText(dom['btn-rotate-ccw'], `↺ -${cfg.rotationStep}°`);
  setText(dom['btn-rotate-cw'], `+${cfg.rotationStep}° ↻`);

  if (state.victory) {
    setText(dom['status-message'], `Phase 21 — Lv ${state.level} ${state.constellationName} CLEARED!`);
  } else if (state.gameOver) {
    setText(dom['status-message'], `Phase 21 — GAME OVER: ${state.gameOverReason}`);
  } else {
    setText(
      dom['status-message'],
      `Phase 21 — ${state.dailyMode ? 'Daily Challenge' : `Lv ${state.level} (${state.waveProfile.modifierLabel})`} | Beams: ${alignedCount}/${state.rings.length}`
    );
  }
}

function updateDailyButtonLabel() {
  const dailyBtn = dom['btn-daily'];
  if (!dailyBtn) return;
  const { streak } = loadDailyState();
  const done = isDailyCompletedToday();
  setText(
    dailyBtn,
    done ? `📅 Daily ✓ (🔥 ${streak})` : streak > 0 ? `📅 Daily (🔥 ${streak})` : '📅 Daily'
  );
}

function bindDifficultyButtons() {
  const buttons = document.querySelectorAll('.diff-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.id === 'btn-daily') {
        buttons.forEach((b) => b.classList.toggle('active', b === btn));
        applyDailyChallenge();
        return;
      }

      const selected = btn.dataset.difficulty;
      if (!selected || !DIFFICULTIES[selected]) return;

      state.level = 1;
      state.score = 0;
      state.combo = 0;
      buttons.forEach((b) => b.classList.toggle('active', b === btn));
      applyDifficulty(selected);
    });
  });
  updateDailyButtonLabel();
}

function bindActionButtons() {
  const ccwBtn = dom['btn-rotate-ccw'];
  const cwBtn = dom['btn-rotate-cw'];
  const shieldBtn = dom['btn-shield'];
  const hintBtn = document.getElementById('btn-hint');
  const newBtn = document.getElementById('btn-new-puzzle');
  const nextBtn = document.getElementById('btn-next-puzzle');
  const retryBtn = document.getElementById('btn-retry-puzzle');
  const freezeBtn = dom['btn-relic-freeze'];
  const alignBtn = dom['btn-relic-align'];
  const severBtn = dom['btn-relic-sever'];

  if (ccwBtn) {
    ccwBtn.addEventListener('click', () => {
      rotateRingStep(state.selectedRing, -getDifficultyConfig(state.difficulty).rotationStep);
    });
  }

  if (cwBtn) {
    cwBtn.addEventListener('click', () => {
      rotateRingStep(state.selectedRing, getDifficultyConfig(state.difficulty).rotationStep);
    });
  }

  if (shieldBtn) {
    shieldBtn.addEventListener('click', () => {
      if (!state.victory && !state.gameOver && shield.activate()) {
        sound.playShieldActivate();
        updateHUD();
      }
    });
  }

  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      if (state.victory || state.gameOver) return;
      const hint = getAlignmentHint(state.rings);
      if (hint) {
        selectRing(hint.ringIndex);
        setText(dom['status-message'], hint.message);
      }
    });
  }

  if (freezeBtn) {
    freezeBtn.addEventListener('click', () => {
      if (!state.victory && !state.gameOver && powerUps.useFreeze()) {
        state.relicsUsed += 1;
        sound.playRelicActivate('freeze');
        updateHUD();
      }
    });
  }

  if (alignBtn) {
    alignBtn.addEventListener('click', () => {
      if (state.victory || state.gameOver) return;
      const alignedIdx = powerUps.useAutoAlign(state.rings, state.selectedRing);
      if (alignedIdx !== -1) {
        state.relicsUsed += 1;
        sound.playRelicActivate('align');
        sound.playAlignChime(alignedIdx);
        if (renderer) renderer.triggerRingAlignBurst(alignedIdx);
        if (state.waveProfile.lockOnAlign) {
          state.rings[alignedIdx].locked = true;
        }
        checkRoundOutcome();
        renderRingSelector();
        updateHUD();
      }
    });
  }

  if (severBtn) {
    severBtn.addEventListener('click', () => {
      if (!state.victory && !state.gameOver && powerUps.useHydraSever(hydra, shield)) {
        state.relicsUsed += 1;
        sound.playRelicActivate('sever');
        updateHUD();
      }
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !state.victory && !state.gameOver) {
      e.preventDefault();
      if (shield.activate()) {
        sound.playShieldActivate();
        updateHUD();
      }
    }
  });

  if (newBtn) {
    newBtn.addEventListener('click', () => {
      state.combo = 0;
      if (state.dailyMode) applyDailyChallenge();
      else applyDifficulty(state.difficulty, false);
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      applyDifficulty(state.difficulty, true);
    });
  }

  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      if (state.dailyMode) applyDailyChallenge();
      else applyDifficulty(state.difficulty, false);
    });
  }
}

function bindAudioControls() {
  const muteBtn = document.getElementById('btn-mute');
  const volSlider = document.getElementById('volume-slider');

  const unlockMusic = () => {
    sound.startMusic();
    window.removeEventListener('pointerdown', unlockMusic);
    window.removeEventListener('keydown', unlockMusic);
  };
  window.addEventListener('pointerdown', unlockMusic);
  window.addEventListener('keydown', unlockMusic);

  if (muteBtn) {
    muteBtn.addEventListener('click', () => {
      const isMuted = sound.toggleMute();
      muteBtn.classList.toggle('muted', isMuted);
      setText(muteBtn, isMuted ? '🔇 Muted' : '🔊 Sound On');
      if (!isMuted) sound.startMusic();
    });
  }

  if (volSlider) {
    volSlider.addEventListener('input', (e) => {
      sound.setVolume(Number(e.target.value) / 100);
    });
  }
}

function showToastText(text) {
  const container = dom['toast-container'];
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = text;
  container.appendChild(toast);
  window.setTimeout(() => toast.remove(), 3800);
}

function showAchievementToast(badge) {
  showToastText(`${badge.icon} Achievement Unlocked: ${badge.title}`);
}

function bindModal({ modalId, openId, closeIds, onOpen }) {
  const modal = document.getElementById(modalId);
  const openBtn = document.getElementById(openId);
  if (!modal) return;

  const open = () => {
    if (onOpen) onOpen();
    modal.classList.remove('hidden');
  };
  const close = () => modal.classList.add('hidden');

  if (openBtn) openBtn.addEventListener('click', open);
  closeIds.forEach((cid) => {
    const btn = document.getElementById(cid);
    if (btn) btn.addEventListener('click', close);
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) close();
  });
}

function renderLeaderboard() {
  const tbody = document.getElementById('records-tbody');
  if (!tbody) return;
  const records = loadRecords();
  const labels = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

  tbody.innerHTML = ['easy', 'medium', 'hard']
    .map((key) => {
      const r = records[key];
      const fastest = r.fastestClearSec === null ? '—' : `${r.fastestClearSec}s`;
      return `<tr>
        <td>${labels[key]}</td>
        <td>${r.bestScore.toLocaleString()}</td>
        <td>Lv ${r.highestLevel}</td>
        <td>${fastest}</td>
        <td>${r.clears}</td>
      </tr>`;
    })
    .join('');
}

function renderCodex() {
  const grid = document.getElementById('codex-grid');
  if (!grid) return;
  const unlocked = new Set(loadUnlockedAchievements());

  grid.innerHTML = ACHIEVEMENTS.map((b) => {
    const isUnlocked = unlocked.has(b.id);
    return `<div class="badge-card${isUnlocked ? ' unlocked' : ''}">
      <span class="badge-icon">${b.icon}</span>
      <div class="badge-info">
        <h4>${b.title}${isUnlocked ? ' ✓' : ''}</h4>
        <p>${b.desc}</p>
      </div>
    </div>`;
  }).join('');
}

function bindA11ySettings() {
  const settings = loadA11ySettings();
  applyA11ySettings(settings, renderer);

  const chkContrast = document.getElementById('chk-high-contrast');
  const chkMotion = document.getElementById('chk-reduced-motion');
  const chkLabels = document.getElementById('chk-colorblind-labels');

  if (chkContrast) chkContrast.checked = settings.highContrast;
  if (chkMotion) chkMotion.checked = settings.reducedMotion;
  if (chkLabels) chkLabels.checked = settings.colorblindLabels;

  const update = () => {
    settings.highContrast = Boolean(chkContrast?.checked);
    settings.reducedMotion = Boolean(chkMotion?.checked);
    settings.colorblindLabels = Boolean(chkLabels?.checked);
    saveA11ySettings(settings);
    applyA11ySettings(settings, renderer);
  };

  if (chkContrast) chkContrast.addEventListener('change', update);
  if (chkMotion) chkMotion.addEventListener('change', update);
  if (chkLabels) chkLabels.addEventListener('change', update);
}

function init() {
  cacheDom();

  const canvas = document.getElementById('astrolabe-canvas');
  if (canvas) {
    renderer = new AstrolabeRenderer(canvas);
    applyDifficulty(state.difficulty);

    let hudAccum = 0;
    renderer.setOnFrame((dt) => {
      if (state.tabPaused) return;

      shield.update(dt);
      powerUps.update(dt);

      if (!state.victory && !state.gameOver && !powerUps.isFrozen()) {
        state.timeLeft = Math.max(0, state.timeLeft - dt);
        if (state.timeLeft <= 0) {
          triggerGameOver('Time expired before full alignment.');
        }

        const strikes = hydra.update(dt, state.rings);
        if (strikes > 0) sound.playHydraStrike();
        for (let s = 0; s < strikes; s++) {
          shield.applyStrike(state.difficulty);
        }
        if (shield.hp <= 0) {
          triggerGameOver('Astral Shield shattered under Hydra strikes!');
        }
      }

      hudAccum += dt;
      if (hudAccum >= 0.2) {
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

  document.addEventListener('visibilitychange', () => {
    state.tabPaused = document.hidden;
  });

  bindDifficultyButtons();
  bindActionButtons();
  bindAudioControls();
  bindTutorialModal();
  bindA11ySettings();

  bindModal({
    modalId: 'leaderboard-modal',
    openId: 'btn-leaderboard',
    closeIds: ['btn-close-leaderboard', 'btn-done-leaderboard'],
    onOpen: renderLeaderboard,
  });

  const resetBtn = document.getElementById('btn-reset-records');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      resetRecords();
      renderLeaderboard();
    });
  }

  bindModal({
    modalId: 'codex-modal',
    openId: 'btn-codex',
    closeIds: ['btn-close-codex', 'btn-done-codex'],
    onOpen: renderCodex,
  });

  bindModal({
    modalId: 'a11y-modal',
    openId: 'btn-a11y',
    closeIds: ['btn-close-a11y', 'btn-done-a11y'],
  });
}

document.addEventListener('DOMContentLoaded', init);
