"""Every lesson's solution must pass its own check, and its starter must not."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def passes(lesson, name):
    with tempfile.TemporaryDirectory() as tmp:
        (Path(tmp) / f"{lesson.name}.py").write_text((lesson / name).read_text("utf-8"), "utf-8")
        p = subprocess.run([sys.executable, str(lesson / "check.py")], capture_output=True, text=True,
                           env=os.environ | {"PYTHONPATH": tmp, "PYTHONDONTWRITEBYTECODE": "1"}, timeout=60)
    return p.returncode == 0, p.stdout + p.stderr


failed = 0
lessons = sorted(p.parent for p in ROOT.glob("content/*/*/lesson.json"))
for lesson in lessons:
    solved, output = passes(lesson, "solution.py")
    started, _ = passes(lesson, "starter.py")
    ok = solved and not started
    failed += not ok
    print("ok  " if ok else "FAIL", lesson.relative_to(ROOT), "" if solved else output, "starter passes" if started else "")
print(f"{len(lessons)} lessons, {failed} failing")
sys.exit(bool(failed))
