/**
 * Hydra Astrolabe - Phase 1 Bootstrap
 */

const state = {
  difficulty: 'easy',
  score: 0,
  moves: 0,
  phase: 1,
};

const DIFFICULTY_LABELS = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

function updateHUD() {
  const diffLabel = DIFFICULTY_LABELS[state.difficulty];
  document.getElementById('hud-difficulty').textContent = diffLabel;
  document.getElementById('hud-score').textContent = String(state.score);
  document.getElementById('hud-moves').textContent = String(state.moves);
  document.getElementById('core-status').textContent = `Difficulty: ${diffLabel}`;
  document.getElementById('status-message').textContent =
    `Phase 1 active — ${diffLabel} mode selected.`;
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
  bindDifficultyButtons();
  updateHUD();
}

document.addEventListener('DOMContentLoaded', init);
