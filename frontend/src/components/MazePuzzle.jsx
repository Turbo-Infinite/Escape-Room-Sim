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

export default function MazePuzzle({ mazeData, mode, onSolved }) {
  const [visitedCells, setVisitedCells] = useState(new Set());
  const [solutionCells, setSolutionCells] = useState(new Set());
  const [currentCell, setCurrentCell] = useState(null);
  const [userPath, setUserPath] = useState([]);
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

  const { maze, rows, cols, start, end } = mazeData;

  // Adaptive cell size based on grid dimensions
  const cellSize = rows >= 31 ? 18 : rows >= 21 ? 24 : 32;

  // Start user timer when they start interacting
  useEffect(() => {
    if (mode === 'user' && !userStartTime && !solved) {
      // Timer starts on first interaction (handleCellClick)
    }
    return () => {
      if (userTimerRef.current) clearInterval(userTimerRef.current);
    };
  }, [mode]);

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

  // Clear animation timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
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
    const delay = Math.max(5, 60 / speed);

    timerRef.current = setTimeout(() => {
      if (step.type === 'visit') {
        const key = `${step.position[0]},${step.position[1]}`;
        setVisitedCells((prev) => new Set([...prev, key]));
        setCurrentCell(key);
      } else if (step.type === 'path') {
        const key = `${step.position[0]},${step.position[1]}`;
        setSolutionCells((prev) => new Set([...prev, key]));
        setCurrentCell(key);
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
      const result = await api.mazeSolved();
      setSolved(true);
      setStatus({ type: 'success', message: '🔑 ' + result.message });
      if (onSolved) onSolved(result.gameState);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAiSolve = async () => {
    setIsSolving(true);
    setVisitedCells(new Set());
    setSolutionCells(new Set());
    setCurrentCell(null);
    setCurrentStepIdx(0);
    setStatus({ type: 'info', message: '🤖 AI is solving the maze using BFS...' });

    try {
      const result = await api.solveMaze();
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
    setVisitedCells(new Set());
    setSolutionCells(new Set());
    setCurrentCell(null);
    setCurrentStepIdx(0);
    setUserPath([]);
    setStatus(null);
    setUserStartTime(null);
    setUserElapsed(0);
    setUserSolveTime(null);
    if (timerRef.current) clearTimeout(timerRef.current);
    if (userTimerRef.current) clearInterval(userTimerRef.current);
  };

  // User mode: click cells to build path
  const handleCellClick = (r, c) => {
    if (mode !== 'user' || solved) return;
    if (maze[r][c] === 1) return;

    // Start timer on first click
    if (!userStartTime) {
      setUserStartTime(Date.now());
    }

    const key = `${r},${c}`;
    setUserPath((prev) => {
      if (prev.length > 0) {
        const last = prev[prev.length - 1];
        if (last[0] === r && last[1] === c) {
          return prev.slice(0, -1);
        }
      }

      if (prev.length === 0) {
        if (r === start[0] && c === start[1]) {
          return [[r, c]];
        }
        setStatus({ type: 'error', message: 'Start from the green entrance cell!' });
        return prev;
      }

      const last = prev[prev.length - 1];
      const dr = Math.abs(r - last[0]);
      const dc = Math.abs(c - last[1]);
      if (dr + dc !== 1) {
        setStatus({ type: 'error', message: 'Click an adjacent cell!' });
        return prev;
      }

      if (prev.some(([pr, pc]) => pr === r && pc === c)) {
        setStatus({ type: 'error', message: 'Already visited this cell!' });
        return prev;
      }

      setStatus(null);
      return [...prev, [r, c]];
    });
  };

  const handleValidatePath = async () => {
    const solveTime = userStartTime ? Date.now() - userStartTime : 0;
    try {
      const result = await api.validateMazePath(userPath);
      if (result.valid) {
        setSolved(true);
        setUserSolveTime(solveTime);
        if (userTimerRef.current) clearInterval(userTimerRef.current);
        setStatus({ type: 'success', message: '🔑 ' + result.message });
        if (onSolved) onSolved(result.gameState);
      } else {
        setStatus({ type: 'error', message: result.message });
      }
    } catch (err) {
      setStatus({ type: 'error', message: 'Validation failed' });
    }
  };

  // After user solves, fetch AI time for comparison
  const handleCompareWithAI = async () => {
    try {
      const result = await api.solveMaze();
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
    const classes = ['maze-cell'];

    if (maze[r][c] === 1) {
      classes.push('wall');
      return classes.join(' ');
    }

    if (r === start[0] && c === start[1]) {
      classes.push('start');
    } else if (r === end[0] && c === end[1]) {
      classes.push('end');
    } else if (solutionCells.has(key)) {
      classes.push('solution');
    } else if (key === currentCell) {
      classes.push('current');
    } else if (visitedCells.has(key)) {
      classes.push('visited');
    } else if (userPath.some(([pr, pc]) => pr === r && pc === c)) {
      classes.push('user-path');
    } else {
      classes.push('path');
    }

    return classes.join(' ');
  };

  const speedRatio = userSolveTime && aiSolveTime
    ? Math.round(userSolveTime / aiSolveTime)
    : null;

  return (
    <div className="puzzle-container">
      <div className="puzzle-header">
        <h2 className="puzzle-title">🏰 Room 1 — The Maze</h2>
        <p className="puzzle-subtitle">
          {mode === 'ai'
            ? `Watch the AI solve the ${rows}×${cols} maze using BFS (Breadth-First Search)`
            : `Navigate the ${rows}×${cols} maze — click cells from start (green) to exit (gold)`}
        </p>
      </div>

      {/* Live timer for user mode */}
      {mode === 'user' && !solved && userStartTime && (
        <div className="live-timer">
          ⏱ {formatTime(userElapsed)}
        </div>
      )}

      <div
        className="maze-grid"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${cellSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${cellSize}px)`,
        }}
      >
        {maze.map((row, r) =>
          row.map((_, c) => (
            <div
              key={`${r}-${c}`}
              className={getCellClass(r, c)}
              style={{ width: cellSize, height: cellSize }}
              onClick={() => handleCellClick(r, c)}
            />
          ))
        )}
      </div>

      {/* AI Mode controls */}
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

      {/* User Mode controls */}
      {mode === 'user' && !solved && (
        <div className="puzzle-actions">
          <button className="action-btn secondary" onClick={handleReset}>
            CLEAR PATH
          </button>
          <button
            className="action-btn primary"
            onClick={handleValidatePath}
            disabled={userPath.length === 0}
          >
            ✓ VALIDATE PATH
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
                <div className="comparison-label">AI (BFS)</div>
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
              Algorithm explored {steps.filter(s => s.type === 'visit').length} cells in {formatTime(aiSolveTime)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
