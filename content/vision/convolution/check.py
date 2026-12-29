import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from convolution import convolve2d, box_kernel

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


asym = np.arange(1.0, 10).reshape(3, 3)

def impulse():
    img = np.zeros((5, 5)); img[2, 2] = 1
    near(convolve2d(img, asym)[1:4, 1:4], asym)

def border():
    near(convolve2d(np.ones((3, 3)), np.ones((3, 3))), [[4,6,4],[6,9,6],[4,6,4]])

def rect():
    out = convolve2d(np.arange(20.0).reshape(4, 5), np.array([[1.0, 0, 0]]))
    near(out[0], [1, 2, 3, 4, 0])

def uint():
    near(convolve2d(np.full((3, 3), 200, np.uint8), np.ones((3, 3)))[1, 1], 1800)

check("box kernel sums to 1", lambda: near(box_kernel(5), np.full((5, 5), 0.04)))
check("kernel is flipped (impulse response)", impulse)
check("zero padding at the border", border)
check("non-square image and kernel", rect)
check("uint8 input does not overflow", uint)

sys.exit(1 if failed else 0)
