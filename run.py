"""Set up (first time) and start Robotics Bench:  python3 run.py [port]

Creates .venv with NumPy and MuJoCo, installs npm packages, builds the site and starts the server.
"""
import os
import shutil
import subprocess
import sys
import venv
from pathlib import Path

ROOT = Path(__file__).resolve().parent
VENV = ROOT / ".venv"
PYTHON = VENV / ("Scripts/python.exe" if os.name == "nt" else "bin/python")


def main():
    if sys.version_info < (3, 11):
        sys.exit("Python 3.11 or newer is needed.")
    npm = shutil.which("npm")
    if not npm:
        sys.exit("Node.js 22 or newer is needed: https://nodejs.org")

    def step(label, *cmd):
        print(f"> {label}", flush=True)
        subprocess.run(list(map(str, cmd)), cwd=ROOT, check=True)

    if not PYTHON.exists():
        print("> Creating .venv", flush=True)
        venv.create(VENV, with_pip=True)
    step("Installing Python packages", PYTHON, "-m", "pip", "install", "-q", "-r", "requirements.txt")
    step("Installing web packages", npm, "install", "--no-fund", "--no-audit", "--loglevel=error")
    step("Building the site", npm, "run", "build", "--", "--logLevel", "warn")
    try:
        subprocess.run([str(PYTHON), str(ROOT / "server" / "app.py"), *sys.argv[1:2]], cwd=ROOT)
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as e:
        sys.exit(f"That step failed (exit code {e.returncode}). See the output above.")
