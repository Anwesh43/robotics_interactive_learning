import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from rc_filter import cutoff_hz, low_pass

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


def noise():
    x = np.tile([1.0, -1.0], 100)
    y = np.asarray(low_pass(x, 0.001, 10e3, 1e-6))
    assert np.abs(y[-20:]).max() < 0.1, f"expected fast noise below 0.1, got {np.abs(y[-20:]).max():.3f}"

check("cutoff frequency", lambda: near(cutoff_hz(10e3, 1e-6), 15.9155, 1e-3))
check("step response", lambda: near(low_pass([1, 1, 1], 0.01, 10e3, 1e-6), [0.5, 0.75, 0.875]))
check("starts from y0", lambda: near(low_pass([0, 0], 0.01, 10e3, 1e-6, y0=4), [2, 1]))
check("settles at a constant input", lambda: near(low_pass([3.3]*500, 0.001, 1000, 1e-5)[-1], 3.3, 1e-6))
check("attenuates fast noise", noise)
check("empty input", lambda: near(len(low_pass([], 0.01, 1, 1)), 0))

sys.exit(1 if failed else 0)
