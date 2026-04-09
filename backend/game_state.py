class GameState:
    def __init__(self):
        self.maze_solved = False
        self.has_key = False
        self.sudoku_unlocked = False
        self.sudoku_solved = False
        self.escaped = False
        self.current_puzzle = "maze"
        self.reset()

    def reset(self):
        self.maze_solved = False
        self.has_key = False
        self.sudoku_unlocked = False
        self.sudoku_solved = False
        self.escaped = False
        self.current_puzzle = "maze"

    def solve_maze(self):
        self.maze_solved = True
        self.has_key = True
        self.sudoku_unlocked = True
        self.current_puzzle = "sudoku"

    def solve_sudoku(self):
        if not self.sudoku_unlocked:
            return False
        self.sudoku_solved = True
        self.escaped = True
        self.current_puzzle = "escaped"
        return True

    def to_dict(self):
        return {
            "mazeSolved": self.maze_solved,
            "hasKey": self.has_key,
            "sudokuUnlocked": self.sudoku_unlocked,
            "sudokuSolved": self.sudoku_solved,
            "escaped": self.escaped,
            "currentPuzzle": self.current_puzzle,
        }
