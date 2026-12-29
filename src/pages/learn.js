import { marked } from 'marked';
import { api } from '../api.js';
import { h, consolePanel } from '../dom.js';
import { TRACKS, itemsFor, loadText } from '../catalog.js';
import { createEditor } from '../editor.js';
import { onProgress, setDone } from '../progress.js';
import { trackList } from './tracker.js';

const demos = import.meta.glob('../demos/*.js');

export function mount(el, track, id) {
  if (!TRACKS[track]) throw new Error("This track doesn't exist.");
  if (!id) {
    const draw = () => el.replaceChildren(h('div', { class: 'wrap narrow' }, trackList(track, { heading: 'h1' })));
    draw();
    return onProgress(draw);
  }
  return mountLesson(el, track, id);
}

async function mountLesson(el, track, id) {
  const { lessons } = itemsFor(track);
  const index = lessons.findIndex((l) => l.id === id);
  const lesson = lessons[index];
  if (!lesson) throw new Error("This lesson doesn't exist.");
  const next = lessons[index + 1];

  const [body, starter] = await Promise.all([loadText(lesson, 'lesson.md'), loadText(lesson, 'starter.py')]);
  let code = starter;
  try { code = (await api.read(lesson.file)).content; } catch { /* not started yet, or offline */ }

  const out = consolePanel('Run your code, or check it against the tests.');
  const editorEl = h('div', { class: 'editor' });
  const demoEl = h('div', { class: 'demo' });

  const attempt = (label, fn) => async () => {
    out.show(label);
    try { await fn(); } catch (e) { out.show(e.message, 'bad'); }
  };
  const save = () => api.write(lesson.file, editor.get());
  const onSave = attempt('Saving…', async () => { await save(); out.show(`Saved to algopractice/${lesson.file}`); });
  const onRun = attempt('Running…', async () => {
    await save();
    const r = await api.run(lesson.file);
    out.show(r.output || '(no output)', r.ok ? '' : 'bad');
  });
  const onCheck = attempt('Checking…', async () => {
    await save();
    const r = await api.check(track, id);
    out.show(r.ok ? `${r.output}\nAll checks passed. Lesson marked as done.` : r.output, r.ok ? 'ok' : 'bad');
    if (r.ok) setDone(lesson.key);
  });

  el.replaceChildren(h('div', { class: 'split' },
    h('article', { class: 'reading', 'data-track': track },
      h('a', { href: `#/learn/${track}` }, TRACKS[track].title),
      h('h1', {}, lesson.title),
      lesson.demo ? demoEl : null,
      h('div', { class: 'prose', innerHTML: marked.parse(body) }),
      next ? h('p', {}, h('a', { class: 'button', href: next.route }, `Next: ${next.title}`)) : null),
    h('section', { class: 'bench' },
      h('div', { class: 'bar' },
        h('code', {}, `algopractice/${lesson.file}`),
        h('button', { onclick: () => { if (confirm('Replace the editor contents with the starter code?')) editor.set(starter); } }, 'Reset'),
        h('button', { onclick: async () => { if (confirm('Replace the editor contents with the solution?')) editor.set(await loadText(lesson, 'solution.py')); } }, 'Solution'),
        h('button', { onclick: onSave }, 'Save'),
        h('button', { onclick: onRun }, 'Run'),
        h('button', { class: 'primary', onclick: onCheck }, 'Check')),
      editorEl, out.el)));

  const editor = createEditor(editorEl, { value: code, onSave, onRun });
  let stopDemo;
  if (lesson.demo) stopDemo = (await demos[`../demos/${lesson.demo}.js`]()).default(demoEl);
  return () => { editor.destroy(); stopDemo?.(); };
}
