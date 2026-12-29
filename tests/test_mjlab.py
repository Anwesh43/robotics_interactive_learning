"""Recorder output and behaviour of every MuJoCo lab template (headless)."""
import json
import math
import os
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIB = ROOT / "server" / "lib"
TEMPLATES = ROOT / "src" / "mujoco" / "templates"
sys.path.insert(0, str(LIB))

import mujoco  # noqa: E402

from mjlab import MAX_FRAMES, Recorder  # noqa: E402

XML = """<mujoco><asset><mesh name="m" vertex="0 0 0 1 0 0 0 1 0 0 0 1"/>
<material name="red" rgba="1 0 0 1"/></asset><worldbody>
<geom name="floor" type="plane" size="0 0 1" material="red"/>
<geom name="hidden" type="sphere" size="1" group="3"/>
<body pos="0 0 2"><freejoint/><geom name="m" type="mesh" mesh="m"/></body></worldbody></mujoco>"""


class RecorderTest(unittest.TestCase):
    def test_shape_fps_colour_groups_and_cap(self):
        model = mujoco.MjModel.from_xml_string(XML)
        data = mujoco.MjData(model)
        rec = Recorder(model, fps=30)
        rec.capture(data)
        while data.time < 1:
            mujoco.mj_step(model, data)
            rec.capture(data)
        self.assertIn(len(rec.frames), (30, 31))
        self.assertEqual([g["name"] for g in rec.geoms], ["floor", "m"])
        self.assertEqual(rec.geoms[0]["rgba"], [1, 0, 0, 1])
        self.assertTrue(rec.geoms[1]["vertices"] and rec.geoms[1]["faces"])
        self.assertEqual((len(rec.frames[0]["p"]), len(rec.frames[0]["q"])), (6, 8))
        self.assertAlmostEqual(rec.frames[0]["p"][2], 0)
        self.assertGreater(rec.frames[0]["p"][5], 1.9)
        for i in range(MAX_FRAMES + 5):
            data.time = 2 + i
            rec.capture(data)
        self.assertEqual(len(rec.frames), MAX_FRAMES)


def run(name):
    with tempfile.TemporaryDirectory() as tmp:
        out = Path(tmp) / "rec.json"
        env = os.environ | {"PYTHONPATH": str(LIB), "LAB_RECORDING": str(out), "PYTHONDONTWRITEBYTECODE": "1"}
        start = time.time()
        p = subprocess.run([sys.executable, str(TEMPLATES / f"{name}.py")], env=env, capture_output=True, text=True, timeout=50)
        assert p.returncode == 0, p.stdout + p.stderr
        assert time.time() - start < 30, f"{name} is slow"
        return p.stdout, json.loads(out.read_text("utf-8"))


def final(rec, name):
    i = [g["name"] for g in rec["geoms"]].index(name)
    frame = rec["frames"][-1]
    return frame["p"][3 * i:3 * i + 3], frame["q"][4 * i:4 * i + 4]


class TemplateTest(unittest.TestCase):
    def check(self, name):
        output, rec = run(name)
        self.assertGreater(len(rec["frames"]), 60)
        self.assertEqual(len(rec["frames"][-1]["p"]), 3 * len(rec["geoms"]))
        return output, rec

    def test_falling_box_comes_to_rest_on_the_floor(self):
        _, rec = self.check("falling_box")
        self.assertLess(final(rec, "box")[0][2], 0.3)
        self.assertGreater(final(rec, "box")[0][2], 0.05)

    def test_pendulum_reaches_target(self):
        _, rec = self.check("pendulum_pd")
        (x, _, z), _ = final(rec, "bob")
        self.assertAlmostEqual(abs(x), 0.5 * math.sin(math.radians(120)), delta=0.01)
        self.assertAlmostEqual(z, 1 - 0.5 * math.cos(math.radians(120)), delta=0.01)

    def test_cart_pole_stays_up(self):
        _, rec = self.check("cart_pole")
        _, (w, x, y, z) = final(rec, "pole")
        self.assertGreater(abs(1 - 2 * (x * x + y * y)), 0.99)  # capsule axis upright
        self.assertLess(abs(final(rec, "cart")[0][0]), 1)

    def test_arm_reaches_the_last_target(self):
        _, rec = self.check("arm_reach")
        self.assertLess(math.dist(final(rec, "tip")[0][:2], final(rec, "target")[0][:2]), 0.02)

    def test_hand_holds_the_ball(self):
        output, rec = self.check("hand_grasp")
        ball = final(rec, "ball")[0]
        self.assertGreater(ball[2], 0.2, output)
        self.assertIn("thumb", output)

    def test_humanoid_is_still_standing(self):
        output, rec = self.check("humanoid_stand")
        self.assertGreater(final(rec, "head")[0][2], 1.4, output)


if __name__ == "__main__":
    unittest.main()
