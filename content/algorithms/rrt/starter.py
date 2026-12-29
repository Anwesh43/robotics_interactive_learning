import math
import random


def rrt(start, goal, obstacles, bounds, step=0.5, max_iters=5000, seed=0):
    """Collision-free path [(x, y), ...] from start to goal around circles (cx, cy, r), or None."""
    # TODO: write this
    raise NotImplementedError


if __name__ == "__main__":
    print(rrt((0, 0), (9, 9), [(5, 5, 2)], (0, 10, 0, 10)))
