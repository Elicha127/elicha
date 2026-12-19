import { openLightbox, initSectionSpy, navLinks } from './layout.js';
import { initCoverflow } from './coverflow.js';
import { initSkillSphere } from './skillsphere.js';
import { initTilt, initDepthTimeline } from './tilt.js';
import { track } from './tracking.js';
import { getLang } from './lang.js';
import { STRINGS } from './i18n.js';

const main = document.querySelector('main');
const lang = getLang();
const t = STRINGS[lang];

/** Points des visiteurs en direct (latitude/longitude arrondies), lus par la scène 3D. */
let liveDots = [];
export const getLiveDots = () => liveDots;

async function fetchJson(name) {
  return (await fetch(`/content/${lang}/${name}.json`)).json();
}

function tag(label, isWarning = false) {
  return `<span class="tag ${isWarning ? 'w' : ''}">${label}</span>`;
}

const isMastered = level => /Mast|Maîtr/i.test(level);
const isLearning = level => /Learn|apprentissage/i.test(level);
const pipCount = level => (isMastered(level) ? 3 : isLearning(level) ? 1 : 2);

function loopTypeWriter(el, texts, { typeSpeed = 45, eraseSpeed = 25, holdMs = 1800, restMs = 500 } = {}) {
  let textIndex = 0;
  let charIndex = 0;
  let erasing = false;

  function tick() {
    const text = texts[textIndex];
    el.textContent = text.slice(0, charIndex);

    if (!erasing && charIndex < text.length) {
      charIndex++;
      setTimeout(tick, typeSpeed);
    } else if (!erasing && charIndex === text.length) {
      erasing = true;
      setTimeout(tick, holdMs);
    } else if (erasing && charIndex > 0) {
      charIndex--;
      setTimeout(tick, eraseSpeed);
    } else {
      erasing = false;
      textIndex = (textIndex + 1) % texts.length;
      setTimeout(tick, restMs);
    }
  }
  tick();
}

function liveLabel(count) {
  if (count === 0) return t.hero.liveNone;
  if (count === 1) return t.hero.liveOne;
  return t.hero.liveMany(count);
}

// Chaque section retourne { html, mount }. `html` est inséré une seule fois pour toute la page ;
// `mount` s'exécute ensuite, une fois les éléments réellement présents dans le DOM.

// ── Accueil ──────────────────────────────────────────────

const HERO_CHIPS = ['Python', 'Docker', 'Linux', 'pfSense'];

async function buildHome() {
  const [site, projects, certifications] = await Promise.all([fetchJson('site'), fetchJson('projects'), fetchJson('certifications')]);

  const mastered = site.skillCategories.flatMap(([, skills]) => skills).filter(([, level]) => isMastered(level)).map(([name]) => name);
  const chips = [...HERO_CHIPS.filter(c => mastered.includes(c)), ...mastered].filter((c, i, all) => all.indexOf(c) === i).slice(0, 4);

  const html = `
    <div class="hero">
      <div class="hero-copy">
        <p class="live"><i></i><span>Lomé, Togo · <span id="lv">…</span></span></p>
        <h1 class="name">${site.name}</h1>
        <p class="role" id="ty" aria-label="${site.role}"></p>
        <p class="lead">${site.welcome}</p>
        <div class="row">
          <a class="btn p" href="#realisations">${t.hero.viewProjects}</a>
          <a class="btn" href="#contact">${t.hero.contactMe}</a>
          <a class="btn" href="/cv?lang=${lang}">${t.hero.downloadCV}</a>
        </div>
      </div>
      <div class="hero-stage">
        <div class="slab">
          <span class="layer"></span><span class="layer"></span><span class="layer"></span><span class="layer"></span><span class="layer"></span>
          <span class="cast"></span>
          <div class="face"><img src="/${site.photo}" alt="${site.name}" fetchpriority="high" width="1100" height="1324"></div>
          ${chips.map((c, i) => `<span class="chip3d c${i + 1}">${c}</span>`).join('')}
        </div>
      </div>
    </div>
    <dl class="ledger">
      <div><dt>${projects.length}+</dt><dd>${t.stats.projects}</dd></div>
      <div><dt>${projects.filter(p => p.cat === 'Infra & DevOps').length}</dt><dd>${t.stats.infra}</dd></div>
      <div><dt>${certifications.length}</dt><dd>${t.stats.certs}</dd></div>
      <div><dt>TG</dt><dd>${t.stats.based}</dd></div>
    </dl>`;

  function mount() {
    async function refreshLiveCount() {
      try {
        const res = await fetch('/api/live');
        if (!res.ok) throw new Error('live');
        const { count, dots } = await res.json();
        liveDots = dots;
        document.querySelector('#lv').textContent = liveLabel(count);
      } catch {
        document.querySelector('#lv').textContent = t.hero.offline;
      }
    }
    refreshLiveCount();
    setInterval(refreshLiveCount, 30_000);
    loopTypeWriter(document.querySelector('#ty'), site.roles);
  }

  return { html, mount };
}

