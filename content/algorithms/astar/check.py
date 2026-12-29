import sys
from math import pi, sin, cos, sqrt, remainder

import numpy as np

from astar import astar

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


def valid(grid, start, goal, steps):
    path = astar([row[:] for row in grid], start, goal)
    assert path is not None, "expected a path, got None"
    path = [tuple(p) for p in path]
    assert path[0] == start and path[-1] == goal, f"expected path from {start} to {goal}, got {path[0]} to {path[-1]}"
    for (a, b), (c, d) in zip(path, path[1:]):
        assert abs(a-c) + abs(b-d) == 1, f"expected single 4-way steps, got {(a, b)} -> {(c, d)}"
    assert all(0 <= r < len(grid) and 0 <= c < len(grid[0]) and not grid[r][c] for r, c in path), "expected free cells only, got a wall or off-grid cell"
    assert len(path) - 1 == steps, f"expected {steps} steps (shortest), got {len(path)-1}"

def none(grid, start, goal):
    got = astar(grid, start, goal)
    assert got is None, f"expected None, got {got}"

maze = [[int(c) for c in row] for row in ("00000000", "01111110", "00000010", "11111010", "00001010", "01100010", "00001110", "00000000")]
check("goes around a wall", lambda: valid([[0,1,0],[0,0,0]], (0,0), (0,2), 4))
check("open grid is shortest", lambda: valid([[0]*6 for _ in range(5)], (0,0), (4,5), 9))
check("maze with a detour", lambda: valid(maze, (2,0), (4,7), 13))
check("start equals goal", lambda: valid([[0,0]], (0,1), (0,1), 0))
check("no path gives None", lambda: none([[0,1,0],[0,1,0]], (0,0), (0,2)))
check("goal inside a wall gives None", lambda: none([[0,0,1]], (0,0), (0,2)))

sys.exit(1 if failed else 0)
