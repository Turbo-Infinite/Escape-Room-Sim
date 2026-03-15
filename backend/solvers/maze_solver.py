"""
Maze Generator and Solver
- Generation: Iterative backtracking (handles large grids without stack overflow)
- Solving: BFS with step-by-step recording for visualization
"""

import random
from collections import deque


def generate_maze(rows=31, cols=31):
    """
    Generate a maze using iterative backtracking (stack-based).
    Returns a 2D grid where:
      0 = path, 1 = wall
    Start = (1, 1), End = (rows-2, cols-2)
    """
    # Ensure odd dimensions for proper maze walls
    if rows % 2 == 0:
        rows += 1
    if cols % 2 == 0:
        cols += 1

    maze = [[1] * cols for _ in range(rows)]

    # Iterative backtracking to avoid recursion limit on large mazes
    stack = [(1, 1)]
    maze[1][1] = 0

    while stack:
        r, c = stack[-1]
        directions = [(0, 2), (2, 0), (0, -2), (-2, 0)]
        random.shuffle(directions)

        carved = False
        for dr, dc in directions:
            nr, nc = r + dr, c + dc
            if 0 < nr < rows and 0 < nc < cols and maze[nr][nc] == 1:
                maze[r + dr // 2][c + dc // 2] = 0  # Remove wall between
                maze[nr][nc] = 0
                stack.append((nr, nc))
                carved = True
                break

        if not carved:
            stack.pop()

    start = (1, 1)
    end = (rows - 2, cols - 2)
    maze[start[0]][start[1]] = 0
    maze[end[0]][end[1]] = 0

    return {
        "maze": maze,
        "rows": rows,
        "cols": cols,
        "start": list(start),
        "end": list(end),
    }


def solve_maze_bfs(maze_data):
    """
    Solve the maze using BFS.
    Records every step for frontend animation:
      - 'visit': cell being explored
      - 'path': final solution path cells
    Returns solve_time_ms for comparison.
    """
    import time

    t0 = time.perf_counter()

    maze = maze_data["maze"]
    rows = maze_data["rows"]
    cols = maze_data["cols"]
    start = tuple(maze_data["start"])
    end = tuple(maze_data["end"])

    steps = []
    visited = set()
    parent = {}
    queue = deque([start])
    visited.add(start)

    steps.append({
        "type": "start",
        "position": list(start),
    })

    while queue:
        current = queue.popleft()

        if current == end:
            # Trace back the solution path
            path = []
            node = end
            while node != start:
                path.append(list(node))
                node = parent[node]
            path.append(list(start))
            path.reverse()

            for cell in path:
                steps.append({
                    "type": "path",
                    "position": cell,
                })

            solve_time = (time.perf_counter() - t0) * 1000

            return {
                "solved": True,
                "steps": steps,
                "path": path,
                "visited_count": len(visited),
                "solve_time_ms": round(solve_time, 2),
            }

        for dr, dc in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
            nr, nc = current[0] + dr, current[1] + dc
            if (0 <= nr < rows and 0 <= nc < cols
                    and maze[nr][nc] == 0
                    and (nr, nc) not in visited):
                visited.add((nr, nc))
                parent[(nr, nc)] = current
                queue.append((nr, nc))

                steps.append({
                    "type": "visit",
                    "position": [nr, nc],
                })

    solve_time = (time.perf_counter() - t0) * 1000
    return {
        "solved": False,
        "steps": steps,
        "path": [],
        "visited_count": len(visited),
        "solve_time_ms": round(solve_time, 2),
    }


def validate_user_path(maze_data, user_path):
    """
    Validate a user-submitted maze path.
    user_path is a list of [row, col] positions.
    """
    maze = maze_data["maze"]
    start = maze_data["start"]
    end = maze_data["end"]

    if not user_path:
        return {"valid": False, "message": "Path is empty"}

    if user_path[0] != start:
        return {"valid": False, "message": "Path must start at the entrance"}

    if user_path[-1] != end:
        return {"valid": False, "message": "Path must end at the exit"}

    for i, pos in enumerate(user_path):
        r, c = pos
        if maze[r][c] == 1:
            return {"valid": False, "message": f"Position ({r},{c}) is a wall"}

        if i > 0:
            prev = user_path[i - 1]
            dr = abs(r - prev[0])
            dc = abs(c - prev[1])
            if dr + dc != 1:
                return {"valid": False, "message": f"Invalid move from ({prev[0]},{prev[1]}) to ({r},{c})"}

    return {"valid": True, "message": "Congratulations! Path is correct!"}
