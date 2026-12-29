import '@fontsource-variable/rethink-sans';
import '@fontsource/spline-sans-mono';
import './ui.css';
import { api } from './api.js';
import { h } from './dom.js';
import { loadProgress } from './progress.js';

// Each page module exports mount(el, ...routeArgs) and may return (or resolve to) a cleanup function.
const pages = {
  '': () => import('./pages/home.js'),
  learn: () => import('./pages/learn.js'),
  practice: () => import('./pages/practice.js'),
};
for (const [path, load] of Object.entries(import.meta.glob('./{circuits,worlds,mujoco}/index.js'))) {
  pages[path.split('/')[1]] = load;
}

const app = document.getElementById('app');
let cleanup;
let visit = 0;

async function route() {
  const mine = ++visit;
  const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  cleanup?.();
  cleanup = undefined;
  const el = h('div', { class: `page page-${name || 'home'}` });
  app.replaceChildren(el);
  scrollTo(0, 0);
  document.querySelectorAll('.top nav a').forEach((a) => {
    const target = a.getAttribute('href');
    if (location.hash === target || location.hash.startsWith(target + '/')) {
      a.setAttribute('aria-current', 'page');
      a.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    } else a.removeAttribute('aria-current');
  });
  try {
    if (!pages[name]) throw new Error("This page doesn't exist.");
    const dispose = await (await pages[name]()).mount(el, ...args);
    if (mine === visit) cleanup = dispose;
    else dispose?.();
  } catch (e) {
    console.error(e);
    el.replaceChildren(h('div', { class: 'wrap' }, h('h1', {}, "Couldn't open this page"), h('p', {}, e.message), h('a', { href: '#/' }, 'Back to your tracks')));
  }
}

addEventListener('hashchange', route);
api.health().catch(() => { document.getElementById('offline').hidden = false; });
await loadProgress();
route();
