# Robotics Interactive Learning

Learn robotics algorithms, computer vision and electronics by writing Python, wiring circuits and moving simulated robots in the browser.

## Start

You need Python 3.11+ and Node.js 22+.

```bash
python3 run.py
```

The first run creates `.venv` with NumPy and MuJoCo and builds the site. Then open http://localhost:8000.

## What's here

| Page | What you do |
| --- | --- |
| Algorithms, Vision, Electronics | Read a lesson, write the Python, press **Check**. Passing marks it done in the tracker. |
| Circuit builder | Place and wire parts on a 3D board and simulate them. |
| Worlds | Drive an arm, a hand, a humanoid and a mobile robot in 3D. |
| MuJoCo | Write a MuJoCo script, run it locally and replay it in 3D. |
| My files | Edit anything in `algopractice/`, commit it and push it. |

Code is saved to `algopractice/`. **Commit** only ever includes that folder, on the branch you have checked out.

The server runs the code you write with your own permissions. It only accepts connections from your computer.

## Develop

```bash
.venv/bin/python server/app.py
```

```bash
npm run dev
```

Tests:

```bash
.venv/bin/python -m unittest discover tests && .venv/bin/python tests/check_lessons.py && npm test
```

Home page images are screenshots in `src/img/`. Parallax and reveal effects live in `src/motion.js` and switch off when the visitor prefers reduced motion.

A lesson is a folder, `content/<track>/<module_name>/`, holding `lesson.json` (`title`, `order`, optional `demo`), `lesson.md`, `starter.py`, `solution.py` and `check.py`. The folder name is the module name that `check.py` imports.
