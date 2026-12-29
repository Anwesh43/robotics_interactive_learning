"""Local server for Robotics Bench: serves the built site and saves, runs and commits practice code.

It runs whatever code you write, with your permissions. So it listens on 127.0.0.1 only and
refuses requests that come from other websites.
"""
import json
import mimetypes
import os
import re
import subprocess
import sys
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib import metadata
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

ROOT = Path(__file__).resolve().parent.parent
PRACTICE = ROOT / "algopractice"
CONTENT = ROOT / "content"
DIST = ROOT / "dist"
LIB = ROOT / "server" / "lib"
DEV_PORT = 5173
RUN_TIMEOUT = 60
MAX_OUTPUT = 100_000
MAX_BODY = 5_000_000
PATH_RE = re.compile(r"(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_-]+\.(?:py|xml|json|md|txt)")
NAME_RE = re.compile(r"[a-z0-9_]+")


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def practice_path(rel):
    if not isinstance(rel, str) or not PATH_RE.fullmatch(rel):
        raise ApiError(400, "Use a path like algorithms/my_file.py: letters, numbers, - and _, "
                            "ending in .py, .xml, .json, .md or .txt.")
    path = (PRACTICE / rel).resolve()
    if not path.is_relative_to(PRACTICE.resolve()):
        raise ApiError(400, "That path is outside algopractice/.")
    return path


def existing(path):
    if not path.is_file():
        raise ApiError(404, "File not found.")
    return path


def run_python(script, import_dirs):
    with tempfile.TemporaryDirectory() as tmp:
        recording = Path(tmp) / "recording.json"
        env = os.environ | {
            "PYTHONPATH": os.pathsep.join(map(str, [*import_dirs, LIB])),
            "PYTHONIOENCODING": "utf-8",
            "PYTHONDONTWRITEBYTECODE": "1",
            "LAB_RECORDING": str(recording),
        }
        try:
            p = subprocess.run([sys.executable, str(script)], cwd=script.parent, env=env, timeout=RUN_TIMEOUT,
                               stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
            ok, output = p.returncode == 0, p.stdout
        except subprocess.TimeoutExpired as e:
            ok, output = False, (e.stdout or b"") + f"\nStopped after {RUN_TIMEOUT} seconds.".encode()
        text = output.decode("utf-8", "replace")
        if len(text) > MAX_OUTPUT:
            text = text[:MAX_OUTPUT] + "\n… output truncated"
        rec = json.loads(recording.read_text("utf-8")) if recording.exists() else None
    return {"ok": ok, "output": text.rstrip(), "recording": rec}


def git(*args):
    p = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8",
                       stdin=subprocess.DEVNULL, timeout=120, env=os.environ | {"GIT_TERMINAL_PROMPT": "0"})
    output = (p.stdout + p.stderr).strip()
    if p.returncode:
        raise ApiError(409, output or "git failed.")
    return output


def health(_):
    versions = {}
    for name in ("numpy", "mujoco"):
        try:
            versions[name] = metadata.version(name)
        except metadata.PackageNotFoundError:
            versions[name] = None
    return {"python": sys.version.split()[0], **versions}


def list_files(_):
    files = (p.relative_to(PRACTICE).as_posix() for p in PRACTICE.rglob("*") if p.is_file())
    return {"files": sorted(f for f in files if PATH_RE.fullmatch(f))}


def read_file(q):
    return {"content": existing(practice_path(q.get("path"))).read_text("utf-8")}


def write_file(body):
    path = practice_path(body.get("path"))
    if not isinstance(body.get("content"), str):
        raise ApiError(400, "Missing file content.")
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(body["content"], "utf-8", newline="\n")
    return {"ok": True}


def run_file(body):
    path = existing(practice_path(body.get("path")))
    if path.suffix != ".py":
        raise ApiError(400, "Only .py files can be run.")
    return run_python(path, [path.parent, PRACTICE])


