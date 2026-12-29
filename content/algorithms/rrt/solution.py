import math
import random


def _hits(a, b, obstacles):
    dx, dy = b[0] - a[0], b[1] - a[1]
    length2 = dx * dx + dy * dy
    for cx, cy, r in obstacles:
        t = ((cx - a[0]) * dx + (cy - a[1]) * dy) / length2 if length2 else 0.0
        t = max(0.0, min(1.0, t))
        if math.hypot(a[0] + t * dx - cx, a[1] + t * dy - cy) <= r:
            return True
    return False


def rrt(start, goal, obstacles, bounds, step=0.5, max_iters=5000, seed=0):
    """Collision-free path [(x, y), ...] from start to goal around circles (cx, cy, r), or None."""
    if _hits(start, start, obstacles) or _hits(goal, goal, obstacles):
        return None
    rng = random.Random(seed)
    nodes, parent = [tuple(start)], [None]
    xmin, xmax, ymin, ymax = bounds
    for _ in range(max_iters):
        sample = goal if rng.random() < 0.1 else (rng.uniform(xmin, xmax), rng.uniform(ymin, ymax))
        i = min(range(len(nodes)), key=lambda k: math.dist(nodes[k], sample))
        near, d = nodes[i], math.dist(nodes[i], sample)
        if d == 0:
            continue
        s = min(1.0, step / d)
        new = (near[0] + s * (sample[0] - near[0]), near[1] + s * (sample[1] - near[1]))
        if _hits(near, new, obstacles):
            continue
        nodes.append(new)
        parent.append(i)
        if math.dist(new, goal) <= step and not _hits(new, goal, obstacles):
            path, k = [tuple(goal)], len(nodes) - 1
            while k is not None:
                path.append(nodes[k])
                k = parent[k]
            return path[::-1]
    return None


if __name__ == "__main__":
    print(rrt((0, 0), (9, 9), [(5, 5, 2)], (0, 10, 0, 10)))
