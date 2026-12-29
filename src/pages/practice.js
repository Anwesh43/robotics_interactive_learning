import { api } from '../api.js';
import { h, consolePanel } from '../dom.js';
import { createEditor } from '../editor.js';

const langOf = (p) => (p.endsWith('.py') ? 'python' : p.endsWith('.xml') ? 'xml' : null);

export async function mount(el) {
  const out = consolePanel('Pick a file, or create one. Everything here lives in algopractice/ in your repository.');
  const list = h('ul', { class: 'files' });
  const editorEl = h('div', { class: 'editor' });
  const title = h('code', {}, 'No file open');
  let path = null;
  let editor = null;
  let savedText = '';

  const attempt = (fn) => async (e) => {
    e?.preventDefault?.();
    try { await fn(); } catch (err) { out.show(err.message, 'bad'); }
  };
  const save = async () => {
    if (!path) throw new Error('Open or create a file first.');
    await api.write(path, editor.get());
    savedText = editor.get();
  };
  const onSave = attempt(async () => { await save(); out.show(`Saved to algopractice/${path}`); });
  const onRun = attempt(async () => {
    await save();
    if (!path.endsWith('.py')) throw new Error('Only .py files can be run.');
    out.show('Running…');
    const r = await api.run(path);
    out.show(r.output || '(no output)', r.ok ? '' : 'bad');
  });

  async function refresh() {
    const { files } = await api.files();
    list.replaceChildren(...files.map((f) => h('li', {}, h('button', { 'aria-current': f === path ? 'true' : null, onclick: attempt(() => open(f)) }, f))));
    if (!files.length) list.append(h('li', {}, 'No files yet.'));
  }
  async function open(f) {
    if (editor && editor.get() !== savedText && !confirm(`Discard unsaved changes to ${path}?`)) return;
    const { content } = await api.read(f);
    editor?.destroy();
    path = f;
    savedText = content;
    title.textContent = `algopractice/${f}`;
    editor = createEditor(editorEl, { value: content, language: langOf(f), onSave, onRun });
    await refresh();
  }

  const name = h('input', { type: 'text', placeholder: 'algorithms/my_planner.py', 'aria-label': 'New file path', required: true });
  const create = attempt(async () => {
    const f = name.value.trim();
    if ((await api.files()).files.includes(f)) throw new Error(`${f} already exists.`);
    await api.write(f, f.endsWith('.py') ? '"""What this file does."""\n' : '');
    name.value = '';
    await open(f);
  });
  const message = h('input', { type: 'text', value: 'Add robotics practice', 'aria-label': 'Commit message', required: true });
  const commit = attempt(async () => {
    if (editor && editor.get() !== savedText) await save();
    out.show((await api.commit(message.value)).output, 'ok');
  });
  const push = attempt(async () => { out.show('Pushing…'); out.show((await api.push()).output, 'ok'); });

  el.append(h('div', { class: 'split files-split' },
    h('aside', { class: 'reading' },
      h('h1', {}, 'My files'),
      h('form', { class: 'inline', onsubmit: create }, name, h('button', {}, 'Create')),
      list,
      h('h2', {}, 'Commit to GitHub'),
      h('form', { class: 'inline', onsubmit: commit }, message, h('button', {}, 'Commit')),
      h('p', { class: 'hint' }, 'Commits only algopractice/, on the branch you have checked out.'),
      h('button', { onclick: push }, 'Push branch')),
    h('section', { class: 'bench' },
      h('div', { class: 'bar' }, title, h('button', { onclick: onSave }, 'Save'), h('button', { class: 'primary', onclick: onRun }, 'Run')),
      editorEl, out.el)));
  await attempt(refresh)();
  return () => editor?.destroy();
}
