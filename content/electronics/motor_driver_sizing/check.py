import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from motor_driver_sizing import stall_current, runtime_hours, gear_ratio, output_rpm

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


check("stall current", lambda: near(stall_current(12, 2.4), 5))
check("runtime with two loads", lambda: near(runtime_hours(2000, [600, 200]), 2))
check("runtime using full capacity", lambda: near(runtime_hours(1000, [250, 100, 150], usable=1.0), 2))
check("gear ratio with losses", lambda: near(gear_ratio(0.6, 0.02), 40))
check("ideal gearbox", lambda: near(gear_ratio(1.0, 0.1, efficiency=1.0), 10))
check("output speed", lambda: near(output_rpm(6000, 40), 150))

sys.exit(1 if failed else 0)
