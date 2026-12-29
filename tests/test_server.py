import json
import subprocess
import sys
import tempfile
import threading
import unittest
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import app  # noqa: E402


class ServerTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        saved = app.ROOT, app.PRACTICE, app.CONTENT
        self.addCleanup(lambda: (setattr(app, "ROOT", saved[0]), setattr(app, "PRACTICE", saved[1]),
                                 setattr(app, "CONTENT", saved[2])))
        app.ROOT, app.PRACTICE, app.CONTENT = self.root, self.root / "algopractice", self.root / "content"
        app.PRACTICE.mkdir()
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), app.Handler)
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def call(self, method, path, body=None, **headers):
        conn = HTTPConnection("127.0.0.1", self.server.server_port)
        headers = {"Content-Type": "application/json"} | {k.replace("_", "-"): v for k, v in headers.items()}
        conn.request(method, "/api" + path, json.dumps(body) if body is not None else None, headers)
        res = conn.getresponse()
        data = json.loads(res.read())
        conn.close()
        return res.status, data

    def test_write_read_list_run(self):
        self.assertEqual(self.call("PUT", "/file", {"path": "algorithms/a.py", "content": "print('hé')\n"})[0], 200)
        self.assertEqual(self.call("GET", "/files")[1]["files"], ["algorithms/a.py"])
        self.assertEqual(self.call("GET", "/file?path=algorithms/a.py")[1]["content"], "print('hé')\n")
        self.assertEqual(self.call("POST", "/run", {"path": "algorithms/a.py"})[1],
                         {"ok": True, "output": "hé", "recording": None})

    def test_paths_cannot_escape(self):
        for path in ("../x.py", "/etc/x.py", "a/../../x.py", "a\\..\\x.py", ".git/x.py", "x.sh", "", None):
            self.assertEqual(self.call("PUT", "/file", {"path": path, "content": ""})[0], 400, path)

    def test_other_sites_are_refused(self):
        body = {"path": "a.py", "content": ""}
        self.assertEqual(self.call("PUT", "/file", body, Origin="https://evil.example")[0], 403)
        self.assertEqual(self.call("GET", "/files", Host="evil.example")[0], 403)
        self.assertEqual(self.call("PUT", "/file", body, Content_Type="text/plain")[0], 415)

    def test_check_uses_saved_file(self):
        lesson = app.CONTENT / "algorithms" / "adder"
        lesson.mkdir(parents=True)
        (lesson / "check.py").write_text("from adder import add\nassert add(1, 2) == 3, 'wrong sum'\n")
        for code, ok in (("def add(a, b): return 0\n", False), ("def add(a, b): return a + b\n", True)):
            self.call("PUT", "/file", {"path": "algorithms/adder.py", "content": code})
            self.assertIs(self.call("POST", "/check", {"track": "algorithms", "id": "adder"})[1]["ok"], ok)

    def test_commit_takes_only_algopractice(self):
        def git(*a):
            return subprocess.run(["git", *a], cwd=self.root, check=True, capture_output=True, text=True).stdout
        git("init", "-q")
        git("config", "user.name", "t")
        git("config", "user.email", "t@example.com")
        git("config", "commit.gpgsign", "false")
        (self.root / "other.txt").write_text("staged elsewhere")
        git("add", "other.txt")
        self.call("PUT", "/file", {"path": "a.py", "content": "x = 1\n"})
        self.assertEqual(self.call("POST", "/commit", {"message": "practice"})[0], 200)
        self.assertEqual(git("show", "--name-only", "--format=").split(), ["algopractice/a.py"])
        self.assertEqual(self.call("POST", "/commit", {"message": "again"})[0], 409)


if __name__ == "__main__":
    unittest.main()
