// Foco de luz: la posición del cursor dentro de cada [data-spotlight], en px, como variables CSS
// (--x, --y). Solo con mouse; en pantallas táctiles no hay hover.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  for (const el of document.querySelectorAll<HTMLElement>('[data-spotlight]')) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', `${Math.round(e.clientX - r.left)}px`);
      el.style.setProperty('--y', `${Math.round(e.clientY - r.top)}px`);
    });
  }
}
