// The motion-script language: one command per line, `#` starts a comment. Parsed, never evaluated.

export class ScriptError extends Error {
  constructor(line, message) {
    super(`Line ${line}: ${message}`);
    this.line = line;
  }
}
/** Argument kinds: num(min, max, optional) and word(options). */
export const num = (name, min = -Infinity, max = Infinity, fallback) => ({ name, min, max, fallback });
export const word = (name, options) => ({ name, options });
export const secs = (fallback = 1) => num('seconds', 0, 60, fallback);

/** spec: {command: [argument, ...]} -> [{cmd, args, line}] */
export function parse(text, spec) {
  const steps = [];
  text.split('\n').forEach((raw, i) => {
    const tokens = raw.replace(/#.*/, '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!tokens.length) return;
    const [cmd, ...rest] = tokens;
    const fail = (m) => { throw new ScriptError(i + 1, m); };
    if (!Object.hasOwn(spec, cmd)) fail(`unknown command "${cmd}". Try: ${Object.keys(spec).join(', ')}.`);
    const params = spec[cmd];
    const usage = [cmd, ...params.map((p) => (p.fallback === undefined ? `<${p.name}>` : `[${p.name}]`))].join(' ');
    if (rest.length > params.length) fail(`too many values. Use: ${usage}`);
    const args = params.map((p, k) => {
      const t = rest[k];
      if (t === undefined) return p.fallback ?? fail(`missing ${p.name}. Use: ${usage}`);
      if (p.options) return p.options.includes(t) ? t : fail(`${p.name} must be one of ${p.options.join(', ')}; got "${t}".`);
      const v = Number(t);
      if (!Number.isFinite(v)) fail(`${p.name} must be a number; got "${t}".`);
      if (v < p.min || v > p.max) fail(`${p.name} must be between ${p.min} and ${p.max}.`);
      return v;
    });
    steps.push({ cmd, args, line: i + 1 });
  });
  return steps;
}

/** A task that reports progress 0..1 over `seconds`. */
export function tween(seconds, apply) {
  let t = 0;
  return { update(dt) { t += dt; const k = seconds ? Math.min(t / seconds, 1) : 1; apply(k * k * (3 - 2 * k)); return k >= 1; } };
}

/**
 * Run parsed steps one at a time. actions: {command: (...args) => task | undefined}, task.update(dt) -> done.
 * Call tick(dt) every frame; it returns false once finished.
 */
export function createRunner(steps, actions, { onStep, onDone, onError } = {}) {
  let i = 0, task = null, alive = true;
  return {
    get running() { return alive; },
    stop() { alive = false; },
    tick(dt) {
      if (!alive) return false;
      try {
        if (!task) {
          if (i >= steps.length) { alive = false; onDone?.(); return false; }
          onStep?.(steps[i]);
          task = actions[steps[i].cmd](...steps[i].args) ?? { update: () => true };
        }
        if (task.update(dt)) { task = null; i++; }
      } catch (e) {
        alive = false;
        onError?.(new ScriptError(steps[i].line, e.message));
      }
      return alive;
    },
  };
}
