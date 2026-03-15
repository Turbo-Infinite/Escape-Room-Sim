import React, { useState, useEffect, useRef } from 'react';
import Controls from './Controls';
import * as api from '../utils/api';

function formatTime(ms) {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const secs = ms / 1000;
  if (secs < 60) return `${secs.toFixed(1)}s`;
  const mins = Math.floor(secs / 60);
  const rem = Math.floor(secs % 60);
  return `${mins}m ${rem}s`;
}

export default function SudokuPuzzle({ sudokuData, mode, onSolved }) {
  const [board, setBoard] = useState([]);
  const [locked, setLocked] = useState([]);
  const [selectedCell, setSelectedCell] = useState(null);
  const [aiCells, setAiCells] = useState({});
  const [steps, setSteps] = useState([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [status, setStatus] = useState(null);
  const [isSolving, setIsSolving] = useState(false);
  const [solved, setSolved] = useState(false);
  const [aiSolveTime, setAiSolveTime] = useState(null);
  const [userStartTime, setUserStartTime] = useState(null);
  const [userElapsed, setUserElapsed] = useState(0);
  const [userSolveTime, setUserSolveTime] = useState(null);
  const timerRef = useRef(null);
  const userTimerRef = useRef(null);

  useEffect(() => {
    if (sudokuData) {
      setBoard(sudokuData.puzzle.map((row) => [...row]));
      setLocked(sudokuData.locked);
    }
  }, [sudokuData]);

  // User timer tick
  useEffect(() => {
    if (userStartTime && !solved) {
      userTimerRef.current = setInterval(() => {
        setUserElapsed(Date.now() - userStartTime);
      }, 100);
    }
    return () => {
      if (userTimerRef.current) clearInterval(userTimerRef.current);
    };
  }, [userStartTime, solved]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (userTimerRef.current) clearInterval(userTimerRef.current);
    };
  }, []);

  // Animation loop
  useEffect(() => {
    if (!isPlaying || currentStepIdx >= steps.length) {
      if (currentStepIdx >= steps.length && steps.length > 0) {
        setIsPlaying(false);
        handleAiSolveComplete();
      }
      return;
    }

    const step = steps[currentStepIdx];
    const delay = Math.max(5, 50 / speed);

    timerRef.current = setTimeout(() => {
      const key = `${step.row},${step.col}`;

      if (step.type === 'place') {
        setBoard((prev) => {
          const next = prev.map((r) => [...r]);
          next[step.row][step.col] = step.value;
          return next;
        });
        setAiCells((prev) => ({ ...prev, [key]: { value: step.value, type: 'placed' } }));
      } else if (step.type === 'remove') {
        setBoard((prev) => {
          const next = prev.map((r) => [...r]);
          next[step.row][step.col] = 0;
          return next;
        });
        setAiCells((prev) => ({ ...prev, [key]: { value: 0, type: 'removed' } }));
      } else if (step.type === 'solved') {
        if (step.board) {
          setBoard(step.board.map((r) => [...r]));
        }
      }

      setCurrentStepIdx((prev) => prev + 1);
    }, delay);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, currentStepIdx, steps, speed]);

  const handleAiSolveComplete = async () => {
    if (solved) return;
    try {
      const result = await api.sudokuSolved();
      setSolved(true);
      setStatus({ type: 'success', message: '🚪 ' + result.message });
      if (onSolved) onSolved(result.gameState);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAiSolve = async () => {
    setIsSolving(true);
    setAiCells({});
    setCurrentStepIdx(0);
    if (sudokuData) {
      setBoard(sudokuData.puzzle.map((row) => [...row]));
    }
    setStatus({ type: 'info', message: '🤖 AI is solving using Backtracking...' });

    try {
      const result = await api.solveSudoku();
      if (result.error) {
        setStatus({ type: 'error', message: result.error });
        setIsSolving(false);
        return;
      }
      setSteps(result.steps);
      setAiSolveTime(result.solve_time_ms);
      setIsPlaying(true);
      setIsSolving(false);
    } catch (err) {
      setStatus({ type: 'error', message: 'Failed to get solution' });
      setIsSolving(false);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentStepIdx(0);
    setAiCells({});
    setStatus(null);
    setUserStartTime(null);
    setUserElapsed(0);
    setUserSolveTime(null);
    if (sudokuData) {
      setBoard(sudokuData.puzzle.map((row) => [...row]));
    }
    if (timerRef.current) clearTimeout(timerRef.current);
    if (userTimerRef.current) clearInterval(userTimerRef.current);
  };

  const handleCellInput = (r, c, value) => {
    if (locked[r][c] || solved) return;
    // Start timer on first input
    if (!userStartTime) {
      setUserStartTime(Date.now());
    }
    const num = parseInt(value);
    setBoard((prev) => {
      const next = prev.map((row) => [...row]);
      next[r][c] = isNaN(num) || num < 1 || num > 9 ? 0 : num;
      return next;
    });
  };

  const handleValidate = async () => {
    const solveTime = userStartTime ? Date.now() - userStartTime : 0;
    try {
      const result = await api.validateSudoku(board);
      if (result.valid) {
        setSolved(true);
        setUserSolveTime(solveTime);
        if (userTimerRef.current) clearInterval(userTimerRef.current);
        setStatus({ type: 'success', message: '🚪 ' + result.message });
        if (onSolved) onSolved(result.gameState);
      } else {
        setStatus({ type: 'error', message: result.message });
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'Validation failed' });
    }
  };

  // Fetch AI time for comparison after user solves
  const handleCompareWithAI = async () => {
    try {
      const result = await api.solveSudoku();
      setAiSolveTime(result.solve_time_ms);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (solved && userSolveTime && !aiSolveTime) {
      handleCompareWithAI();
    }
  }, [solved, userSolveTime]);

  const getCellClass = (r, c) => {
    const key = `${r},${c}`;
    const classes = ['sudoku-cell'];

    if (locked[r] && locked[r][c]) {
      classes.push('locked');
    } else if (mode === 'user') {
      classes.push('editable');
    }

    if ((c + 1) % 3 === 0 && c < 8) classes.push('border-right');
    if ((r + 1) % 3 === 0 && r < 8) classes.push('border-bottom');

    const aiCell = aiCells[key];
    if (aiCell) {
      if (aiCell.type === 'placed') classes.push('ai-placed');
      if (aiCell.type === 'removed') classes.push('ai-removed');
    }

    if (selectedCell && selectedCell[0] === r && selectedCell[1] === c) {
      classes.push('selected');
    }

    return classes.join(' ');
  };

  if (!board.length) return null;

  const speedRatio = userSolveTime && aiSolveTime
    ? Math.round(userSolveTime / aiSolveTime)
    : null;

  return (
    <div className="puzzle-container">
      <div className="puzzle-header">
        <h2 className="puzzle-title">🔢 Room 2 — The Sudoku Lock</h2>
        <p className="puzzle-subtitle">
          {mode === 'ai'
            ? 'Watch the AI solve using Backtracking algorithm (Hard — 22 clues)'
            : 'Hard mode — 22 clues only! Fill every row, column, and 3×3 box with 1-9'}
        </p>
      </div>

      {/* Live timer for user mode */}
      {mode === 'user' && !solved && userStartTime && (
        <div className="live-timer">
          ⏱ {formatTime(userElapsed)}
        </div>
      )}

      <div className="sudoku-grid">
        {board.map((row, r) =>
          row.map((val, c) => (
            <div
              key={`${r}-${c}`}
              className={getCellClass(r, c)}
              onClick={() => setSelectedCell([r, c])}
            >
              {locked[r] && locked[r][c] ? (
                <span>{val}</span>
              ) : mode === 'user' && !solved ? (
                <input
                  type="text"
                  maxLength={1}
                  value={val || ''}
                  onChange={(e) => handleCellInput(r, c, e.target.value)}
                  onFocus={() => setSelectedCell([r, c])}
                />
              ) : (
                <span>{val || ''}</span>
              )}
            </div>
          ))
        )}
      </div>

      {/* AI Mode */}
      {mode === 'ai' && (
        <>
          <Controls
            isPlaying={isPlaying}
            onPlay={() => {
              if (steps.length === 0) {
                handleAiSolve();
              } else {
                setIsPlaying(true);
              }
            }}
            onPause={() => setIsPlaying(false)}
            onReset={handleReset}
            speed={speed}
            onSpeedChange={setSpeed}
            currentStep={currentStepIdx}
            totalSteps={steps.length}
            disabled={isSolving || solved}
          />
          {steps.length === 0 && !solved && (
            <div className="puzzle-actions">
              <button
                className="action-btn primary"
                onClick={handleAiSolve}
                disabled={isSolving}
              >
                {isSolving ? 'SOLVING...' : '🤖 AI SOLVE'}
              </button>
            </div>
          )}
        </>
      )}

      {/* User Mode */}
      {mode === 'user' && !solved && (
        <div className="puzzle-actions">
          <button className="action-btn secondary" onClick={handleReset}>
            CLEAR
          </button>
          <button className="action-btn primary" onClick={handleValidate}>
            ✓ VALIDATE
          </button>
        </div>
      )}

      {status && (
        <div className={`status-message ${status.type}`}>
          {status.message}
        </div>
      )}

      {/* Comparison panel */}
      {solved && (aiSolveTime || userSolveTime) && (
        <div className="comparison-panel animate-fade-in-up">
          <h3 className="comparison-title">⚡ Speed Comparison</h3>
          <div className="comparison-grid">
            {aiSolveTime && (
              <div className="comparison-card ai">
                <div className="comparison-icon">🤖</div>
                <div className="comparison-label">AI (Backtracking)</div>
                <div className="comparison-time">{formatTime(aiSolveTime)}</div>
              </div>
            )}
            {userSolveTime && (
              <div className="comparison-card human">
                <div className="comparison-icon">👤</div>
                <div className="comparison-label">You</div>
                <div className="comparison-time">{formatTime(userSolveTime)}</div>
              </div>
            )}
          </div>
          {speedRatio && (
            <div className="comparison-verdict">
              The AI solved it <span className="highlight">{speedRatio.toLocaleString()}x faster</span> than you!
            </div>
          )}
          {mode === 'ai' && aiSolveTime && (
            <div className="comparison-stats">
              Algorithm took {steps.length} steps in {formatTime(aiSolveTime)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
