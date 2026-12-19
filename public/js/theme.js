import { storage } from './storage.js';

const THEME_KEY = 'th-v4';

// Thème utilisé quand le visiteur n'a jamais cliqué sur le bouton de thème.
// Pour revenir au réglage automatique (suivre les préférences du système), remplacez 'dark' par null.
const DEFAULT_THEME = 'light';

function systemTheme() {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function currentTheme() {
  return document.documentElement.dataset.theme || DEFAULT_THEME || systemTheme();
}

/** Applique le thème (mémorisé, sinon celui par défaut) au chargement de la page. */
export function restoreTheme() {
  const saved = storage.get(THEME_KEY);
  document.documentElement.dataset.theme = saved || DEFAULT_THEME || systemTheme();
}

/** Bascule clair ↔ sombre, avec une transition circulaire quand le navigateur la supporte. */
export function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  const apply = () => {
    document.documentElement.dataset.theme = next;
    storage.set(THEME_KEY, next);
  };

  if (document.startViewTransition) {
    document.startViewTransition(apply);
  } else {
    apply();
  }
}