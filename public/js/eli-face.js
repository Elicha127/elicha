const BLINK_INTERVAL_MS = 4000;

/** Fait suivre les yeux du robot ELI au curseur, et cligner régulièrement. */
export function animateEliFace() {
  const eliButton = document.querySelector('#eli');

  addEventListener('mousemove', event => {
    const box = eliButton.getBoundingClientRect();
    const angle = Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - 28);
    const offsetX = Math.cos(angle) * 2;
    const offsetY = Math.sin(angle) * 2;
    document.querySelectorAll('.ey').forEach(eye => {
      eye.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
    });
  });

  setInterval(() => {
    document.querySelectorAll('.ey').forEach(eye => {
      eye.setAttribute('r', 0.4); // yeux fermés
      setTimeout(() => eye.setAttribute('r', 3.2), 120); // yeux rouverts
    });
  }, BLINK_INTERVAL_MS);
}
