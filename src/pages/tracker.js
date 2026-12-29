import { h } from '../dom.js';
import { TRACKS, itemsFor } from '../catalog.js';
import { isDone, setDone } from '../progress.js';

const row = (item) => h('li', {},
  h('input', { type: 'checkbox', checked: isDone(item.key), 'aria-label': `${item.title} done`, onchange: (e) => setDone(item.key, e.target.checked) }),
  h('a', { href: item.route }, item.title));

export function trackList(track, { heading = 'h2' } = {}) {
  const { lessons, challenges } = itemsFor(track);
  const all = [...lessons, ...challenges];
  const n = all.filter((i) => isDone(i.key)).length;
  return h('section', { class: 'track', 'data-track': track },
    h(heading, {}, h('a', { href: `#/learn/${track}` }, TRACKS[track].title)),
    h('p', {}, TRACKS[track].blurb),
    h('div', { class: 'meter' },
      h('progress', { max: String(all.length || 1), value: String(n), 'aria-label': `${TRACKS[track].title} progress` }),
      h('span', {}, `${n} of ${all.length} done`)),
    lessons.length ? h('h3', {}, 'Lessons') : null,
    h('ol', {}, lessons.map(row)),
    challenges.length ? h('h3', {}, 'Hands-on challenges') : null,
    h('ol', {}, challenges.map(row)));
}
