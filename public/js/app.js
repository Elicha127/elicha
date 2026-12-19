import { renderSharedLayout, renderPrivacyNotice, navLinks, SECTION_IDS } from './layout.js';
import { restoreTheme, toggleTheme } from './theme.js';
import { getLang, toggleLang } from './lang.js';
import { STRINGS, PAGE_TITLES } from './i18n.js';
import { initCursor } from './cursor.js';
import { animateEliFace } from './eli-face.js';
import { initChat } from './chat.js';
import { initPalette } from './palette.js';
import { renderCurrentPage, getLiveDots } from './pages.js';
import { initScene } from './scene.js';
import { track } from './tracking.js';

const lang = getLang();
const t = STRINGS[lang];

document.documentElement.lang = lang;
document.title = PAGE_TITLES[lang].home;

restoreTheme();

renderSharedLayout(lang);
renderPrivacyNotice(lang);
track('pageview');

document.querySelector('#th').onclick = toggleTheme;
document.querySelector('#lg').onclick = toggleLang;
initCursor();
animateEliFace();
initChat();

initPalette([
  ...navLinks(lang).map(([href, label]) => [`${t.palette.goto}${label}`, () => document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' })]),
  [t.palette.theme, toggleTheme],
  [t.palette.chat, () => document.querySelector('#eli').click()],
  [t.palette.cv, () => (location.href = `/cv?lang=${lang}`)],
  [t.palette.lang, toggleLang],
]);

await renderCurrentPage();

// Fond 3D (WebGL). Sans WebGL, ou en cas d'erreur, le site reste complet avec un simple fond dégradé.
try {
  const scene = initScene({
    canvas: document.getElementById('gl'),
    sectionIds: SECTION_IDS,
    getVisitors: getLiveDots,
    label: document.getElementById('lome'),
  });
  if (!scene) document.body.classList.add('no-gl');
} catch (error) {
  console.warn('Fond 3D indisponible :', error);
  document.body.classList.add('no-gl');
}