// ── Parcours ─────────────────────────────────────────────

async function buildParcours() {
  const site = await fetchJson('site');
  const items = site.parcours.map(([title, text]) => `<div class="tl-item glass rib"><h3>${title}</h3><p>${text}</p></div>`).join('');
  return { html: `<h2>${t.parcours.title}</h2><div class="tl">${items}</div>`, mount() {} };
}

// ── Compétences ──────────────────────────────────────────

async function buildCompetences() {
  const site = await fetchJson('site');

  const categories = site.skillCategories
    .map(([category, skills]) => {
      const rows = skills
        .map(([name, level]) => {
          const filled = pipCount(level);
          const pips = [1, 2, 3].map(n => `<i class="${n <= filled ? 'on' : ''}"></i>`).join('');
          return `<li><span>${name}</span><span class="pips ${isLearning(level) ? 'w' : ''}" role="img" aria-label="${level}" title="${level}">${pips}</span></li>`;
        })
        .join('');
      return `<div class="glass rib"><h3>${category}</h3><ul>${rows}</ul></div>`;
    })
    .join('');

  const principles = (site.principles || []).map(([title, description]) => `<div><h3>${title}</h3><p>${description}</p></div>`).join('');

  const html = `
    <h2>${t.competences.title}</h2>
    <p class="lead">${t.competences.sub}</p>
    <div class="skills">
      <div class="sphere" id="sphere" aria-hidden="true"></div>
      <div class="skill-cats">${categories}</div>
    </div>
    <h2 style="margin-top:1.6em">${t.competences.principlesTitle}</h2>
    <div class="principles">${principles}</div>`;

  function mount() {
    initSkillSphere(document.getElementById('sphere'), site.skillCategories.flatMap(([, skills]) => skills));
  }
  return { html, mount };
}

// ── Services ─────────────────────────────────────────────

async function buildServices() {
  const site = await fetchJson('site');
  const rows = site.services.map(([title, description]) => `<div><h3>${title}</h3><p>${description}</p></div>`).join('');
  const html = `
    <h2>${t.services.title}</h2>
    <div class="svc">${rows}</div>
    <p class="note">${t.services.note}</p>
    <div class="row"><a class="btn p" href="#contact">${t.services.cta}</a></div>`;
  return { html, mount() {} };
}

// ── Certifications ───────────────────────────────────────

async function buildCertifications() {
  const certifications = await fetchJson('certifications');

  const cards = certifications
    .map(cert => {
      const linkButton = cert.url
        ? `<a class="btn" href="${cert.url}" target="_blank" rel="noopener" data-cert="${cert.title}">${t.realisations.viewOnline}</a>`
        : `<button class="btn off" type="button">${t.certifications.addLink}</button>`;
      return `<div class="cert glass rib" data-tilt="9"><div><h3>${cert.title}</h3><p style="margin:.5rem 0 0">${cert.issuer}</p></div><div class="row">${linkButton}</div></div>`;
    })
    .join('');

  function mount() {
    document.getElementById('certifications').onclick = event => {
      const link = event.target.closest('[data-cert]');
      if (link) track('cert_click', link.dataset.cert);
    };
  }

  return { html: `<h2>${t.certifications.title}</h2><div class="certs">${cards}</div>`, mount };
}

// ── Réalisations : carrousel 3D ──────────────────────────

function projectMedia(project) {
  return project.video
    ? `<video class="ph vid" controls preload="none" playsinline poster="/${project.poster || project.image}" data-title="${project.title}"><source src="/${project.video}" type="video/mp4"></video>`
    : `<img class="ph" src="/${project.image}" alt="${project.title}" data-title="${project.title}" onerror="this.removeAttribute('src')">`;
}

