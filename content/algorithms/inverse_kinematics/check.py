import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from inverse_kinematics import inverse_kinematics as ik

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


def reaches(x, y, l1, l2, elbow):
    s = ik(x, y, l1, l2, elbow)
    assert s is not None, f"expected angles for ({x}, {y}), got None"
    a, b = s
    near((l1*cos(a) + l2*cos(a+b), l1*sin(a) + l2*sin(a+b)), (x, y), 1e-4)
    assert sin(b)*elbow >= -1e-6, f"expected theta2 with sign {elbow:+d}, got {b:.3f}"

def none(x, y, l1, l2):
    got = ik(x, y, l1, l2)
    assert got is None, f"expected None, got {got}"

check("reaches a target, elbow +1", lambda: reaches(1, 1, 1, 1, 1))
check("reaches a target, elbow -1", lambda: reaches(1, 1, 1, 1, -1))
check("all four quadrants", lambda: [reaches(x, y, 1.0, 0.7, e) for x in (-1.1, 1.1) for y in (-0.6, 0.6) for e in (1, -1)])
check("target straight above (x = 0)", lambda: reaches(0, 1.2, 1, 0.5, 1))
check("full reach boundary", lambda: reaches(0.3*3, 0, 0.6, 0.3, 1))
check("too far gives None", lambda: none(3, 0, 1, 1))
check("too close gives None", lambda: none(0.1, 0, 1, 0.5))

sys.exit(1 if failed else 0)
