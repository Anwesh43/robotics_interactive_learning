import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from grayscale_and_threshold import to_gray, threshold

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


img = np.array([[[255,0,0],[0,255,0]], [[0,0,255],[255,255,255]]], np.uint8)

def gray():
    g = to_gray(img.copy())
    assert g.shape == (2, 2), f"expected shape (2, 2), got {g.shape}"
    near(g, [[76.245, 149.685], [29.07, 255]], 1e-2)

def binary():
    b = threshold(np.array([[20, 130, 128, 250]], float), 128)
    assert b.dtype == np.uint8, f"expected dtype uint8, got {b.dtype}"
    near(b, [[0, 255, 0, 255]])

check("weighted grayscale", gray)
check("threshold is strictly greater", binary)
check("does not modify the input", lambda: (to_gray(img), near(img[1, 1], [255, 255, 255])))
check("pipeline", lambda: near(threshold(to_gray(img), 100), [[0, 255], [0, 255]]))

sys.exit(1 if failed else 0)
