/**
 * Hydra Astrolabe - Accessibility & Visual Themes (Phase 20)
 */

const A11Y_KEY = 'hydra_astrolabe_a11y_v1';

export function loadA11ySettings() {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const defaults = {
    highContrast: false,
    reducedMotion: Boolean(prefersReduced),
    colorblindLabels: false,
  };

  try {
    const raw = window.localStorage.getItem(A11Y_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch (_) {
    return defaults;
  }
}

export function saveA11ySettings(settings) {
  try {
    window.localStorage.setItem(A11Y_KEY, JSON.stringify(settings));
  } catch (_) {
    // Ignore storage errors
  }
}

export function applyA11ySettings(settings, renderer) {
  document.body.classList.toggle('high-contrast', Boolean(settings.highContrast));
  if (renderer) {
    renderer.setAccessibility({
      reducedMotion: Boolean(settings.reducedMotion),
      showRingLabels: Boolean(settings.colorblindLabels),
    });
  }
}
