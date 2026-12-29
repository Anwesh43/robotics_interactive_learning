import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from camera_projection import intrinsic_matrix, project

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


def K():
    return np.array([[500, 0, 320], [0, 400, 240], [0, 0, 1]], float)

Rz = np.array([[0, -1, 0], [1, 0, 0], [0, 0, 1]], float)

def behind():
    out = project([[0, 0, -1], [0, 0, 0], [0, 0, 1]], K(), np.eye(3), np.zeros(3))
    assert np.isnan(out[:2]).all(), f"expected nan for points with Z <= 0, got {out[:2].tolist()}"
    near(out[2], [320, 240])

check("intrinsic matrix", lambda: near(intrinsic_matrix(500, 400, 320, 240), K()))
check("worked example", lambda: near(project([[0.2, -0.1, 2]], K(), np.eye(3), [0, 0, 0]), [[370, 220]]))
check("translation", lambda: near(project([[0, 0, 0]], K(), np.eye(3), [1, 0, 5]), [[420, 240]]))
check("rotation then translation", lambda: near(project([[1, 0, 0]], K(), Rz, [1, 0, 2]), [[570, 440]]))
check("several points, output (N, 2)", lambda: near(project(np.array([[0,0,1],[1,1,2],[-1,0,4]]), K(), np.eye(3), np.zeros(3)), [[320,240],[570,440],[195,240]]))
check("behind the camera is nan", behind)

sys.exit(1 if failed else 0)
