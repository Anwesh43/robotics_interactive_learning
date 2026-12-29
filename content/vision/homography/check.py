import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from homography import compute_homography, apply_homography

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


sq = np.array([[0, 0], [1, 0], [1, 1], [0, 1]], float)
H = np.array([[1.2, 0.1, 30], [-0.05, 0.9, 20], [0.001, 0.0005, 1]])

def warp(p):
    q = np.column_stack([p, np.ones(len(p))]) @ H.T
    return q[:, :2] / q[:, 2:]

def shift():
    near(compute_homography(sq, sq + [10, 5]), [[1,0,10],[0,1,5],[0,0,1]], 1e-6)

def perspective():
    p = sq * 200
    near(compute_homography(p, warp(p)), H, 1e-5)

def many():
    p = np.random.default_rng(0).uniform(0, 300, (12, 2))
    got = compute_homography(p, warp(p))
    near(apply_homography(got, p), warp(p), 1e-4)

def few():
    try:
        compute_homography(sq[:3], sq[:3])
    except ValueError:
        return
    raise AssertionError("expected ValueError for 3 pairs, got a result")

check("apply divides by w", lambda: near(apply_homography(H, sq*100), warp(sq*100)))
check("pure translation", shift)
check("perspective from 4 pairs", perspective)
check("fit with 12 pairs", many)
check("fewer than 4 pairs raises ValueError", few)

sys.exit(1 if failed else 0)
