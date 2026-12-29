// The frame every world shares: controls on the left, 3D stage with motion-script editor on the right.
import { api } from '../api.js';
import { h, consolePanel } from '../dom.js';
import { createEditor } from '../editor.js';
import { isDone, setDone } from '../progress.js';
import { createStage } from '../stage.js';
import challenges from './challenges.js';
import { parse, createRunner } from './lib/script.js';

export function slider(label, { min, max, step = 1, value = 0, unit = '', oninput }) {
  const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step) });
  const out = h('output', {});
  const show = () => { out.textContent = `${Number(input.value).toFixed(step < 1 ? 2 : 0)}${unit}`; };
  input.value = value;
  show();
  input.addEventListener('input', () => { show(); oninput?.(Number(input.value)); });
  return {
    el: h('label', {}, h('span', {}, label), input, out),
    set(v) { input.value = v; show(); },
    get: () => Number(input.value),
  };
}
export const buttons = (items) => h('div', { class: 'buttons' }, items.map(([label, onclick]) => h('button', { type: 'button', onclick }, label)));
export const group = (title, ...children) => h('section', {}, h('h3', {}, title), ...children);

/**
 * world: {id, title, intro, goal, camera, target, starter, help: [[syntax, meaning]], build(ctx)}
 * build returns {nodes, spec, actions, update(dt, t), interrupt?(), dispose?()}.
 */
export async function mountWorld(el, world) {
  const challenge = challenges.find((c) => c.route.endsWith(`/${world.id}`));
  const key = `${challenge.track}/challenge:${challenge.id}`;
  const file = `worlds/${world.id}.txt`;
  const draftKey = `robotics-bench-script-${world.id}`;

  const stageEl = h('div', { class: 'stage' });
  const editorEl = h('div', { class: 'editor' });
  const output = consolePanel('Press Run to execute the script.');
  const banner = h('p', { class: 'result', role: 'status' }, isDone(key) ? 'Completed. You can try it again any time.' : '');
  const reading = h('div', { class: 'reading' },
    h('a', { href: '#/worlds', class: 'hint' }, 'All robot worlds'),
    h('h1', {}, world.title), h('p', {}, world.intro),
    h('div', { class: 'challenge' }, h('h3', {}, `Challenge: ${challenge.title}`), h('p', {}, world.goal), banner));
  const runButton = h('button', { class: 'primary', onclick: () => run(), title: 'Ctrl+Enter' }, 'Run');
  const stopButton = h('button', { onclick: () => stop('Stopped.'), disabled: true }, 'Stop');
  const bench = h('div', { class: 'bench' }, stageEl,
    h('div', { class: 'bar' }, h('code', {}, file), runButton, stopButton, h('button', { onclick: () => save(), title: 'Ctrl+S' }, 'Save')),
    editorEl, output.el);
  el.append(h('div', { class: 'split worlds-split' }, reading, bench));

  const stage = createStage(stageEl, { position: world.camera, target: world.target });
  let runner = null, alive = true;

  const solved = (message) => {
    banner.textContent = message;
    banner.dataset.state = 'ok';
    setDone(key);
  };
  const view = world.build({ stage, solved, stop: () => stop('Stopped: you took over the controls.') });
  reading.append(...view.nodes, group('Motion script',
    h('p', { class: 'hint' }, 'One command per line, run top to bottom. # starts a comment. Values in [brackets] are optional.'),
    h('dl', { class: 'commands' }, world.help.flatMap(([syntax, meaning]) => [h('dt', {}, h('code', {}, syntax)), h('dd', {}, meaning)]))));

  let saved = null; // content on disk, null when there is no file
  const editor = createEditor(editorEl, { value: world.starter, language: null, onSave: () => save(), onRun: () => run() });
  let initial = world.starter;
  const readFile = () => api.read(file).then((r) => r.content, (e) => { if (e.status === 404) return null; throw e; });
  function keepDraft() {
    if (editor.get() === (saved ?? world.starter)) localStorage.removeItem(draftKey);
    else localStorage.setItem(draftKey, editor.get());
  }
  const draftTimer = setInterval(() => { if (loaded) keepDraft(); }, 500);
  let loaded = false;
  readFile().catch(() => null).then((content) => {
    if (!alive) return;
    saved = content;
    const draft = localStorage.getItem(draftKey);
    if (editor.get() === initial) editor.set(draft ?? content ?? world.starter);
    if (draft != null && draft !== content) output.show('Restored your unsaved edits. Press Save to keep them.');
    loaded = true;
  });

  async function save() {
    try {
      const text = editor.get();
      const disk = await readFile();
      if (disk != null && disk !== saved && disk !== text && !confirm(`${file} has changed on disk. Overwrite it?`)) return;
      await api.write(file, text);
      saved = text;
      keepDraft();
      output.show(`Saved algopractice/${file}`, 'ok');
    } catch (e) { output.show(e.message, 'bad'); }
  }
  function finish() {
    runner = null;
    runButton.disabled = false;
    stopButton.disabled = true;
  }
  function stop(message) {
    if (!runner) return;
    runner.stop();
    finish();
    view.interrupt?.();
    output.show(message);
  }
  function run() {
    stop('');
    let steps;
    try { steps = parse(editor.get(), view.spec); } catch (e) { output.show(e.message, 'bad'); return; }
    view.interrupt?.();
    runButton.disabled = true;
    stopButton.disabled = false;
    runner = createRunner(steps, view.actions, {
      onStep: (s) => output.show(`Line ${s.line}: ${s.cmd} ${s.args.join(' ')}`),
      onDone: () => { finish(); output.show(`Finished ${steps.length} command${steps.length === 1 ? '' : 's'}.`, 'ok'); },
      onError: (e) => { finish(); view.interrupt?.(); output.show(e.message, 'bad'); },
    });
  }
  stage.onTick((dt, t) => {
    runner?.tick(dt);
    view.update(dt, t);
  });

  return () => {
    alive = false;
    if (loaded) keepDraft();
    clearInterval(draftTimer);
    runner?.stop();
    view.dispose?.();
    editor.destroy();
    stage.dispose();
  };
}
