import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from rrt import rrt

failed = 0


def near(got, expected, tol=1e-6):
    try:
        ok = np.shape(got) == np.shape(expected) and np.allclose(np.asarray(got, float), expected, rtol=0, atol=tol)
    except (TypeError, ValueError):
        ok = False
    assert ok, f"expected {np.round(np.asarray(expected, float), 4).tolist()}, got {np.round(got, 4).tolist() if got is not None else None}"


def check(name, fn):
    global failed
    try:
        fn()
        print("pass ", name)
        return
    except NotImplementedError:
        msg = "expected a result, got NotImplementedError (fill in the TODO first)"
    except AssertionError as e:
        msg = str(e)
    except Exception as e:
        msg = f"expected a result, got {type(e).__name__}: {e}"
    failed += 1
    print(f"FAIL  {name}: {msg}")


def seg_dist(a, b, c):
    a, b, c = np.array(a, float), np.array(b, float), np.array(c, float)
    d = b - a
    t = 0 if not d @ d else np.clip((c - a) @ d / (d @ d), 0, 1)
    return float(np.linalg.norm(a + t*d - c))

def valid(start, goal, obstacles, bounds, step=0.5):
    for seed in range(4):
        path = rrt(start, goal, obstacles, bounds, step=step, max_iters=5000, seed=seed)
        assert path is not None, f"expected a path (seed {seed}), got None"
        near(path[0], start); near(path[-1], goal)
        for a, b in zip(path, path[1:]):
            n = np.hypot(b[0]-a[0], b[1]-a[1])
            assert n <= step + 1e-6, f"expected segments <= {step}, got {n:.3f}"
            for cx, cy, r in obstacles:
                d = seg_dist(a, b, (cx, cy))
                assert d >= r - 0.02, f"expected clearance >= {r} from ({cx}, {cy}), got {d:.3f}"
        for x, y in path:
            assert bounds[0]-1e-9 <= x <= bounds[1]+1e-9 and bounds[2]-1e-9 <= y <= bounds[3]+1e-9, f"expected points inside bounds, got ({x:.2f}, {y:.2f})"

def none(*args):
    got = rrt(*args, max_iters=800)
    assert got is None, "expected None, got a path"

box = (0, 10, 0, 10)
check("open space", lambda: valid((1, 1), (9, 9), [], box))
check("around one obstacle", lambda: valid((1, 1), (9, 9), [(5, 5, 2)], box))
check("several obstacles", lambda: valid((1, 5), (9, 5), [(4, 5, 1.5), (6, 8, 1.5), (6, 2, 1.5)], box))
check("enclosed goal gives None", lambda: none((1, 1), (8, 8), [(8+1.5*cos(k*pi/8), 8+1.5*sin(k*pi/8), 0.45) for k in range(16)], box))
check("goal inside an obstacle gives None", lambda: none((1, 1), (5, 5), [(5, 5, 1)], box))

sys.exit(1 if failed else 0)
