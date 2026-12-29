import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from forward_kinematics import forward_kinematics as fk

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


def t(a, b, l1, l2, exp):
    near(fk(a, b, l1, l2), exp)

check("arm stretched along x", lambda: t(0, 0, 1, 0.5, (1.5, 0)))
check("elbow bent: worked example", lambda: t(pi/2, -pi/2, 1, 0.5, (0.5, 1)))
check("folded back on itself", lambda: t(0, pi, 1, 0.4, (0.6, 0)))
check("theta2 is relative to link 1", lambda: t(pi/2, pi/2, 1, 1, (-1, 1)))
check("negative angles and other lengths", lambda: t(-pi/6, -pi/3, 2, 3, (sqrt(3), -4)))

sys.exit(1 if failed else 0)
