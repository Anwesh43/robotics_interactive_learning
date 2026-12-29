import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from pwm_motor import average_voltage, motor_speed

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


def bad():
    for duty in (-0.1, 1.1, 50):
        try:
            got = average_voltage(duty, 12)
        except ValueError:
            continue
        raise AssertionError(f"expected ValueError for duty {duty}, got {got}")

check("average voltage", lambda: near([average_voltage(0.25, 12), average_voltage(0, 12), average_voltage(1, 7.4)], [3, 0, 7.4]))
check("invalid duty raises", bad)
check("no-load speed", lambda: near(motor_speed(6, 2, 0.01), 600))
check("loaded speed", lambda: near(motor_speed(6, 2, 0.01, 0.005), 500))
check("stall is 0, not negative", lambda: near(motor_speed(1, 2, 0.01, 0.01), 0))

sys.exit(1 if failed else 0)
