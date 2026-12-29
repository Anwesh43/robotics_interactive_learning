/** h('button', {class: 'primary', onclick: fn}, 'Save', childNode) */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'innerHTML' || k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

/** Output panel: show(text, 'ok' | 'bad' | '') */
export function consolePanel(placeholder) {
  const el = h('pre', { class: 'console', role: 'status', tabindex: '0' }, placeholder);
  return { el, show(text, state = '') { el.textContent = text; el.dataset.state = state; } };
}
