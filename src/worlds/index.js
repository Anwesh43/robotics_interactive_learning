import { h } from '../dom.js';
import { challenges } from '../catalog.js';
import { isDone } from '../progress.js';
import { mountWorld } from './shell.js';
import arm from './arm.js';
import hand from './hand.js';
import humanoid from './humanoid.js';
import rover from './rover.js';
import { photo } from '../pages/photo.js';
import { parallax, reveal } from '../motion.js';
import './worlds.css';

const WORLDS = [arm, hand, humanoid, rover];

export async function mount(el, id) {
  if (id) {
    const world = WORLDS.find((w) => w.id === id);
    if (!world) throw new Error("That robot world doesn't exist.");
    return mountWorld(el, world);
  }
  el.append(h('div', { class: 'wrap' },
    h('div', { class: 'intro' }, h('h1', {}, 'Robot worlds'), h('p', {}, 'Four robots to move by hand or with a short motion script. Each has one challenge that counts towards your algorithms track.')),
    h('ul', { class: 'world-list' }, WORLDS.map((w) => {
      const c = challenges.find((x) => x.route === `#/worlds/${w.id}`);
      return h('li', {}, h('a', { href: `#/worlds/${w.id}` },
        photo(w.id),
        h('div', {}, h('h2', {}, w.title), h('p', {}, w.intro),
          h('p', { class: 'hint' }, `${c && isDone(c.key) ? 'Done' : 'Challenge'}: ${c?.title}`))));
    }))));
  const cleanups = [parallax(el), reveal(el.querySelectorAll('.world-list li'))];
  return () => cleanups.forEach((fn) => fn());
}
