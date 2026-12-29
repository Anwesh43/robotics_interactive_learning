import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from pid_controller import PID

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


def p_only():
    near(PID(2, 0, 0).update(3, 0.1), 6)

def i_only():
    c = PID(0, 2, 0)
    near([c.update(1, 0.5) for _ in range(3)], [1, 2, 3])

def d_only():
    c = PID(0, 0, 1)
    near([c.update(1, 0.1), c.update(0.5, 0.1)], [0, -5])

def worked():
    c = PID(2, 1, 0.1)
    near([c.update(1, 0.1), c.update(0.5, 0.1)], [2.1, 0.65])

def limits():
    c = PID(10, 0, 0, output_limit=1)
    near([c.update(5, 0.1), c.update(-5, 0.1)], [1, -1])

def windup():
    c = PID(1, 1, 0, output_limit=1)
    for _ in range(1000):
        c.update(10, 0.1)
    out = [c.update(-0.5, 0.1) for _ in range(30)][-1]
    assert out <= 1e-9, f"expected output <= 0 soon after the error reversed, got {out:.3f} (integral windup)"

check("proportional term", p_only)
check("integral accumulates error*dt", i_only)
check("derivative is 0 on the first call", d_only)
check("worked example", worked)
check("output is clamped", limits)
check("no integral windup", windup)

sys.exit(1 if failed else 0)
