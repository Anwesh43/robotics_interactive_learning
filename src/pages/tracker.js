import { h } from '../dom.js';
import { itemsFor } from '../catalog.js';
import { isDone } from '../progress.js';

export const countOf = (track) => {
  const { lessons, challenges } = itemsFor(track);
  const all = [...lessons, ...challenges];
  return { done: all.filter((i) => isDone(i.key)).length, total: all.length };
};

export const nextLesson = (track) => itemsFor(track).lessons.find((l) => !isDone(l.key));

/** Progress bar for one track -> {el, update} */
export function meter(track, label) {
  const bar = h('progress', { 'aria-label': `${label} progress` });
  const text = h('span', {});
  const update = () => {
    const { done, total } = countOf(track);
    bar.max = total || 1;
    bar.value = done;
    text.textContent = `${done} of ${total} done`;
  };
  update();
  return { el: h('div', { class: 'meter', 'data-track': track }, bar, text), update };
}
