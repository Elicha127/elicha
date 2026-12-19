// Inclinaisons 3D : le portrait suit le curseur depuis n'importe où sur l'écran,
// et les éléments marqués data-tilt s'inclinent vers le pointeur quand on les survole.

const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initTilt() {
  if (!canHover || reduced) return;

  // éléments survolés (certifications, etc.)
  document.querySelectorAll('[data-tilt]').forEach(el => {
    const max = Number(el.dataset.tilt) || 8;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
      el.style.setProperty('--rx', `${((0.5 - py) * 2 * max).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--rx', '0deg');
    });
  });

  // portrait de l'accueil : réagit au curseur partout dans la fenêtre
  const slab = document.querySelector('.slab');
  const hero = document.querySelector('.hero');
  if (!slab || !hero) return;
  addEventListener('pointermove', e => {
    if (scrollY > innerHeight) return;
    const r = slab.getBoundingClientRect();
    const px = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (innerWidth / 2)));
    const py = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (innerHeight / 2)));
    slab.style.setProperty('--ry', `${(px * 16).toFixed(2)}deg`);
    slab.style.setProperty('--rx', `${(-py * 11).toFixed(2)}deg`);
    slab.style.setProperty('--gx', `${(50 + px * 45).toFixed(1)}%`);
    slab.style.setProperty('--gy', `${(30 + py * 40).toFixed(1)}%`);
    hero.style.setProperty('--px', px.toFixed(3));
    hero.style.setProperty('--py', py.toFixed(3));
  }, { passive: true });
}

/** La frise du parcours : chaque étape pivote et recule selon sa distance au centre de l'écran. */
export function initDepthTimeline() {
  const items = [...document.querySelectorAll('.tl-item')];
  if (!items.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let queued = false;

  function update() {
    queued = false;
    const vh = innerHeight;
    for (const el of items) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const d = Math.max(-1.2, Math.min(1.2, ((r.top + r.height / 2) - vh / 2) / (vh * 0.55)));
      const ad = Math.abs(d);
      el.style.setProperty('--d', d.toFixed(3));
      el.style.setProperty('--ad', Math.min(1, ad).toFixed(3));
      el.style.setProperty('--lit', Math.max(0, 1 - ad * 2.2).toFixed(3));
    }
  }
  const request = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  update();
}
