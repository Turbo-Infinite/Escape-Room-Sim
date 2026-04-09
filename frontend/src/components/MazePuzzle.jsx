import React, { useState, useEffect } from 'react';
import Controls from './Controls';
import * as api from '../utils/api';

export default function MazePuzzle({ mazeData: { maze, rows, cols, start, end }, mode, onSolved }) {
  const [path, setPath] = useState([]); // Stores user's path OR AI's solution path
  const [visited, setVisited] = useState([]); // Stores AI's visited cells
  const [steps, setSteps] = useState([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [solved, setSolved] = useState(false);
  const [status, setStatus] = useState('');

  // 1. AI Animation Loop
  useEffect(() => {
    if (!playing || stepIdx >= steps.length) {
      if (steps.length && stepIdx >= steps.length && !solved) finishAi();
      return;
    }
    const timer = setTimeout(() => {
      const { type, position: [r, c] } = steps[stepIdx];
      const key = `${r},${c}`;
      type === 'visit' ? setVisited(v => [...v, key]) : setPath(p => [...p, key]);
      setStepIdx(i => i + 1);
    }, 60);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, steps]);

  // 2. Game Logic Handlers
  const finishAi = async () => {
    setSolved(true); setPlaying(false);
    const res = await api.mazeSolved();
    setStatus(`🔑 ${res.message}`);
    onSolved?.(res.gameState);
  };

  const runAi = async () => {
    reset(); setStatus('🤖 AI solving...');
    const res = await api.solveMaze();
    setSteps(res.steps); setPlaying(true);
  };

  const validate = async () => {
    const coords = path.map(k => k.split(',').map(Number)); // Convert "r,c" back to [r, c]
    const res = await api.validateMazePath(coords);
    if (res.valid) { setSolved(true); setStatus(`🔑 ${res.message}`); onSolved?.(res.gameState); }
    else setStatus(`✗ ${res.message}`);
  };

  const reset = () => { setPlaying(false); setVisited([]); setPath([]); setStepIdx(0); setStatus(''); };

  // 3. User Interaction
  const clickCell = (r, c) => {
    if (mode !== 'user' || solved || maze[r][c] === 1) return;
    const key = `${r},${c}`, last = path[path.length - 1];

    if (last === key) return setPath(path.slice(0, -1)); // Undo last move

    // Check adjacency and start conditions
    const isAdjacent = last && (Math.abs(r - last.split(',')[0]) + Math.abs(c - last.split(',')[1]) === 1);
    const validStart = path.length ? isAdjacent : (r === start[0] && c === start[1]);

    if (!validStart) return setStatus('Invalid move! Start at green or click adjacent cells.');
    if (path.includes(key)) return setStatus('Already visited!');

    setStatus(''); setPath([...path, key]);
  };

  // 4. UI Rendering Helpers
  const cellClass = (r, c) => {
    const k = `${r},${c}`;
    if (maze[r][c]) return 'wall';
    if (r === start[0] && c === start[1]) return 'start';
    if (r === end[0] && c === end[1]) return 'end';
    if (path.includes(k)) return mode === 'ai' ? 'solution current' : 'user-path';
    if (visited.includes(k)) return 'visited current';
    return 'path';
  };

  return (
    <div className="puzzle-container">
      <h2>🏰 Room 1 — The Maze</h2>

      <div className="maze-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, aspectRatio: `${cols}/${rows}` }}>
        {maze.map((row, r) => row.map((_, c) => (
          <div key={`${r}-${c}`} className={`maze-cell ${cellClass(r, c)}`} onClick={() => clickCell(r, c)} />
        )))}
      </div>

      {mode === 'ai' ? (
        <>
          <Controls isPlaying={playing} onPlay={() => steps.length ? setPlaying(true) : runAi()} onPause={() => setPlaying(false)} onReset={reset} currentStep={stepIdx} totalSteps={steps.length} disabled={solved} />
          {!steps.length && !solved && <button className="action-btn primary" onClick={runAi}>🤖 AI SOLVE</button>}
        </>
      ) : (
        !solved && (
          <div className="puzzle-actions">
            <button className="action-btn secondary" onClick={reset}>CLEAR</button>
            <button className="action-btn primary" onClick={validate} disabled={!path.length}>✓ VALIDATE</button>
          </div>
        )
      )}

      {status && <p className="status-message mt-4 text-center">{status}</p>}
    </div>
  );
}