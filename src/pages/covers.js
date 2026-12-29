import { h } from '../dom.js';

// Course artwork. Groups with a "depth" shift with the pointer (see .cover in ui.css).
const layer = (depth, body) => `<g class="depth" style="--d:${depth}">${body}</g>`;
const range = (n) => [...Array(n).keys()];
const dots = range(9).flatMap((x) => range(6).map((y) => `<circle cx="${x * 45 + 20}" cy="${y * 45 + 12}" r="2"/>`)).join('');
const BLOB = [[4, 1], [5, 1], [3, 2], [4, 2], [5, 2], [6, 2], [3, 3], [4, 3], [5, 3], [6, 3], [4, 4], [5, 4]];

const art = {
  // A planner finding its way around obstacles
  algorithms: layer(4, `<g fill="#fff" opacity=".35">${dots}</g>`)
    + layer(9, '<g fill="#17307f"><rect x="95" y="20" width="48" height="120" rx="8"/><rect x="210" y="85" width="48" height="140" rx="8"/><rect x="300" y="20" width="60" height="55" rx="8"/></g>')
    + layer(16, '<path class="draw" pathLength="1" d="M42 185 L80 185 Q118 185 135 165 L190 85 Q200 62 225 58 L262 58 Q285 60 290 85 L318 135" fill="none" stroke="#ffd166" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="42" cy="185" r="13" fill="#fff"/><circle cx="318" cy="140" r="17" fill="none" stroke="#fff" stroke-width="5"/><circle cx="318" cy="140" r="6" fill="#fff"/>'),
  // Pixels with a detection box around the object
  vision: layer(5, `<g>${range(10).flatMap((x) => range(6).map((y) => {
    const on = BLOB.some(([a, b]) => a === x && b === y);
    return `<rect x="${x * 36 + 2}" y="${y * 36 + 2}" width="33" height="33" rx="3" fill="${on ? '#ffe3c2' : '#fff'}" opacity="${on ? 0.95 : 0.06 + ((x * 7 + y * 5) % 6) * 0.03}"/>`;
  })).join('')}</g>`)
    + layer(16, '<path class="draw" pathLength="1" d="M98 28 H262 V192 H98 Z" fill="none" stroke="#24110c" stroke-width="5"/><g fill="#24110c"><rect x="95.5" y="8" width="86" height="21"/><circle cx="180" cy="104" r="6"/></g><text x="103" y="23" fill="#fff" font-size="13" font-weight="700">ball 0.97</text>'),
  // A signal running through a resistor to an LED
  electronics: layer(4, '<g fill="none" stroke="#fff" opacity=".22" stroke-width="4"><path d="M0 40 H90 L120 70 V220"/><path d="M360 40 H300 L270 70 V110"/><path d="M0 205 H60"/><path d="M360 190 H220 L200 210 V220"/></g>')
    + layer(10, '<path class="draw" pathLength="1" d="M20 125 H85 l9 -22 l18 44 l18 -44 l18 44 l18 -44 l9 22 H232" fill="none" stroke="#fff" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/><path d="M296 125 H345" stroke="#fff" stroke-width="6" stroke-linecap="round"/>')
    + layer(18, '<circle class="glow" cx="264" cy="125" r="56" fill="#ffe08a" opacity=".35"/><circle cx="264" cy="125" r="31" fill="#ffd166"/><path d="M253 109 v32 l25 -16 z M278 109 v32" fill="#5b3a00" stroke="#5b3a00" stroke-width="5" stroke-linejoin="round"/>'),
};

export const cover = (track) => h('div', { class: 'cover', 'data-track': track, innerHTML: `<svg viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${art[track]}</svg>` });
