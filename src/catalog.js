// Lessons live in content/<track>/<module_name>/{lesson.json,lesson.md,starter.py,check.py,solution.py}
// Hands-on challenges come from any src/<feature>/challenges.js: [{id, track, title, route}]
const metas = import.meta.glob('../content/*/*/lesson.json', { eager: true, import: 'default' });
const texts = import.meta.glob('../content/*/*/{lesson.md,starter.py,solution.py}', { query: '?raw', import: 'default' });
const challengeFiles = import.meta.glob('./*/challenges.js', { eager: true, import: 'default' });

export const TRACKS = {
  algorithms: { title: 'Robotics algorithms', blurb: 'Kinematics, control, planning and estimation, written from scratch in Python.' },
  vision: { title: 'Computer vision for robotics', blurb: 'From pixels to poses: filtering, detection and camera geometry with NumPy.' },
  electronics: { title: 'Electronics for robotics', blurb: 'Circuits, sensors and motor drive, with the maths you use to size parts.' },
};

export const lessons = Object.entries(metas).map(([path, meta]) => {
  const [track, id] = path.split('/').slice(2, 4);
  return { ...meta, track, id, key: `${track}/${id}`, route: `#/learn/${track}/${id}`, file: `${track}/${id}.py` };
}).sort((a, b) => a.order - b.order);

export const challenges = Object.values(challengeFiles).flat().map((c) => ({ ...c, key: `${c.track}/challenge:${c.id}` }));

export const itemsFor = (track) => ({
  lessons: lessons.filter((l) => l.track === track),
  challenges: challenges.filter((c) => c.track === track),
});

export const loadText = (lesson, name) => texts[`../content/${lesson.track}/${lesson.id}/${name}`]();