function projectDetail(project) {
  const onlineButton = project.live && project.url
    ? `<a class="btn p" href="${project.url}" target="_blank" rel="noopener" data-link="${project.title}">${t.realisations.viewOnline}</a>`
    : !project.live
    ? tag(t.realisations.noDemo, true)
    : '';
  return `
    <div class="media">${projectMedia(project)}</div>
    <div>
      <div class="row" style="margin-top:0">${tag(project.cat)} ${tag(project.status, !project.live)}</div>
      <h3>${project.title}</h3>
      <p>${project.text}</p>
      <p class="stack">${project.stack}</p>
      <div class="row">${onlineButton}</div>
    </div>`;
}

async function buildRealisations() {
  const projects = await fetchJson('projects');
  const categories = [...new Set(projects.map(p => p.cat))];

  const filterButtons = [`<button class="btn on" data-filter="">${t.realisations.all}</button>`]
    .concat(categories.map(cat => `<button class="btn" data-filter="${cat}">${cat}</button>`))
    .join('');

  const cards = projects
    .map(
      (p, i) => `
      <button class="cf-card" type="button" data-i="${i}" data-cat="${p.cat}" aria-label="${p.title}">
        <div class="cover"><img src="/${p.poster || p.image}" alt="" loading="lazy" draggable="false" onerror="this.remove()"></div>
        <div class="meta"><h3>${p.title}</h3><small>${p.stack}</small></div>
      </button>`
    )
    .join('');

  const html = `
    <h2>${t.realisations.title}</h2>
    <p class="lead">${t.realisations.hint}</p>
    <div class="filters">${filterButtons}</div>
    <div class="cf">
      <div class="cf-stage" tabindex="0" role="group" aria-label="${t.realisations.title}">${cards}</div>
      <button class="ib cf-nav prev" type="button" aria-label="${t.realisations.prev}">‹</button>
      <button class="ib cf-nav next" type="button" aria-label="${t.realisations.next}">›</button>
    </div>
    <div class="cf-detail glass rib" aria-live="polite"></div>`;

  function mount() {
    const root = document.getElementById('realisations');
    const stage = root.querySelector('.cf-stage');
    const detail = root.querySelector('.cf-detail');
    const allCards = [...stage.querySelectorAll('.cf-card')];

    const flow = initCoverflow(stage, {
      onChange: card => (detail.innerHTML = projectDetail(projects[Number(card.dataset.i)])),
      onUser: card => track('project_open', projects[Number(card.dataset.i)].title),
    });

    function applyFilter(cat) {
      const visible = allCards.filter(c => !cat || c.dataset.cat === cat);
      allCards.forEach(c => (c.style.display = visible.includes(c) ? '' : 'none'));
      flow.setCards(visible);
    }
    applyFilter('');

    root.querySelector('.prev').onclick = flow.prev;
    root.querySelector('.next').onclick = flow.next;

    root.onclick = event => {
      const filterButton = event.target.closest('[data-filter]');
      if (filterButton) {
        root.querySelectorAll('[data-filter]').forEach(b => b.classList.toggle('on', b === filterButton));
        applyFilter(filterButton.dataset.filter);
      }
      const image = event.target.closest('.ph');
      if (image && image.getAttribute('src')) openLightbox(image.src, image.dataset.title, track);
      const externalLink = event.target.closest('[data-link]');
      if (externalLink) track('project_link', externalLink.dataset.link);
    };

    // Lecture d'une vidéo de projet : on la compte (l'événement "play" ne remonte pas, d'où la phase de capture)
    root.addEventListener('play', event => track('project_video', event.target.dataset.title || ''), true);
  }

  return { html, mount };
}

// ── Contact ──────────────────────────────────────────────

const SOCIAL_ICONS = {
  linkedin: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="4"/><line x1="8" y1="10" x2="8" y2="17"/><circle cx="8" cy="7" r="1"/><path d="M12 17v-4a2 2 0 0 1 4 0v4"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21l1.6-4.8A8 8 0 1 1 8.8 19.4L3 21z"/><path d="M9 10c0 3 2 5 5 5"/></svg>',
  tiktok: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3v10.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M15 3c.5 2.5 2 4 4.5 4.3"/></svg>',
  github: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 19c-4 1-4-2-6-2m12 4v-3.2c0-.9.3-1.5.7-1.8-2.5-.3-5.2-1.3-5.2-5.6 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.1 1.2a10.8 10.8 0 0 1 5.6 0c2.1-1.5 3.1-1.2 3.1-1.2.6 1.6.2 2.8.1 3.1.7.8 1.1 1.8 1.1 3 0 4.3-2.7 5.3-5.2 5.6.4.3.8 1 .8 2V19"/></svg>',
};

