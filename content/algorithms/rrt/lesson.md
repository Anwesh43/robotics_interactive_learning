Grids work for a robot on a floor map, but a six-joint arm has six dimensions, and a grid over them is far too big. Sampling-based planners avoid the grid. The rapidly-exploring random tree (RRT) grows a tree of collision-free motions until it reaches the goal.

Start the tree with one node at the start. Then repeat:

1. Sample a random point inside the bounds. Every so often (say 10% of the time) use the goal itself instead, to pull the tree towards it.
2. Find the tree node nearest to the sample.
3. Step from that node towards the sample by at most `step`.
4. If the straight segment to the new point misses every obstacle, add the point to the tree with the nearest node as parent.
5. If the new point is within `step` of the goal and that last segment is clear, finish: follow parents back to the start.

Stepping example: nearest node `(0, 0)`, sample `(3, 4)`, `step = 1`. The distance is 5, so the new node is `(0.6, 0.8)`.

To test a segment against a circle, find the closest point of the segment to the centre. For segment `a` to `b` and centre `c`:

```
t = dot(c - a, b - a) / dot(b - a, b - a), clamped to [0, 1]
closest = a + t*(b - a)
collision if distance(closest, c) <= radius
```

Checking only the endpoints is a common bug: the segment can cut through an obstacle.

RRT paths are jagged and rarely shortest, but they are found quickly.

## Your task

Write `rrt(start, goal, obstacles, bounds, step=0.5, max_iters=5000, seed=0)`. `obstacles` is a list of circles `(cx, cy, radius)`, `bounds` is `(xmin, xmax, ymin, ymax)`, all in metres. Return a list of `(x, y)` points from `start` to `goal`, each segment at most `step` long and collision-free, or `None` if none is found.
