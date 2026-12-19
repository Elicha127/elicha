import { storage } from './storage.js';
import { STRINGS } from './i18n.js';

// L'ordre ici définit l'ordre des sections dans la page ET dans le menu.
export const SECTION_IDS = ['home', 'parcours', 'realisations', 'competences', 'certifications', 'services', 'contact'];

function navLabels(lang) {
  return STRINGS[lang].nav;
}

export function navLinks(lang) {
  const labels = navLabels(lang);
  return SECTION_IDS.map(id => [`#${id}`, labels[id]]);
}

function navMarkup(lang) {
  return navLinks(lang)
    .map(([href, label]) => `<a href="${href}" data-section="${href.slice(1)}">${label}</a>`)
    .join('');
}

function sharedMarkup(lang) {
  return `
  <canvas id="gl" aria-hidden="true"></canvas>
  <div class="lome-tag" id="lome" aria-hidden="true"><span>Lomé</span></div>
  <header>
    <a class="logo" href="#home">elicha<b>.dev</b></a>
    <nav>${navMarkup(lang)}</nav>
    <div>
      <button class="ib" id="lg" aria-label="${STRINGS[lang].palette.lang}">${lang.toUpperCase()}</button>
      <button class="ib" id="pk" aria-label="Menu / Palette (Ctrl+K)">${matchMedia('(hover: none)').matches ? '☰' : '⌘'}</button>
      <button class="ib" id="th" aria-label="Theme">◐</button>
    </div>
  </header>

  <button id="eli" aria-label="Open ELI">
    <svg width="38" height="32" viewBox="0 0 40 34">
      <rect x="3" y="6" width="34" height="24" rx="8" fill="none" stroke="currentColor" stroke-width="2"/>
      <line x1="20" y1="6" x2="20" y2="1" stroke="currentColor" stroke-width="2"/>
      <circle class="ey" cx="14" cy="18" r="3.2" fill="var(--a)"/>
      <circle class="ey" cx="26" cy="18" r="3.2" fill="var(--a)"/>
    </svg>
    <span class="mono" style="font-size:.8rem">&gt;elicha.dev</span>
  </button>

  <div id="chat">
    <div id="msgs"></div>
    <div style="padding:8px;display:flex;gap:6px;flex-wrap:wrap" id="sg"></div>
    <input id="ci" placeholder="${STRINGS[lang].eli.placeholder}">
  </div>

  <div class="ov" id="ov">
    <div class="box">
      <input id="pin" placeholder="${STRINGS[lang].palette.goto}…">
      <div id="pl"></div>
    </div>
  </div>

  <div class="ov z" id="zm"><img alt=""></div>
  <div class="cur"></div>
  <div class="halo"></div>
`;
}

/** Injecte l'en-tête, la navigation, ELI, la palette et le visualiseur d'images dans la page. */
export function renderSharedLayout(lang) {
  document.body.insertAdjacentHTML('afterbegin', sharedMarkup(lang));
  document.querySelector('#zm').onclick = () => document.querySelector('#zm').classList.remove('on');
}

/** Popup de confidentialité : centrée, elle bloque la page jusqu'au clic sur OK (mémorisé ensuite). */
export function renderPrivacyNotice(lang) {
  if (storage.get('privacy-notice-v2')) return;

  document.body.insertAdjacentHTML(
    'beforeend',
    `<div id="note" role="dialog" aria-modal="true" aria-labelledby="note-title">
      <div class="note-box">
        <h3 id="note-title">${STRINGS[lang].privacyTitle}</h3>
        <p>${STRINGS[lang].privacy}</p>
        <button class="btn p" id="note-ok">OK</button>
      </div>
    </div>`
  );

  const okButton = document.querySelector('#note-ok');
  okButton.focus();
  okButton.onclick = () => {
    document.querySelector('#note').remove();
    storage.set('privacy-notice-v2', '1');
  };
}

/** Ouvre en plein écran l'image cliquée, et enregistre l'événement. */
export function openLightbox(src, projectTitle, track) {
  const zoomOverlay = document.querySelector('#zm');
  zoomOverlay.querySelector('img').src = src;
  zoomOverlay.classList.add('on');
  track('project_open', projectTitle);
}

/**
 * Met en surbrillance le lien de nav correspondant à la section actuellement visible
 * à l'écran, pendant que le visiteur défile — sans jamais bloquer le défilement lui-même.
 */
export function initSectionSpy() {
  const navAnchors = [...document.querySelectorAll('header nav a')];

  const spy = new IntersectionObserver(
    entries => {
      const mostVisible = entries.filter(e => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!mostVisible) return;
      navAnchors.forEach(a => a.classList.toggle('on', a.dataset.section === mostVisible.target.id));
    },
    { rootMargin: '-40% 0px -55% 0px', threshold: [0, 0.25, 0.5, 0.75, 1] }
  );

  SECTION_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
}