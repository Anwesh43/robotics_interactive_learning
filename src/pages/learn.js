import { marked } from 'marked';
import { api } from '../api.js';
import { h, consolePanel } from '../dom.js';
import { TRACKS, itemsFor, loadText } from '../catalog.js';
import { createEditor } from '../editor.js';
import { parallax, pointerDepth } from '../motion.js';
import { isDone, onProgress, setDone } from '../progress.js';
import { cover } from './covers.js';
import { meter, nextLesson } from './tracker.js';

const demos = import.meta.glob('../demos/*.js');

export function mount(el, track, id) {
  if (!TRACKS[track]) throw new Error("This track doesn't exist.");
  return id ? mountLesson(el, track, id) : mountCourse(el, track);
}

function mountCourse(el, track) {
  const { title, blurb } = TRACKS[track];
  const { lessons, challenges } = itemsFor(track);
  const progress = meter(track, title);
  const cta = h('a', { class: 'button primary' });
  const rows = [];
  const row = (item, i) => {
    const box = h('input', { type: 'checkbox', 'aria-label': `${item.title} done`, onchange: (e) => setDone(item.key, e.target.checked) });
    const li = h('li', {}, h('span', { class: 'step', 'aria-hidden': 'true' }, String(i + 1)),
      h('a', { href: item.route }, item.title, item.demo ? h('small', {}, 'Interactive demo') : null), box);
    rows.push({ item, box, li });
    return li;
  };
  const art = cover(track);
  const head = h('header', { class: 'course-head', 'data-track': track, 'data-rest': 'top' },
    h('div', { class: 'course-art', 'data-speed': '-0.35' }, art),
    h('div', { class: 'wrap' }, h('h1', {}, title), h('p', {}, blurb), progress.el, cta));
  el.append(head, h('div', { class: 'wrap syllabus', 'data-track': track },
    h('section', {}, h('h2', {}, 'Lessons'), h('ol', {}, lessons.map(row))),
    challenges.length ? h('section', {}, h('h2', {}, 'Hands-on challenges'), h('ol', {}, challenges.map(row))) : null));

  const update = () => {
    progress.update();
    rows.forEach(({ item, box, li }) => { box.checked = isDone(item.key); li.classList.toggle('done', box.checked); });
    const next = nextLesson(track) ?? challenges.find((c) => !isDone(c.key));
    cta.href = (next ?? lessons[0]).route;
    cta.textContent = next ? `Next: ${next.title}` : 'Course complete. Review lesson 1';
  };
  update();
  const cleanups = [onProgress(update), parallax(el), pointerDepth(head)];
  return () => cleanups.forEach((fn) => fn());
}

async function mountLesson(el, track, id) {
  const { lessons } = itemsFor(track);
  const index = lessons.findIndex((l) => l.id === id);
  const lesson = lessons[index];
  if (!lesson) throw new Error("This lesson doesn't exist.");
  const previous = lessons[index - 1];
  const next = lessons[index + 1];

  const [body, starter] = await Promise.all([loadText(lesson, 'lesson.md'), loadText(lesson, 'starter.py')]);
  let code = starter;
  try { code = (await api.read(lesson.file)).content; } catch { /* not started yet, or offline */ }

  const out = consolePanel('Run your code, or check it against the tests.');
  const editorEl = h('div', { class: 'editor' });
  const demoEl = h('div', { class: 'demo' });

  const badge = h('span', { class: 'badge', hidden: !isDone(lesson.key) }, 'Completed');
  const contents = h('details', { class: 'contents' },
    h('summary', {}, `Lesson ${index + 1} of ${lessons.length}`),
    h('ol', {}, lessons.map((l) => h('li', { class: isDone(l.key) ? 'done' : null },
      h('a', { href: l.route, 'aria-current': l === lesson ? 'page' : null }, l.title)))));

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
    if (r.ok) { setDone(lesson.key); badge.hidden = false; }
  });

  el.replaceChildren(h('div', { class: 'split' },
    h('article', { class: 'reading', 'data-track': track },
      h('a', { href: `#/learn/${track}` }, TRACKS[track].title),
      h('h1', {}, lesson.title), badge, contents,
      lesson.demo ? demoEl : null,
      h('div', { class: 'prose', innerHTML: marked.parse(body) }),
      h('nav', { class: 'pager', 'aria-label': 'Lessons' },
        previous ? h('a', { class: 'button', href: previous.route }, `Previous: ${previous.title}`) : null,
        next ? h('a', { class: 'button primary', href: next.route }, `Next: ${next.title}`)
          : h('a', { class: 'button primary', href: `#/learn/${track}` }, 'Back to the course'))),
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
