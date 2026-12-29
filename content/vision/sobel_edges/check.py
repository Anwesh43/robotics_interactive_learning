import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from sobel_edges import sobel, edges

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


step = np.zeros((5, 6), np.uint8); step[:, 3:] = 10

def vertical():
    gx, gy, m = sobel(step)
    near(gx, np.tile([0, 0, 40, 40, 0, 0], (5, 1))); near(gy, np.zeros((5, 6))); near(m, np.abs(gx))

def horizontal():
    gx, gy, _ = sobel(step.T)
    near(gy[:, 0], [0, 0, 40, 40, 0, 0]); near(gx, np.zeros((6, 5)))

def falling():
    near(sobel(step[:, ::-1])[0][2], [0, 0, -40, -40, 0, 0])

def diagonal():
    y, x = np.mgrid[:5, :5]
    gx, gy, m = sobel(3.0*x + 4.0*y)
    near([gx[2, 2], gy[2, 2], m[2, 2]], [24, 32, 40])

check("vertical edge", vertical)
check("horizontal edge", horizontal)
check("sign follows brightness direction", falling)
check("ramp gradient and magnitude", diagonal)
check("flat image has no edges", lambda: near(edges(np.full((4, 4), 7.0), 1).sum(), 0))
check("thresholded edges", lambda: near(edges(step, 20).sum(axis=0), [0, 0, 5, 5, 0, 0]))

sys.exit(1 if failed else 0)
