// Carrousel 3D (« coverflow ») : les cartes défilent en profondeur autour de la carte active.
// Glisser, balayer, flèches du clavier, boutons précédent/suivant, clic sur une carte voisine.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initCoverflow(stage, { onChange, onUser } = {}) {
  let cards = [];
  let pos = 0;        // position continue (peut être entre deux cartes pendant le glissement)
  let target = 0;     // carte visée
  let raf = 0;
  let loop = true;

  const wrap = (d, n) => (loop ? ((((d + n / 2) % n) + n) % n) - n / 2 : d);

  function layout() {
    const n = cards.length;
    const narrow = stage.clientWidth < 700;
    const gap = narrow ? 150 : 270;
    cards.forEach((card, i) => {
      const d = wrap(i - pos, n);
      const ad = Math.abs(d);
      const side = Math.sign(d);
      const x = ad <= 1 ? d * gap : side * (gap + (ad - 1) * gap * 0.42);
      const rot = -Math.max(-1.6, Math.min(1.6, d)) * 38;
      const z = -Math.min(ad, 3) * (narrow ? 90 : 130);
      const scale = 1 - Math.min(ad, 3) * 0.05 + Math.max(0, 1 - ad) * 0.07;
      card.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = String(Math.max(0, 1 - Math.max(0, ad - 1.3) * 0.55));
      card.style.zIndex = String(100 - Math.round(ad * 10));
      card.style.visibility = ad > 3.1 ? 'hidden' : 'visible';
      card.style.pointerEvents = ad > 3.1 ? 'none' : 'auto';
      card.classList.toggle('on', ad < 0.5);
      card.tabIndex = ad < 0.5 ? 0 : -1;
      card.setAttribute('aria-current', ad < 0.5 ? 'true' : 'false');
    });
  }

  function animate() {
    cancelAnimationFrame(raf);
    const step = () => {
      const diff = target - pos;
      if (Math.abs(diff) < 0.002 || reduced) {
        pos = target;
        layout();
        return;
      }
      pos += diff * 0.13;
      layout();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  let lastReported = -1;
  function report(byUser) {
    const n = cards.length;
    if (!n) return;
    const idx = ((Math.round(target) % n) + n) % n;
    if (idx !== lastReported) {
      lastReported = idx;
      onChange?.(cards[idx], idx);
      if (byUser) onUser?.(cards[idx], idx);
    }
  }

  function go(to, byUser = true) {
    target = to;
    animate();
    report(byUser);
  }

  function setCards(list, startAt = 0) {
    cards = list;
    loop = cards.length >= 5;
    pos = target = startAt;
    lastReported = -1;
    layout();
    report(false);
  }

  // ── glisser avec la souris, le doigt ou le stylet ──
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('.cf-nav')) return;
    drag = { x: e.clientX, start: pos, moved: false, id: e.pointerId };
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) {
      drag.moved = true;
      stage.classList.add('drag');
      stage.setPointerCapture?.(drag.id);
      cancelAnimationFrame(raf);
    }
    if (drag.moved) {
      pos = drag.start - dx / (stage.clientWidth < 700 ? 150 : 250);
      if (!loop) pos = Math.max(0, Math.min(cards.length - 1, pos));
      layout();
    }
  });
  const end = () => {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    stage.classList.remove('drag');
    if (moved) {
      stage._justDragged = true;
      setTimeout(() => (stage._justDragged = false), 60);
      go(Math.round(pos));
    }
  };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);

  // clic sur une carte voisine : elle vient au premier plan
  stage.addEventListener('click', e => {
    if (stage._justDragged) return;
    const card = e.target.closest('.cf-card');
    if (!card) return;
    const i = cards.indexOf(card);
    const d = wrap(i - Math.round(pos), cards.length);
    if (d !== 0) go(Math.round(pos) + d);
  });

  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(Math.round(pos) + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(Math.round(pos) - 1); }
  });

  addEventListener('resize', layout);

  return {
    setCards,
    next: () => go(Math.round(pos) + 1),
    prev: () => go(Math.round(pos) - 1),
  };
}
