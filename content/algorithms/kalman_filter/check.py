import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from kalman_filter import kalman_filter as kf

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


def shape():
    out = np.asarray(kf([1, 2, 3], 0.1, 1, 1))
    assert out.shape == (3, 2), f"expected shape (3, 2), got {out.shape}"

def first():
    # P00 after one predict with dt=1, accel_var=0 is 2000
    near(np.asarray(kf([4.0], 1.0, 0.0, 1.0))[0], [4*2000/2001, 4*1000/2001], 1e-6)

def noiseless():
    z = [2 + 0.5*0.1*k for k in range(100)]
    near(np.asarray(kf(z, 0.1, 0.01, 0.01))[-1], [z[-1], 0.5], 0.02)

def noisy():
    rng = np.random.default_rng(1)
    truth = 0.8 * 0.1 * np.arange(400)
    z = truth + rng.normal(0, 0.5, 400)
    out = np.asarray(kf(z, 0.1, 0.01, 0.25))[100:]
    err, raw = np.sqrt(np.mean((out[:, 0]-truth[100:])**2)), np.sqrt(np.mean((z-truth)[100:]**2))
    assert err < raw/2, f"expected error under {raw/2:.3f} m, got {err:.3f} m"
    near(out[-100:, 1].mean(), 0.8, 0.1)

def trust():
    z = [0.0]*20 + [10.0]
    a, b = np.asarray(kf(z, 0.1, 1, 0.01))[-1, 0], np.asarray(kf(z, 0.1, 1, 100))[-1, 0]
    assert a > b, f"expected a precise sensor to follow a jump more ({a:.2f} > {b:.2f})"

check("output shape", shape)
check("first update", first)
check("recovers constant velocity", noiseless)
check("reduces noise", noisy)
check("meas_var sets the trust", trust)

sys.exit(1 if failed else 0)
