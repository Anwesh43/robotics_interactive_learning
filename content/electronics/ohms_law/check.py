import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from ohms_law import current, resistor_power, led_resistor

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


def bad(*args):
    try:
        got = led_resistor(*args)
    except ValueError:
        return
    raise AssertionError(f"expected ValueError, got {got}")

check("current", lambda: near([current(5, 100), current(12, 4700)], [0.05, 12/4700]))
check("power", lambda: near(resistor_power(0.05, 100), 0.25))
check("red LED on 5 V", lambda: near(led_resistor(5, 2.0, 0.01), 300))
check("white LED on 3.3 V", lambda: near(led_resistor(3.3, 3.0, 0.005), 60))
check("supply too low raises", lambda: bad(1.8, 2.0, 0.01))
check("supply equal to forward voltage raises", lambda: bad(2.0, 2.0, 0.01))
check("zero current raises", lambda: bad(5, 2, 0))

sys.exit(1 if failed else 0)
