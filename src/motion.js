// Scroll parallax, pointer depth and reveal-on-scroll. All of it is off when the
// visitor prefers reduced motion. Each function returns a cleanup.
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const none = () => {};

/** Moves every [data-speed] inside root as it scrolls; the offset (px) is speed x distance from mid-screen,
 *  capped at [data-limit] x the frame's height so a cropped image never shows its edge. */
export function parallax(root) {
  if (calm()) return none;
  const items = [...root.querySelectorAll('[data-speed]')].map((el) => ({ el, frame: el.parentElement, speed: +el.dataset.speed, limit: +(el.dataset.limit ?? Infinity) }));
  let queued = 0;
  const update = () => {
    queued = 0;
    // Read every position first, then write, so the browser lays out once.
    const moves = items.map(({ frame, speed, limit }) => {
      const r = frame.getBoundingClientRect();
      // Things that start at the top of the page (the hero) are at rest when scroll is 0.
      const from = frame.dataset.rest === 'top' ? r.top + scrollY : innerHeight / 2 - r.height / 2;
      return r.bottom < -200 || r.top > innerHeight + 200 ? null
        : Math.max(-limit * r.height, Math.min(limit * r.height, (r.top - from) * speed));
    });
    items.forEach(({ el }, i) => { if (moves[i] !== null) el.style.setProperty('--y', `${moves[i].toFixed(1)}px`); });
  };
  const queue = () => { queued ||= requestAnimationFrame(update); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  queue();
  return () => { cancelAnimationFrame(queued); removeEventListener('scroll', queue); removeEventListener('resize', queue); };
}

/** Sets --px / --py (-1..1) on el from the pointer, for layers that shift by depth. */
export function pointerDepth(el) {
  if (calm()) return none;
  const move = (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  };
  const leave = () => { el.style.setProperty('--px', 0); el.style.setProperty('--py', 0); };
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);
  return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); };
}

/** Fades elements up the first time they scroll into view. Anything already on screen stays put. */
export function reveal(elements) {
  if (calm()) return none;
  const seen = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.transitionDelay = `${i * 70}ms`;
      e.target.classList.remove('waiting');
      seen.unobserve(e.target);
    });
  });
  for (const el of elements) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add('reveal', 'waiting');
    seen.observe(el);
  }
  return () => seen.disconnect();
}
