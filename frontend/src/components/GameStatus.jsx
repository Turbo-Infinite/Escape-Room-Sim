import React from 'react';

const STEPS = [
  { key: 'maze', label: 'Maze', icon: '🏰' },
  { key: 'key', label: 'Key', icon: '🔑' },
  { key: 'sudoku', label: 'Sudoku', icon: '🔢' },
  { key: 'escape', label: 'Escape', icon: '🚪' },
];

export default function GameStatus({ gameState }) {
  const getStepState = (key) => {
    if (key === 'maze') {
      if (gameState.mazeSolved) return 'completed';
      if (gameState.currentPuzzle === 'maze') return 'active';
      return 'pending';
    }
    if (key === 'key') {
      if (gameState.hasKey) return 'completed';
      if (gameState.mazeSolved) return 'active';
      return 'pending';
    }
    if (key === 'sudoku') {
      if (gameState.sudokuSolved) return 'completed';
      if (gameState.currentPuzzle === 'sudoku') return 'active';
      return 'pending';
    }
    if (key === 'escape') {
      if (gameState.escaped) return 'completed';
      if (gameState.sudokuSolved) return 'active';
      return 'pending';
    }
    return 'pending';
  };

  return (
    <div className="progress-bar">
      {STEPS.map((step, i) => {
        const state = getStepState(step.key);
        return (
          <React.Fragment key={step.key}>
            {i > 0 && (
              <div
                className={`progress-connector ${
                  state === 'completed' || state === 'active' ? 'completed' : ''
                }`}
              />
            )}
            <div className={`progress-step ${state}`}>
              <div className="step-icon">
                {state === 'completed' ? '✓' : step.icon}
              </div>
              <span>{step.label}</span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}
