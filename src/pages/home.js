import { h } from '../dom.js';
import { TRACKS, itemsFor } from '../catalog.js';
import { parallax, pointerDepth, reveal } from '../motion.js';
import { cover } from './covers.js';
import { photo } from './photo.js';
import { countOf, meter, nextLesson } from './tracker.js';

// A row of idle robot arms, drawn as thick strokes, standing behind the real one.
const row = (n, flip) => `<svg viewBox="0 0 1600 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${[...Array(n).keys()].map((i) => {
  const lean = (i * 37) % 70;
  return `<g transform="translate(${(i + 0.5) * (1600 / n)} 420)${(i + flip) % 2 ? ' scale(-1 1)' : ''}"><path d="M0 0 V-130 L${40 + lean} ${-270 + lean / 2} L${150 + lean / 2} ${-225 + lean} l8 55"/><path d="M-38 0 H38" stroke-width="44"/></g>`;
}).join('')}</svg>`;

const LABS = [
  ['arm', '#/worlds/arm', '6-DOF arm', 'Inverse kinematics and a gripper'],
  ['hand', '#/worlds/hand', 'Five-finger hand', 'Curl, oppose and grasp'],
  ['humanoid', '#/worlds/humanoid', 'Humanoid', 'Walk, squat and balance'],
  ['rover', '#/worlds/rover', 'Rover', 'Lidar and obstacle avoidance'],
  ['circuits', '#/circuits', 'Circuit builder', 'Wire real parts on a 3D board and watch the current flow'],
  ['mujoco', '#/mujoco', 'MuJoCo lab', 'Write a physics simulation in Python and replay it in 3D'],
];

function courseCard(track) {
  const { lessons, challenges } = itemsFor(track);
  const { done, total } = countOf(track);
  const next = nextLesson(track);
  const status = done === 0 ? 'Start course' : next ? `Continue: ${next.title}` : done < total ? 'Try the challenges' : 'Course complete';
  return h('a', { class: 'course', 'data-track': track, href: `#/learn/${track}` },
    cover(track),
    h('div', { class: 'course-body' },
      h('h3', {}, TRACKS[track].title),
      h('p', {}, TRACKS[track].blurb),
      h('p', { class: 'hint' }, [`${lessons.length} lessons`, challenges.length && `${challenges.length} hands-on challenges`].filter(Boolean).join(', ')),
      meter(track, TRACKS[track].title).el,
      h('span', { class: 'go' }, status)));
}

export function mount(el) {
  const tracks = Object.keys(TRACKS);
  const next = tracks.map(nextLesson).find(Boolean);
  const started = tracks.some((t) => countOf(t).done);
  const armEl = h('div', { class: 'hero-arm' });
  const hero = h('section', { class: 'hero', 'data-rest': 'top' },
    h('div', { class: 'hero-row far', 'data-speed': '-0.55', innerHTML: row(7, 0) }),
    h('div', { class: 'hero-row near', 'data-speed': '-0.3', innerHTML: row(4, 1) }),
    armEl,
    h('div', { class: 'hero-copy', 'data-speed': '-0.15' },
      h('h1', {}, 'Learn robotics by building it'),
      h('p', {}, 'Write the algorithm, wire the circuit, move the robot. Every line you write is saved as a file you can commit.'),
      h('div', { class: 'actions' },
        next && h('a', { class: 'button primary', href: next.route }, started ? `Continue: ${next.title}` : 'Start the first lesson'),
        h('a', { class: 'button', href: '#/worlds' }, 'Move a robot'))));

  el.append(hero,
    h('section', { class: 'wrap' },
      h('h2', {}, 'Courses'),
      h('div', { class: 'courses' }, tracks.map(courseCard))),
    h('section', { class: 'labs' }, h('div', { class: 'wrap' },
      h('h2', {}, 'Labs'),
      h('p', { class: 'lead' }, 'Open one and start moving things. Most labs have a challenge that counts towards a course.'),
      h('div', { class: 'lab-grid' }, LABS.map(([img, href, title, text]) =>
        h('a', { class: `lab lab-${img}`, href }, photo(img), h('h3', {}, title), h('p', {}, text)))))),
    h('section', { class: 'wrap keep' },
      h('h2', {}, 'Keep what you write'),
      h('p', { class: 'lead' }, 'Lessons, motion scripts and simulations are saved to ', h('code', {}, 'algopractice/'), ' in your repository. Edit, commit and push them from one page.'),
      h('a', { class: 'button', href: '#/practice' }, 'Open my files')));

  let gone = false;
  const cleanups = [
    pointerDepth(hero), parallax(el),
    ...[...el.querySelectorAll('.course')].map(pointerDepth),
    reveal(el.querySelectorAll('.course, .lab')),
  ];
  // three.js is large, so the arm arrives after the page is readable. Without WebGL the hero stands on its own.
  import('./hero-arm.js').then(({ mountArm }) => {
    if (gone) return;
    cleanups.push(mountArm(armEl, hero));
    armEl.classList.add('ready');
  }).catch((e) => console.warn('Hero arm unavailable:', e.message));
  return () => { gone = true; cleanups.forEach((fn) => fn()); };
}
