import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from voltage_divider import divider_out, bottom_resistor, adc_counts, battery_voltage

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


def counts():
    got = [adc_counts(3.15), adc_counts(0), adc_counts(3.3), adc_counts(2.5, vref=5, bits=10)]
    assert got[:3] == [3909, 0, 4095] and got[3] in (511, 512), f"expected [3909, 0, 4095, 512], got {got}"
    assert all(isinstance(g, (int, np.integer)) for g in got), "expected ints"

def bad():
    for args in ((5, 5, 1000), (5, 6, 1000), (5, 0, 1000)):
        try:
            got = bottom_resistor(*args)
        except ValueError:
            continue
        raise AssertionError(f"expected ValueError for {args}, got {got}")

check("divider output", lambda: near(divider_out(12.6, 30e3, 10e3), 3.15))
check("solve for the bottom resistor", lambda: near(bottom_resistor(12, 3, 30e3), 1e4))
check("impossible outputs raise", bad)
check("ADC codes", counts)
check("ADC clips out of range", lambda: near([adc_counts(4.0), adc_counts(-0.2)], [4095, 0]))
check("battery round trip", lambda: near(battery_voltage(adc_counts(11.1/4), 30e3, 10e3), 11.1, 0.005))

sys.exit(1 if failed else 0)
