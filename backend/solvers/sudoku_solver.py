"""
Sudoku Generator and Solver
- Generation: Fill diagonal boxes → solve → remove cells
- Solving: Backtracking with step-by-step recording for visualization
"""

import random
import copy
import time


def generate_sudoku(difficulty="hard"):
    """
    Generate a solvable Sudoku puzzle.
    difficulty: 'easy' (35 clues), 'medium' (28 clues), 'hard' (22 clues)
    """
    board = [[0] * 9 for _ in range(9)]

    # Fill the three diagonal 3x3 boxes (independent of each other)
    for box in range(3):
        nums = list(range(1, 10))
        random.shuffle(nums)
        r0, c0 = box * 3, box * 3
        idx = 0
        for r in range(3):
            for c in range(3):
                board[r0 + r][c0 + c] = nums[idx]
                idx += 1

    # Solve the rest to get a complete valid board
    _solve_board(board)
    solution = copy.deepcopy(board)

    # Remove cells based on difficulty
    clue_counts = {"easy": 35, "medium": 28, "hard": 22}
    clues_to_keep = clue_counts.get(difficulty, 22)
    cells_to_remove = 81 - clues_to_keep

    positions = [(r, c) for r in range(9) for c in range(9)]
    random.shuffle(positions)

    puzzle = copy.deepcopy(solution)
    removed = 0
    for r, c in positions:
        if removed >= cells_to_remove:
            break
        puzzle[r][c] = 0
        removed += 1

    # Build locked cells map (True = given, cannot be edited)
    locked = [[puzzle[r][c] != 0 for c in range(9)] for r in range(9)]

    return {
        "puzzle": puzzle,
        "solution": solution,
        "locked": locked,
    }


def _solve_board(board):
    """Solve the board in-place using backtracking (no step recording)."""
    empty = _find_empty(board)
    if not empty:
        return True
    r, c = empty
    nums = list(range(1, 10))
    random.shuffle(nums)
    for num in nums:
        if _is_valid(board, r, c, num):
            board[r][c] = num
            if _solve_board(board):
                return True
            board[r][c] = 0
    return False


def solve_sudoku_with_steps(puzzle):
    """
    Solve a sudoku puzzle using backtracking.
    Records every step for frontend animation:
      - 'place': trying a number in a cell
      - 'remove': backtracking (removing a number)
      - 'solved': puzzle is complete
    Returns solve_time_ms for comparison.
    """
    board = copy.deepcopy(puzzle)
    steps = []
    t0 = time.perf_counter()

    def backtrack():
        empty = _find_empty(board)
        if not empty:
            steps.append({"type": "solved", "board": copy.deepcopy(board)})
            return True

        r, c = empty
        for num in range(1, 10):
            if _is_valid(board, r, c, num):
                board[r][c] = num
                steps.append({
                    "type": "place",
                    "row": r,
                    "col": c,
                    "value": num,
                    "valid": True,
                })

                if backtrack():
                    return True

                board[r][c] = 0
                steps.append({
                    "type": "remove",
                    "row": r,
                    "col": c,
                    "value": num,
                })

        return False

    backtrack()
    solve_time = (time.perf_counter() - t0) * 1000

    return {
        "solved": board != puzzle,
        "steps": steps,
        "solution": board,
        "total_steps": len(steps),
        "solve_time_ms": round(solve_time, 2),
    }


def validate_user_sudoku(puzzle, user_board, solution):
    """Validate a user-submitted sudoku solution."""
    for r in range(9):
        for c in range(9):
            if user_board[r][c] != solution[r][c]:
                return {
                    "valid": False,
                    "message": f"Incorrect value at row {r+1}, column {c+1}",
                    "error_cell": [r, c],
                }
    return {"valid": True, "message": "Congratulations! Sudoku solved correctly!"}


def _find_empty(board):
    """Find the next empty cell (value 0)."""
    for r in range(9):
        for c in range(9):
            if board[r][c] == 0:
                return (r, c)
    return None


def _is_valid(board, row, col, num):
    """Check if placing num at (row, col) is valid."""
    # Check row
    if num in board[row]:
        return False

    # Check column
    for r in range(9):
        if board[r][col] == num:
            return False

    # Check 3x3 box
    box_r, box_c = 3 * (row // 3), 3 * (col // 3)
    for r in range(box_r, box_r + 3):
        for c in range(box_c, box_c + 3):
            if board[r][c] == num:
                return False

    return True
