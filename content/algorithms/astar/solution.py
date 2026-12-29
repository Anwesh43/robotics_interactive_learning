import heapq


def astar(grid, start, goal):
    """Shortest 4-connected path [(row, col), ...] from start to goal on a 0/1 grid, or None."""
    rows, cols = len(grid), len(grid[0])
    if grid[start[0]][start[1]] or grid[goal[0]][goal[1]]:
        return None

    def h(c):
        return abs(c[0] - goal[0]) + abs(c[1] - goal[1])

    queue = [(h(start), 0, start)]
    cost, parent = {start: 0}, {start: None}
    while queue:
        _, g, cell = heapq.heappop(queue)
        if cell == goal:
            path = []
            while cell is not None:
                path.append(cell)
                cell = parent[cell]
            return path[::-1]
        r, c = cell
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols and not grid[nr][nc] and g + 1 < cost.get((nr, nc), float("inf")):
                cost[nr, nc] = g + 1
                parent[nr, nc] = cell
                heapq.heappush(queue, (g + 1 + h((nr, nc)), g + 1, (nr, nc)))
    return None


if __name__ == "__main__":
    print(astar([[0, 1, 0], [0, 0, 0]], (0, 0), (0, 2)))