function socialIcon(name) {
  return SOCIAL_ICONS[name.toLowerCase()] || '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>';
}

async function submitContactForm(form, statusEl) {
  const payload = Object.fromEntries(new FormData(form));
  statusEl.textContent = t.contact.sending;

  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    statusEl.textContent = response.ok ? t.contact.sent : result.error;
    if (response.ok) form.reset();
  } catch {
    statusEl.textContent = t.contact.networkError;
  }
}

async function buildContact() {
  const site = await fetchJson('site');
  const options = t.contact.types.map(label => `<option>${label}</option>`).join('');
  const socials = (site.socials || [])
    .map(([label, url]) => `<a class="btn social" href="${url}" target="_blank" rel="noopener">${socialIcon(label)} ${label}</a>`)
    .join('');

  const html = `
    <h2>${t.contact.title}</h2>
    <div class="contact">
      <div>
        <p class="mail">elichaagbodoh@outlook.fr</p>
        <div class="row">
          <button class="btn p" id="cp" type="button">${t.contact.copyEmail}</button>
          <a class="btn" href="/cv?lang=${lang}">CV (PDF)</a>
        </div>
        <div class="row">${socials}</div>
        <p style="font-size:.9rem">${t.contact.cvHint}</p>
      </div>
      <form class="f glass rib" id="cf">
        <input name="n" placeholder="${t.contact.name}" required>
        <input name="e" type="email" placeholder="${t.contact.email}" required>
        <select name="t">${options}</select>
        <input name="b" placeholder="${t.contact.budget}">
        <textarea name="m" rows="5" placeholder="${t.contact.message}" required></textarea>
        <input class="hp" name="w" tabindex="-1" autocomplete="off">
        <button class="btn p">${t.contact.send}</button>
        <span id="st"></span>
      </form>
    </div>`;

  function mount() {
    document.querySelector('#cp').onclick = event => {
      navigator.clipboard?.writeText('elichaagbodoh@outlook.fr');
      event.target.textContent = t.contact.copied;
      track('contact_click', 'email');
    };

    const form = document.querySelector('#cf');
    form.onsubmit = event => {
      event.preventDefault();
      submitContactForm(form, document.querySelector('#st'));
    };
  }

  return { html, mount };
}

// ── Assemblage : toutes les sections dans une seule page, dans l'ordre du menu ──

const SECTION_BUILDERS = [
  ['home', buildHome],
  ['parcours', buildParcours],
  ['realisations', buildRealisations],
  ['competences', buildCompetences],
  ['certifications', buildCertifications],
  ['services', buildServices],
  ['contact', buildContact],
];

export async function renderCurrentPage() {
  const [built, site] = await Promise.all([
    Promise.all(SECTION_BUILDERS.map(([, build]) => build())),
    fetchJson('site'),
  ]);

  const sections = SECTION_BUILDERS
    .map(([id], i) => `<section id="${id}" class="page-section">${id === 'home' ? built[i].html : `<div class="wrap">${built[i].html}</div>`}</section>`)
    .join('');

  const footerSocials = (site.socials || [])
    .map(([label, url]) => `<a class="ib" href="${url}" target="_blank" rel="noopener" aria-label="${label}" title="${label}">${socialIcon(label)}</a>`)
    .join('');

  const footerLinks = navLinks(lang).map(([href, label]) => `<a href="${href}">${label}</a>`).join('');
  const footer = `
    <footer class="site-footer">
      <div class="footer-grid">
        <div class="footer-brand">
          <span class="footer-name">${site.name}<b>.</b></span>
          <p>${site.role}</p>
          <p>Lomé, Togo</p>
        </div>
        <nav class="footer-nav" aria-label="Navigation">${footerLinks}<a href="#home">↑ ${lang === 'fr' ? 'Haut de page' : 'Back to top'}</a></nav>
        <div class="footer-contact">
          <a class="footer-mail" href="mailto:elichaagbodoh@outlook.fr">elichaagbodoh@outlook.fr</a>
          <div class="footer-socials">${footerSocials}</div>
        </div>
      </div>
      <div class="footer-bottom">
        <span>${site.copyright}</span>
      </div>
    </footer>`;

  main.innerHTML = sections + footer;

  built.forEach(section => section.mount && section.mount());
  initSectionSpy();
  initDepthTimeline();
  initTilt();
}
