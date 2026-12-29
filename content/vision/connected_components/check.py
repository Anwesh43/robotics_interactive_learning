import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from connected_components import label, blob_centroids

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


img = np.array([[1,1,0,0],[0,1,0,1],[0,0,0,1]], np.uint8) * 255

def two():
    lab, n = label(img.copy())
    assert n == 2, f"expected 2 blobs, got {n}"
    a, b = lab[0, 0], lab[1, 3]
    assert {a, b} == {1, 2}, f"expected labels 1 and 2, got {a} and {b}"
    near(lab, np.where(img == 0, 0, np.where(np.arange(4) < 2, a, b)))

def diagonal():
    n = label(np.eye(3))[1]
    assert n == 3, f"expected 3 blobs with 4-connectivity, got {n}"

def ushape():
    u = np.array([[1,0,1],[1,0,1],[1,1,1]])
    n = label(u)[1]
    assert n == 1, f"expected a U shape to be 1 blob, got {n}"

check("two blobs", two)
check("corners do not connect", diagonal)
check("arms joined at the bottom", ushape)
check("centroids, largest first", lambda: near(blob_centroids(img), [(1/3, 2/3, 3), (1.5, 3, 2)]))
check("min_area removes specks", lambda: near(blob_centroids(img, min_area=3), [(1/3, 2/3, 3)]))
check("empty image", lambda: near([label(np.zeros((3, 3)))[1], len(blob_centroids(np.zeros((3, 3))))], [0, 0]))
check("large blob", lambda: near(blob_centroids(np.ones((80, 80))), [(39.5, 39.5, 6400)]))

sys.exit(1 if failed else 0)