def check_lesson(body):
    track, lesson = str(body.get("track")), str(body.get("id"))
    if not (NAME_RE.fullmatch(track) and NAME_RE.fullmatch(lesson)):
        raise ApiError(400, "Unknown lesson.")
    check = existing(CONTENT / track / lesson / "check.py")
    existing(practice_path(f"{track}/{lesson}.py"))
    return run_python(check, [PRACTICE / track])


def commit(body):
    message = str(body.get("message") or "").strip()
    if not message:
        raise ApiError(400, "Write a commit message first.")
    git("add", "--", "algopractice")
    if not git("diff", "--cached", "--name-only", "--", "algopractice"):
        raise ApiError(409, "Nothing new to commit in algopractice/.")
    return {"output": git("commit", "-m", message, "--", "algopractice")}


def push(_):
    return {"output": git("push", "-u", "origin", "HEAD")}


ROUTES = {
    ("GET", "/api/health"): health,
    ("GET", "/api/files"): list_files,
    ("GET", "/api/file"): read_file,
    ("PUT", "/api/file"): write_file,
    ("POST", "/api/run"): run_file,
    ("POST", "/api/check"): check_lesson,
    ("POST", "/api/commit"): commit,
    ("POST", "/api/push"): push,
}


class Handler(BaseHTTPRequestHandler):
    def guard(self):
        """Block DNS rebinding (Host) and cross-site requests (Origin, JSON-only bodies)."""
        ports = (self.server.server_port, DEV_PORT)
        hosts = {f"{name}:{port}" for name in ("localhost", "127.0.0.1") for port in ports}
        origin = self.headers.get("Origin")
        if self.headers.get("Host") not in hosts or (origin and origin not in {f"http://{h}" for h in hosts}):
            raise ApiError(403, "Requests from other sites are not allowed.")

    def body(self):
        if self.headers.get_content_type() != "application/json":
            raise ApiError(415, "Send JSON.")
        try:
            size = int(self.headers.get("Content-Length", 0))
            if not 0 <= size <= MAX_BODY:
                raise ApiError(413, "That file is too large.")
            data = json.loads(self.rfile.read(size))
        except ValueError:
            raise ApiError(400, "Invalid JSON.") from None
        if not isinstance(data, dict):
            raise ApiError(400, "Invalid JSON.")
        return data

    def reply(self, status, data, content_type="application/json"):
        payload = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(payload)

    def handle_request(self):
        url = urlsplit(self.path)
        try:
            self.guard()
            if not url.path.startswith("/api/"):
                return self.static(url.path)
            route = ROUTES.get((self.command, url.path))
            if not route:
                raise ApiError(404, "Unknown endpoint.")
            args = {k: v[0] for k, v in parse_qs(url.query).items()} if self.command == "GET" else self.body()
            self.reply(200, route(args))
        except ApiError as e:
            self.reply(e.status, {"error": str(e)})
        except Exception as e:  # report it in the UI rather than dropping the connection
            self.log_error("%r", e)
            self.reply(500, {"error": f"{type(e).__name__}: {e}"})

    do_GET = do_PUT = do_POST = handle_request

    def static(self, url_path):
        path = (DIST / (unquote(url_path).lstrip("/") or "index.html")).resolve()
        if not path.is_relative_to(DIST) or not path.is_file():
            raise ApiError(404, "Not found. If this is the home page, build the site with: npm run build")
        kind = "text/javascript" if path.suffix == ".js" else mimetypes.guess_type(path.name)[0]
        self.reply(200, path.read_bytes(), kind or "application/octet-stream")

    def log_message(self, fmt, *args):
        if not str(args[0]).startswith("GET"):
            super().log_message(fmt, *args)


def main(port=8000):
    PRACTICE.mkdir(exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"Robotics Bench is running at http://localhost:{port}  (Ctrl+C to stop)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 8000)
