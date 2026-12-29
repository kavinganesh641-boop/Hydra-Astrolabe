/**
 * Hydra Astrolabe - Phase 11 Bootstrap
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
  phase: 20,
  selectedRing: 0,
  victory: false,
  gameOver: false,
  gameOverReason: '',
  rings: [],
};

let renderer = null;
const hydra = new HydraManager();
const shield = new ShieldSystem();
const powerUps = new PowerUpManager();
const sound = new SoundEngine();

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

  const goBanner = document.getElementById('gameover-banner');
  const goSub = document.getElementById('gameover-subtitle');
  if (goBanner) goBanner.classList.remove('hidden');
  if (goSub) goSub.textContent = reason;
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

    const banner = document.getElementById('victory-banner');
    const subtitle = document.getElementById('victory-subtitle');
    if (banner) banner.classList.remove('hidden');
    if (subtitle) {
      const milestoneTag = milestoneBonus ? ` + Milestone ${milestoneBonus}` : '';
      const bestTag = isNewBest ? ' ★ NEW BEST!' : '';
      subtitle.textContent =
        `+${earned} pts (Base ${breakdown.basePoints} + Precision ${breakdown.precisionBonus} + Time ${breakdown.timeBonus}${milestoneTag}, ×${breakdown.comboMult.toFixed(2)})${bestTag}`;
    }
    return;
  }

  if (!allAligned && state.moves >= moveLimit) {
    triggerGameOver(`Move limit (${moveLimit}) reached before full alignment.`);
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
    btn.className = `ring-pill${idx === state.selectedRing ? ' active' : ''}${ring.locked ? ' locked' : ''}`;
    const lockIcon = ring.locked ? ' 🔒' : aligned ? ' ✓' : '';
    btn.innerHTML = `<span class="ring-dot" style="background:${aligned ? '#34d399' : ring.color}"></span>Ring ${idx + 1}${lockIcon}`;
    btn.addEventListener('click', () => selectRing(idx));
    container.appendChild(btn);
  });
}

function applyDifficulty(difficultyKey, advanceLevel = false) {
  const cfg = getDifficultyConfig(difficultyKey);
  if (advanceLevel) {
    state.level += 1;
  }

  const wave = getWaveProfile(cfg.id, state.level);
  const puzzle = generatePuzzle(cfg.id, state.level, wave.coupledPair);

  state.difficulty = cfg.id;
  state.dailyMode = false;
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

  const vBanner = document.getElementById('victory-banner');
  const goBanner = document.getElementById('gameover-banner');
  if (vBanner) vBanner.classList.add('hidden');
  if (goBanner) goBanner.classList.add('hidden');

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

function updateHUD() {
  const cfg = getDifficultyConfig(state.difficulty);
  const moveLimit = state.waveProfile.effectiveMoveLimit;
  const alignedCount = countAlignedRings(state.rings);
  const activeHeads = hydra.getActiveCount();
  const displayTime = Math.max(0, Math.ceil(state.timeLeft));
  const comboMult = 1 + Math.min(state.combo, 5) * 0.25;

  document.getElementById('hud-difficulty').textContent = cfg.label;
  document.getElementById('hud-score').textContent = state.score.toLocaleString();

  const movesEl = document.getElementById('hud-moves');
  movesEl.textContent = `${state.moves} / ${moveLimit}`;
  movesEl.classList.toggle('danger', moveLimit - state.moves <= 5 && !state.victory);

  const timeEl = document.getElementById('hud-time');
  timeEl.textContent = powerUps.isFrozen() ? `${displayTime}s ❄` : `${displayTime}s`;
  timeEl.classList.toggle('danger', displayTime <= 15 && !state.victory && !powerUps.isFrozen());

  const hpEl = document.getElementById('hud-hp');
  hpEl.textContent = `${shield.hp}%`;
  hpEl.classList.toggle('danger', shield.hp <= 30);

  document.getElementById('hud-heads').textContent = `${activeHeads} / ${cfg.hydraHeads}`;
  document.getElementById('hud-level').textContent =
    `Lv ${state.level}${state.waveProfile.isMilestone ? ' ★' : ''}`;
  document.getElementById('hud-combo').textContent = `${comboMult.toFixed(2)}x`;
  document.getElementById('hud-phase').textContent = `${state.phase} / 22`;

  const shieldBtn = document.getElementById('btn-shield');
  if (shieldBtn) {
    shieldBtn.classList.toggle('active', shield.shieldActive);
    if (shield.shieldActive) {
      shieldBtn.disabled = false;
      shieldBtn.textContent = `🛡 Active (${shield.shieldTimer.toFixed(1)}s)`;
    } else if (shield.cooldown > 0) {
      shieldBtn.disabled = true;
      shieldBtn.textContent = `🛡 Cooldown (${Math.ceil(shield.cooldown)}s)`;
    } else {
      shieldBtn.disabled = false;
      shieldBtn.textContent = '🛡 Shield Ready';
    }
  }

  const freezeBtn = document.getElementById('btn-relic-freeze');
  const alignBtn = document.getElementById('btn-relic-align');
  const severBtn = document.getElementById('btn-relic-sever');

  if (freezeBtn) {
    freezeBtn.classList.toggle('active', powerUps.isFrozen());
    freezeBtn.disabled = state.victory || state.gameOver || (powerUps.charges.freeze <= 0 && !powerUps.isFrozen());
    freezeBtn.textContent = powerUps.isFrozen()
      ? `❄ Frozen (${powerUps.freezeTimer.toFixed(1)}s)`
      : `❄ Starlight Freeze (${powerUps.charges.freeze})`;
  }

  if (alignBtn) {
    alignBtn.disabled = state.victory || state.gameOver || powerUps.charges.autoAlign <= 0;
    alignBtn.textContent = `✦ Auto-Align (${powerUps.charges.autoAlign})`;
  }

  if (severBtn) {
    severBtn.disabled = state.victory || state.gameOver || powerUps.charges.sever <= 0;
    severBtn.textContent = `⚔ Hydra Sever (${powerUps.charges.sever})`;
  }

  const ccwBtn = document.getElementById('btn-rotate-ccw');
  const cwBtn = document.getElementById('btn-rotate-cw');
  if (ccwBtn) ccwBtn.textContent = `↺ -${cfg.rotationStep}°`;
  if (cwBtn) cwBtn.textContent = `+${cfg.rotationStep}° ↻`;

  const statusEl = document.getElementById('status-message');
  if (state.victory) {
    statusEl.textContent = `Phase 20 — Lv ${state.level} ${state.constellationName} CLEARED!`;
  } else if (state.gameOver) {
    statusEl.textContent = `Phase 20 — GAME OVER: ${state.gameOverReason}`;
  } else {
    statusEl.textContent =
      `Phase 20 — ${state.dailyMode ? 'Daily Challenge' : `Lv ${state.level} (${state.waveProfile.modifierLabel})`} | Beams: ${alignedCount}/${state.rings.length}`;
  }
}

function applyDailyChallenge() {
  const cfg = getDifficultyConfig('medium');
  const daily = generateDailyPuzzle();

  state.difficulty = 'medium';
  state.dailyMode = true;
  state.level = 1;
  state.waveProfile = getWaveProfile('medium', 1);
  state.constellationName = daily.constellationName;
  state.moves = 0;
  state.relicsUsed = 0;
  state.timeLeft = cfg.timeLimit;
  state.selectedRing = 0;
  state.victory = false;
  state.gameOver = false;
  state.gameOverReason = '';
  state.rings = daily.rings;

  hydra.reset('medium', cfg.hydraHeads);
  shield.reset();
  powerUps.reset('medium');

  const vBanner = document.getElementById('victory-banner');
  const goBanner = document.getElementById('gameover-banner');
  if (vBanner) vBanner.classList.add('hidden');
  if (goBanner) goBanner.classList.add('hidden');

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

function updateDailyButtonLabel() {
  const dailyBtn = document.getElementById('btn-daily');
  if (!dailyBtn) return;
  const { streak } = loadDailyState();
  const done = isDailyCompletedToday();
  dailyBtn.textContent = done
    ? `📅 Daily ✓ (🔥 ${streak})`
    : streak > 0
      ? `📅 Daily (🔥 ${streak})`
      : '📅 Daily';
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
  const ccwBtn = document.getElementById('btn-rotate-ccw');
  const cwBtn = document.getElementById('btn-rotate-cw');
  const shieldBtn = document.getElementById('btn-shield');
  const hintBtn = document.getElementById('btn-hint');
  const newBtn = document.getElementById('btn-new-puzzle');
  const nextBtn = document.getElementById('btn-next-puzzle');
  const retryBtn = document.getElementById('btn-retry-puzzle');

  const freezeBtn = document.getElementById('btn-relic-freeze');
  const alignBtn = document.getElementById('btn-relic-align');
  const severBtn = document.getElementById('btn-relic-sever');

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
        document.getElementById('status-message').textContent = hint.message;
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
      muteBtn.textContent = isMuted ? '🔇 Muted' : '🔊 Sound On';
      if (!isMuted) sound.startMusic();
    });
  }

  if (volSlider) {
    volSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value) / 100;
      sound.setVolume(val);
    });
  }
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

function bindLeaderboardModal() {
  const modal = document.getElementById('leaderboard-modal');
  const openBtn = document.getElementById('btn-leaderboard');
  const closeBtn = document.getElementById('btn-close-leaderboard');
  const doneBtn = document.getElementById('btn-done-leaderboard');
  const resetBtn = document.getElementById('btn-reset-records');
  if (!modal) return;

  const open = () => {
    renderLeaderboard();
    modal.classList.remove('hidden');
  };
  const close = () => modal.classList.add('hidden');

  if (openBtn) openBtn.addEventListener('click', open);
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (doneBtn) doneBtn.addEventListener('click', close);
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      resetRecords();
      renderLeaderboard();
    });
  }
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
}

function showToastText(text) {
  const container = document.getElementById('toast-container');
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

function bindCodexModal() {
  const modal = document.getElementById('codex-modal');
  const openBtn = document.getElementById('btn-codex');
  const closeBtn = document.getElementById('btn-close-codex');
  const doneBtn = document.getElementById('btn-done-codex');
  if (!modal) return;

  const open = () => {
    renderCodex();
    modal.classList.remove('hidden');
  };
  const close = () => modal.classList.add('hidden');

  if (openBtn) openBtn.addEventListener('click', open);
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (doneBtn) doneBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
}

function bindA11yModal() {
  const settings = loadA11ySettings();
  applyA11ySettings(settings, renderer);

  const modal = document.getElementById('a11y-modal');
  const openBtn = document.getElementById('btn-a11y');
  const closeBtn = document.getElementById('btn-close-a11y');
  const doneBtn = document.getElementById('btn-done-a11y');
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

  if (!modal) return;
  const open = () => modal.classList.remove('hidden');
  const close = () => modal.classList.add('hidden');

  if (openBtn) openBtn.addEventListener('click', open);
  if (closeBtn) closeBtn.addEventListener('click', close);
  if (doneBtn) doneBtn.addEventListener('click', close);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) close();
  });
}

function init() {
  const canvas = document.getElementById('astrolabe-canvas');
  if (canvas) {
    renderer = new AstrolabeRenderer(canvas);
    applyDifficulty(state.difficulty);

    let hudAccum = 0;
    renderer.setOnFrame((dt) => {
      shield.update(dt);
      powerUps.update(dt);

      if (!state.victory && !state.gameOver) {
        if (!powerUps.isFrozen()) {
          state.timeLeft = Math.max(0, state.timeLeft - dt);
          if (state.timeLeft <= 0) {
            triggerGameOver('Time expired before full alignment.');
          }

          const strikes = hydra.update(dt, state.rings);
          if (strikes > 0) {
            sound.playHydraStrike();
          }
          for (let s = 0; s < strikes; s++) {
            shield.applyStrike(state.difficulty);
          }
          if (shield.hp <= 0) {
            triggerGameOver('Astral Shield shattered under Hydra strikes!');
          }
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

  bindDifficultyButtons();
  bindActionButtons();
  bindAudioControls();
  bindTutorialModal();
  bindLeaderboardModal();
  bindCodexModal();
  bindA11yModal();
}

document.addEventListener('DOMContentLoaded', init);
