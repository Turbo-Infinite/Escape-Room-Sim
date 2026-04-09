import React, { useState, useEffect } from 'react';
import Controls from './Controls';
import * as api from '../utils/api';

export default function SudokuPuzzle({ sudokuData, mode, onSolved }) {
  const [board, setBoard] = useState([]);
  const [aiState, setAiState] = useState({}); // Tracks { "r,c": "placed" | "removed" }
  const [steps, setSteps] = useState([]);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [solved, setSolved] = useState(false);
  const [status, setStatus] = useState('');

  // 1. Sync Board with Props
  useEffect(() => {
    if (sudokuData) setBoard(sudokuData.puzzle.map(row => [...row]));
  }, [sudokuData]);

  // 2. AI Animation Loop
  useEffect(() => {
    if (!playing || stepIdx >= steps.length) {
      if (steps.length && stepIdx >= steps.length && !solved) finishAi();
      return;
    }
    const timer = setTimeout(() => {
      const { type, row, col, value, board: finalBoard } = steps[stepIdx];

      if (type === 'solved') {
        if (finalBoard) setBoard(finalBoard.map(r => [...r]));
      } else {
        setBoard(b => { const nb = b.map(r => [...r]); nb[row][col] = type === 'place' ? value : 0; return nb; });
        setAiState({ [`${row},${col}`]: type === 'place' ? 'placed' : 'removed' });
      }
      setStepIdx(i => i + 1);
    }, 50);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, steps, solved]);

  // 3. Game Logic Handlers
  const finishAi = async () => {
    setSolved(true); setPlaying(false);
    const res = await api.sudokuSolved();
    setStatus(`🚪 ${res.message}`);
    onSolved?.(res.gameState);
  };

  const runAi = async () => {
    reset(); setStatus('🤖 AI solving...');
    const res = await api.solveSudoku();
    if (res.error) return setStatus(`✗ ${res.error}`);
    setSteps(res.steps); setPlaying(true);
  };

  const validate = async () => {
    const res = await api.validateSudoku(board);
    if (res.valid) { setSolved(true); setStatus(`🚪 ${res.message}`); onSolved?.(res.gameState); }
    else setStatus(`✗ ${res.message}`);
  };

  const reset = () => {
    setPlaying(false); setStepIdx(0); setAiState({}); setStatus('');
    if (sudokuData) setBoard(sudokuData.puzzle.map(r => [...r]));
  };

  const inputCell = (r, c, val) => {
    if (sudokuData.locked[r][c] || solved) return;
    const num = parseInt(val);
    setBoard(b => { const nb = b.map(row => [...row]); nb[r][c] = (num >= 1 && num <= 9) ? num : 0; return nb; });
  };

  // 4. UI Helpers
  const cellClass = (r, c) => {
    const locked = sudokuData.locked[r]?.[c];
    return `sudoku-cell ${locked ? 'locked' : mode === 'user' ? 'editable' : ''} ` +
      `${(c + 1) % 3 === 0 && c < 8 ? 'border-right' : ''} ` +
      `${(r + 1) % 3 === 0 && r < 8 ? 'border-bottom' : ''} ` +
      `${aiState[`${r},${c}`] ? `ai-${aiState[`${r},${c}`]}` : ''}`.trim();
  };

  if (!board.length) return null;

  return (
    <div className="puzzle-container">
      <div className="puzzle-header">
        <h2 className="puzzle-title">🔢 Room 2 — The Sudoku Lock</h2>
        <p className="puzzle-subtitle">
          {mode === 'ai' ? 'Watch the AI solve using Backtracking algorithm' : 'Hard mode — 22 clues only! Fill 1-9'}
        </p>
      </div>

      <div className="sudoku-grid">
        {board.map((row, r) => row.map((val, c) => {
          const isLocked = sudokuData.locked[r]?.[c];
          return (
            <div key={`${r}-${c}`} className={cellClass(r, c)}>
              {isLocked || mode === 'ai' || solved ? (
                <span>{val || ''}</span>
              ) : (
                <input type="text" maxLength={1} value={val || ''} onChange={e => inputCell(r, c, e.target.value)} />
              )}
            </div>
          );
        }))}
      </div>

      {mode === 'ai' ? (
        <>
          <Controls isPlaying={playing} onPlay={() => steps.length ? setPlaying(true) : runAi()} onPause={() => setPlaying(false)} onReset={reset} currentStep={stepIdx} totalSteps={steps.length} disabled={solved || status.includes('solving')} />
          {!steps.length && !solved && <button className="action-btn primary" onClick={runAi} disabled={status.includes('solving')}>🤖 AI SOLVE</button>}
        </>
      ) : (
        !solved && (
          <div className="puzzle-actions">
            <button className="action-btn secondary" onClick={reset}>CLEAR</button>
            <button className="action-btn primary" onClick={validate}>✓ VALIDATE</button>
          </div>
        )
      )}

      {status && <div className={`status-message ${status.includes('✗') ? 'error' : 'success'}`}>{status}</div>}
    </div>
  );
}