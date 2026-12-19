const supportsCustomCursor = matchMedia('(hover: hover) and (pointer: fine)').matches;
const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Active le curseur personnalisé : un point qui suit la souris, un halo qui suit avec retard. */
export function initCursor() {
  if (!supportsCustomCursor || prefersReducedMotion) return;

  document.body.classList.add('custom-cursor');
  const dot = document.querySelector('.cur');
  const halo = document.querySelector('.halo');

  let mouseX = 0, mouseY = 0;
  let haloX = 0, haloY = 0;

  addEventListener('mousemove', event => {
    mouseX = event.clientX;
    mouseY = event.clientY;
    dot.style.transform = `translate(${mouseX - 3}px, ${mouseY - 3}px)`;

    const overInteractive = event.target.closest('a, button, .ph, input, textarea');
    halo.classList.toggle('h', Boolean(overInteractive));
    halo.textContent = event.target.closest('.ph') ? 'Voir' : event.target.closest('input, textarea') ? 'I' : '';
  });

  // Le halo suit la souris avec un léger retard pour un effet d'inertie
  (function followWithInertia() {
    haloX += (mouseX - haloX) * 0.16;
    haloY += (mouseY - haloY) * 0.16;
    halo.style.transform = `translate(${haloX - 18}px, ${haloY - 18}px)`;
    requestAnimationFrame(followWithInertia);
  })();
}
