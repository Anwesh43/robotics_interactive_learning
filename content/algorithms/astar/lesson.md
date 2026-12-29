A warehouse robot knows a map and must get from the dock to a shelf without hitting anything, preferably by a short route. A* finds the shortest path on a grid and usually looks at far fewer cells than a blind search.

The map is a grid of free cells (`0`) and walls (`1`). The robot moves up, down, left or right, each step costing 1. A* keeps a priority queue of cells to explore, ordered by:

```
f = g + h
g = cost already paid from the start to this cell
h = estimated cost from this cell to the goal
```

For 4-way movement, use the Manhattan distance `h = |row - goal_row| + |col - goal_col|`. It never overestimates the true cost, and that property guarantees the first time you pop the goal you have a shortest path.

The loop: pop the cell with the smallest `f`. If it is the goal, stop. Otherwise, for each free neighbour, if `g + 1` is better than the best cost recorded for it, record the new cost, remember the current cell as its parent and push it. Walk the parents back from the goal to get the path. If the queue empties first, there is no path.

Worked example: start `(0, 0)`, goal `(0, 2)`, with a wall at `(0, 1)` in a 2x3 grid. The start has `g = 0`, `h = 2`, so `f = 2`. The only route goes down, right, right, up: 4 steps, five cells.

Python's `heapq` gives you the priority queue: push `(f, g, cell)` tuples.

## Your task

Write `astar(grid, start, goal)`. `grid` is a list of rows of `0`/`1`; `start` and `goal` are `(row, col)` tuples. Return a shortest path as a list of `(row, col)` from start to goal inclusive, or `None` if there is none (including when start or goal is a wall).
