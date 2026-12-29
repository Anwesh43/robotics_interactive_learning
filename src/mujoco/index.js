import { api } from '../api.js';
import { h, consolePanel } from '../dom.js';
import { createEditor } from '../editor.js';
import { createViewer } from './viewer.js';
import fallingBox from './templates/falling_box.py?raw';
import pendulum from './templates/pendulum_pd.py?raw';
import cartPole from './templates/cart_pole.py?raw';
import armReach from './templates/arm_reach.py?raw';
import handGrasp from './templates/hand_grasp.py?raw';
import humanoid from './templates/humanoid_stand.py?raw';
import './mujoco.css';

const TEMPLATES = [
  ['falling_box', 'Falling box', 'Gravity and contact, no control.', fallingBox],
  ['pendulum_pd', 'Pendulum with PD control', 'Drive a joint to a target angle.', pendulum],
  ['cart_pole', 'Cart-pole balance', 'Keep a pole upright with state feedback.', cartPole],
  ['arm_reach', 'Two-link arm reaching', 'Inverse kinematics and position actuators.', armReach],
  ['hand_grasp', 'Hand closing on a ball', 'Contact-rich grasping.', handGrasp],
  ['humanoid_stand', 'Standing humanoid', 'Hold a pose with PD control and take a push.', humanoid],
];
const LAST = 'robotics-bench-mujoco-file';
const DRAFT = 'robotics-bench-mujoco-draft:';

