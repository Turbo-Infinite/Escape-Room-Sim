"""
Flask API for AI Escape Room Simulator
Endpoints for maze, sudoku puzzles, and game state management.
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
from solvers.maze_solver import generate_maze, solve_maze_bfs, validate_user_path
from solvers.sudoku_solver import (
    generate_sudoku,
    solve_sudoku_with_steps,
    validate_user_sudoku,
)
from game_state import GameState

app = Flask(__name__)
CORS(app)

# In-memory game state and puzzle data per session (simple version)
game = {
    "state": GameState(),
    "maze_data": None,
    "sudoku_data": None,
}


# Difficulty presets: maze size + sudoku clue count
DIFFICULTY_MAP = {
    "easy":   {"maze_size": 15, "sudoku": "easy"},
    "medium": {"maze_size": 21, "sudoku": "medium"},
    "hard":   {"maze_size": 31, "sudoku": "hard"},
}


@app.route("/api/new-game", methods=["GET"])
def new_game():
    """Start a new game — reset state, generate fresh puzzles."""
    difficulty = request.args.get("difficulty", "medium")
    if difficulty not in DIFFICULTY_MAP:
        difficulty = "medium"

    preset = DIFFICULTY_MAP[difficulty]
    game["state"].reset()
    game["maze_data"] = generate_maze(preset["maze_size"], preset["maze_size"])
    game["sudoku_data"] = generate_sudoku(preset["sudoku"])

    return jsonify({
        "message": "New game started!",
        "difficulty": difficulty,
        "gameState": game["state"].to_dict(),
        "maze": {
            "maze": game["maze_data"]["maze"],
            "rows": game["maze_data"]["rows"],
            "cols": game["maze_data"]["cols"],
            "start": game["maze_data"]["start"],
            "end": game["maze_data"]["end"],
        },
        "sudoku": {
            "puzzle": game["sudoku_data"]["puzzle"],
            "locked": game["sudoku_data"]["locked"],
        },
    })


@app.route("/api/game-state", methods=["GET"])
def get_game_state():
    """Get current game state."""
    return jsonify(game["state"].to_dict())


@app.route("/api/solve-maze", methods=["POST"])
def solve_maze():
    """AI solves the maze — returns BFS steps for animation."""
    if game["maze_data"] is None:
        return jsonify({"error": "No game in progress. Start a new game first."}), 400

    result = solve_maze_bfs(game["maze_data"])
    return jsonify(result)


@app.route("/api/validate-maze", methods=["POST"])
def validate_maze():
    """Validate user's maze path."""
    if game["maze_data"] is None:
        return jsonify({"error": "No game in progress."}), 400

    data = request.get_json()
    user_path = data.get("path", [])
    result = validate_user_path(game["maze_data"], user_path)

    if result["valid"]:
        game["state"].solve_maze()
        result["gameState"] = game["state"].to_dict()

    return jsonify(result)


@app.route("/api/maze-solved", methods=["POST"])
def maze_solved():
    """Mark maze as solved (after AI mode animation completes)."""
    game["state"].solve_maze()
    return jsonify({
        "message": "Maze solved! You found the key!",
        "gameState": game["state"].to_dict(),
    })


@app.route("/api/solve-sudoku", methods=["POST"])
def solve_sudoku():
    """AI solves the sudoku — returns backtracking steps for animation."""
    if game["sudoku_data"] is None:
        return jsonify({"error": "No game in progress."}), 400

    if not game["state"].sudoku_unlocked:
        return jsonify({"error": "Solve the maze first to unlock Sudoku!"}), 403

    result = solve_sudoku_with_steps(game["sudoku_data"]["puzzle"])
    return jsonify(result)


@app.route("/api/validate-sudoku", methods=["POST"])
def validate_sudoku():
    """Validate user's sudoku solution."""
    if game["sudoku_data"] is None:
        return jsonify({"error": "No game in progress."}), 400

    data = request.get_json()
    user_board = data.get("board", [])
    result = validate_user_sudoku(
        game["sudoku_data"]["puzzle"],
        user_board,
        game["sudoku_data"]["solution"],
    )

    if result["valid"]:
        game["state"].solve_sudoku()
        result["gameState"] = game["state"].to_dict()

    return jsonify(result)


@app.route("/api/sudoku-solved", methods=["POST"])
def sudoku_solved():
    """Mark sudoku as solved (after AI mode animation completes)."""
    success = game["state"].solve_sudoku()
    if not success:
        return jsonify({"error": "Maze must be solved first!"}), 403
    return jsonify({
        "message": "Sudoku solved! You escaped the room!",
        "gameState": game["state"].to_dict(),
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
