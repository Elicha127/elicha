// Sphère de compétences : les mots tournent en 3D, on peut la faire pivoter à la souris ou au doigt.
// Les compétences maîtrisées sont les plus grandes et les plus lumineuses.

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initSkillSphere(container, skills) {
  const items = skills.map(([name, level]) => {
    const span = document.createElement('span');
    span.textContent = name;
    span.className = /Mast|Maîtr/i.test(level) ? 'l3' : /Learn|apprentissage/i.test(level) ? 'l1' : 'l2';
    container.appendChild(span);
    return { el: span, x: 0, y: 0, z: 0 };
  });

  // répartition régulière sur la sphère (spirale de Fibonacci)
  const n = items.length;
  items.forEach((it, i) => {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const th = i * 2.399963;
    [it.x, it.y, it.z] = [Math.cos(th) * r, y, Math.sin(th) * r];
  });

  let ax = 0.25, ay = 0, vx = 0, vy = reduced ? 0 : 0.004;
  let dragging = null, visible = false, hover = false, raf = 0;

  function draw() {
    const w = container.clientWidth, h = container.clientHeight;
    const R = Math.min(w, h) * 0.42;
    const cx = w / 2, cy = h / 2;
    const cosY = Math.cos(ay), sinY = Math.sin(ay), cosX = Math.cos(ax), sinX = Math.sin(ax);

    for (const it of items) {
      let x = it.x * cosY + it.z * sinY;
      let z = -it.x * sinY + it.z * cosY;
      const y = it.y * cosX - z * sinX;
      z = it.y * sinX + z * cosX;
      const persp = 1 / (1.55 - z * 0.55);
      const sx = cx + x * R * persp * 1.18;
      const sy = cy + y * R * persp * 1.18;
      const depth = (z + 1) / 2;
      it.el.style.transform = `translate3d(${(sx).toFixed(1)}px, ${(sy).toFixed(1)}px, 0) translate(-50%, -50%) scale(${(0.7 + depth * 0.55).toFixed(3)})`;
      it.el.style.opacity = (0.22 + depth * 0.78).toFixed(2);
      it.el.style.zIndex = String(Math.round(depth * 100));
    }
  }

  function tick() {
    if (!visible) return;
    if (!dragging) {
      ay += vx + (hover ? 0 : vy);
      ax += (0.25 - ax) * 0.02; // revient doucement à l'inclinaison de départ
      vx *= 0.95;
    }
    draw();
    raf = requestAnimationFrame(tick);
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(raf);
    if (visible) tick();
  }).observe(container);

  container.addEventListener('pointerenter', () => (hover = true));
  container.addEventListener('pointerleave', () => (hover = false));
  container.addEventListener('pointerdown', e => {
    dragging = { x: e.clientX, y: e.clientY, ax, ay };
    container.setPointerCapture(e.pointerId);
  });
  container.addEventListener('pointermove', e => {
    if (!dragging) return;
    const nextAy = dragging.ay + (e.clientX - dragging.x) * 0.008;
    vx = nextAy - ay;
    ay = nextAy;
    ax = Math.max(-1.1, Math.min(1.1, dragging.ax - (e.clientY - dragging.y) * 0.006));
  });
  const release = () => (dragging = null);
  container.addEventListener('pointerup', release);
  container.addEventListener('pointercancel', release);

  draw();
}