export async function mount(el) {
  const env = h('div', { class: 'env' }, 'Checking the Python environment…');
  const picker = h('select', { 'aria-label': 'Template', onchange: () => open(picker.value) },
    TEMPLATES.map(([id, title]) => h('option', { value: id }, title)));
  const about = h('p', { class: 'hint' });
  const name = h('input', { type: 'text', 'aria-label': 'File name', spellcheck: 'false', onchange: () => rename() });
  const path = h('code', {});
  const stageEl = h('div', { class: 'stage' });
  const playButton = h('button', { onclick: () => setPlaying(!playing), disabled: true }, 'Play');
  const scrub = h('input', { type: 'range', min: '0', max: '0', value: '0', disabled: true, 'aria-label': 'Frame', oninput: () => { setPlaying(false); show(Number(scrub.value)); } });
  const speed = h('select', { 'aria-label': 'Playback speed' }, [0.1, 0.25, 0.5, 1, 2].map((s) => h('option', { value: String(s), selected: s === 1 }, `${s}×`)));
  const clock = h('output', {}, 'No recording');
  const editorEl = h('div', { class: 'editor' });
  const output = consolePanel('Press Run to simulate. Output appears here.');
  const runButton = h('button', { class: 'primary', onclick: () => run(), title: 'Ctrl+Enter' }, 'Run');

  el.append(h('div', { class: 'split mujoco-split' },
    h('div', { class: 'reading' },
      h('h1', {}, 'MuJoCo lab'),
      h('p', {}, 'Write a physics simulation in Python, run it on your machine and replay it here in 3D.'),
      env,
      h('div', { class: 'fields' },
        h('label', {}, 'Template', picker),
        h('label', {}, 'File name', name)),
      about,
      stageEl,
      h('div', { class: 'playback' }, playButton, scrub, clock, speed)),
    h('div', { class: 'bench' },
      h('div', { class: 'bar' }, path, runButton, h('button', { onclick: () => save(), title: 'Ctrl+S' }, 'Save'), h('button', { onclick: () => reset() }, 'Reset to template')),
      editorEl, output.el)));

  const viewer = createViewer(stageEl);
  const editor = createEditor(editorEl, { language: 'python', onSave: () => save(), onRun: () => run() });
  let alive = true, current = null, saved = null, loading = 0, running = false;
  let recording = null, frame = 0, time = 0, playing = false;

  const file = () => `mujoco/${current}.py`;
  const template = () => (TEMPLATES.find(([id]) => id === picker.value) ?? TEMPLATES[0])[3];
  const readDisk = (p) => api.read(p).then((r) => r.content, (e) => { if (e.status === 404) return null; throw e; });
  const dirty = () => {
    const text = editor.get();
    return current != null && text !== saved && !(saved == null && TEMPLATES.some((t) => t[3] === text));
  };
  // Unsaved edits are kept as a draft, so leaving the page or switching files never loses them.
  function keepDraft() {
    if (current == null) return;
    const text = editor.get();
    if (dirty()) localStorage.setItem(DRAFT + current, text);
    else localStorage.removeItem(DRAFT + current);
  }
  const draftTimer = setInterval(keepDraft, 500);

  async function load(next) {
    const mine = ++loading;
    keepDraft();
    let disk = null, problem = '';
    try { disk = await readDisk(`mujoco/${next}.py`); } catch (e) { problem = e.message; }
    if (!alive || mine !== loading) return;
    current = next;
    saved = disk;
    localStorage.setItem(LAST, next);
    name.value = next;
    path.textContent = `algopractice/${file()}`;
    const found = TEMPLATES.find(([id]) => id === next);
    if (found) picker.value = next;
    about.textContent = found?.[2] ?? 'Your own file.';
    const draft = localStorage.getItem(DRAFT + next);
    editor.set(draft ?? disk ?? template());
    if (problem) output.show(problem, 'bad');
    else if (draft != null && draft !== disk) output.show('Restored your unsaved edits. Press Save to keep them.');
    else output.show(disk != null ? `Loaded your saved ${file()}.` : 'Template loaded. It is not saved yet.');
  }

  function open(next) {
    if (dirty() && !confirm(`${file()} has unsaved changes. Switch anyway? They are kept as a draft.`)) {
      picker.value = TEMPLATES.some(([id]) => id === current) ? current : picker.value;
      return;
    }
    load(next);
  }

  // A new name keeps the code in the editor, unless that file already exists.
  async function rename() {
    const next = name.value.trim().replace(/\.py$/, '');
    if (next === current) { name.value = next; return; }
    if (!/^[A-Za-z0-9_-]+$/.test(next)) { output.show('File names use letters, numbers, - and _.', 'bad'); name.value = current; return; }
    try {
      if (await readDisk(`mujoco/${next}.py`) != null || localStorage.getItem(DRAFT + next) != null) {
        if (confirm(`mujoco/${next}.py already exists. Open it? The code now in the editor stays as a draft of ${current}.`)) await load(next);
        else name.value = current;
        return;
      }
    } catch (e) { output.show(e.message, 'bad'); return; }
    const text = editor.get();
    keepDraft();
    current = next;
    saved = null;
    editor.set(text);
    localStorage.setItem(LAST, next);
    name.value = next;
    path.textContent = `algopractice/${file()}`;
    about.textContent = 'Your own file. Save to create it.';
  }

  function reset() {
    if (editor.get() !== template() && !confirm(`Replace the code in the editor with the "${picker.selectedOptions[0].textContent}" template? The file on disk changes only when you save.`)) return;
    editor.set(template());
  }

  async function save() {
    if (current == null) return false;
    const target = file(), text = editor.get();
    try {
      const disk = await readDisk(target);
      if (disk != null && disk !== text && disk !== saved && !confirm(`${target} has changed on disk. Overwrite it?`)) return false;
      await api.write(target, text);
      if (target !== file()) return false;
      saved = text;
      keepDraft();
      output.show(`Saved algopractice/${target}`, 'ok');
      return true;
    } catch (e) {
      output.show(e.message, 'bad');
      return false;
    }
  }

  async function run() {
    if (running || !(await save())) return;
    running = true;
    runButton.disabled = true;
    output.show(`Running ${file()}…`);
    try {
      const result = await api.run(file());
      if (!alive) return;
      output.show(result.output || (result.ok ? 'Finished with no output.' : 'The program failed.'), result.ok ? 'ok' : 'bad');
      if (result.recording?.frames.length) {
        recording = result.recording;
        viewer.load(recording);
        scrub.max = recording.frames.length - 1;
        scrub.disabled = playButton.disabled = false;
        show(0);
        setPlaying(true);
      }
    } catch (e) {
      output.show(e.message, 'bad');
    } finally {
      running = false;
      runButton.disabled = false;
    }
  }

  function show(index) {
    frame = index;
    time = recording.frames[index].t;
    viewer.seek(index);
    scrub.value = index;
    clock.textContent = `${time.toFixed(2)} s`;
  }
  function setPlaying(on) {
    playing = on && !!recording;
    if (playing && frame >= recording.frames.length - 1) show(0);
    playButton.textContent = playing ? 'Pause' : 'Play';
  }
  viewer.onTick((dt) => {
    if (!playing) return;
    const { frames } = recording;
    const until = time + dt * Number(speed.value);
    let next = frame;
    while (next < frames.length - 1 && frames[next + 1].t <= until) next++;
    show(next);
    time = next === frames.length - 1 ? frames[next].t : until;
    if (next === frames.length - 1) setPlaying(false);
  });

  api.health().then((v) => {
    const missing = ['numpy', 'mujoco'].filter((k) => !v[k]);
    env.replaceChildren(
      h('dl', {}, ['python', 'numpy', 'mujoco'].map((k) => h('div', {}, h('dt', {}, k), h('dd', {}, v[k] ?? 'missing')))),
      ...(missing.length ? [h('p', {}, `${missing.join(' and ')} not installed. Stop the server and start it with `, h('code', {}, 'python3 run.py'), ' to set it up.')] : []));
    env.dataset.state = missing.length ? 'bad' : 'ok';
  }, (e) => { env.textContent = e.message; env.dataset.state = 'bad'; });

  const last = localStorage.getItem(LAST);
  load(last && /^[A-Za-z0-9_-]+$/.test(last) ? last : TEMPLATES[0][0]);

  return () => {
    alive = false;
    keepDraft();
    clearInterval(draftTimer);
    viewer.dispose();
    editor.destroy();
  };
}
