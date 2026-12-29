import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from differential_drive import odometry_step, wheel_speeds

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


def pose(args, exp):
    x, y, th = odometry_step(*args)
    near((x, y), exp[:2], 1e-5)
    near(remainder(th - exp[2], 2*pi), 0, 1e-5)

check("straight line", lambda: pose((1, 2, pi/2, 0.5, 0.5, 0.3), (1, 2.5, pi/2)))
check("pivot about the left wheel (exact arc)", lambda: pose((0, 0, 0, 0, pi/4, 0.5), (0.25, 0.25, pi/2)))
check("spin in place", lambda: pose((1, 1, 0, -0.1, 0.1, 0.4), (1, 1, 0.5)))
check("right turn, rotated start", lambda: pose((0, 0, pi/2, 3*pi/4, pi/4, 0.5), (1, 0, -pi/2)))
check("driving backwards", lambda: pose((0, 0, 0, -1, -1, 0.5), (-1, 0, 0)))
check("wheel speeds", lambda: near(wheel_speeds(1, 2, 0.5), (0.5, 1.5)))

sys.exit(1 if failed else 0)
