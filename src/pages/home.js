import { h } from '../dom.js';
import { TRACKS, itemsFor } from '../catalog.js';
import { isDone, onProgress } from '../progress.js';
import { trackList } from './tracker.js';

export function mount(el) {
  const draw = () => {
    const next = Object.keys(TRACKS).flatMap((t) => itemsFor(t).lessons).find((l) => !isDone(l.key));
    el.replaceChildren(h('div', { class: 'wrap' },
      h('div', { class: 'intro' },
        h('h1', {}, 'Learn robotics by building it'),
        h('p', {}, 'Write the algorithm, wire the circuit, move the robot. Your code is saved to algopractice/, ready to commit.'),
        next && h('a', { class: 'button primary', href: next.route }, `Next lesson: ${next.title}`)),
      h('div', { class: 'tracks' }, Object.keys(TRACKS).map((t) => trackList(t)))));
  };
  draw();
  return onProgress(draw);
}
