const API_BASE = '/api';

export async function startNewGame(difficulty = 'medium') {
  const res = await fetch(`${API_BASE}/new-game?difficulty=${difficulty}`);
  return res.json();
}

export async function getGameState() {
  const res = await fetch(`${API_BASE}/game-state`);
  return res.json();
}

export async function solveMaze() {
  const res = await fetch(`${API_BASE}/solve-maze`, { method: 'POST' });
  return res.json();
}

export async function validateMazePath(path) {
  const res = await fetch(`${API_BASE}/validate-maze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path }),
  });
  return res.json();
}

export async function mazeSolved() {
  const res = await fetch(`${API_BASE}/maze-solved`, { method: 'POST' });
  return res.json();
}

export async function solveSudoku() {
  const res = await fetch(`${API_BASE}/solve-sudoku`, { method: 'POST' });
  return res.json();
}

export async function validateSudoku(board) {
  const res = await fetch(`${API_BASE}/validate-sudoku`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ board }),
  });
  return res.json();
}

export async function sudokuSolved() {
  const res = await fetch(`${API_BASE}/sudoku-solved`, { method: 'POST' });
  return res.json();
}
