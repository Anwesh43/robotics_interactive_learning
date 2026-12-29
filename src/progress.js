// Completed items, keyed "track/id". Saved to algopractice/progress.json (so it is
// committed with your code) and mirrored in localStorage for when the server is off.
import { api } from './api.js';

const KEY = 'robotics-bench-progress';
let done = {};
try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* start fresh */ }

const listeners = new Set();
export const onProgress = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
export const isDone = (key) => key in done;

function persist() {
  localStorage.setItem(KEY, JSON.stringify(done));
  listeners.forEach((fn) => fn());
  return api.write('progress.json', JSON.stringify(done, null, 2) + '\n').catch(() => {});
}

export async function loadProgress() {
  let saved = {};
  try { saved = JSON.parse((await api.read('progress.json')).content); } catch (e) {
    if (e.status !== 404) return; // offline or unreadable: never overwrite the saved file
  }
  const merged = { ...done, ...saved };
  const changed = Object.keys(merged).length !== Object.keys(saved).length;
  done = merged;
  if (changed) await persist();
  else { localStorage.setItem(KEY, JSON.stringify(done)); listeners.forEach((fn) => fn()); }
}

export function setDone(key, value = true) {
  if (value === isDone(key)) return;
  if (value) done[key] = new Date().toISOString().slice(0, 10);
  else delete done[key];
  persist();
}
