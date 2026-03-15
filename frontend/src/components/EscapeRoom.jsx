import React from 'react';
import MazePuzzle from './MazePuzzle';
import SudokuPuzzle from './SudokuPuzzle';
import GameStatus from './GameStatus';

export default function EscapeRoom({
  gameState,
  mazeData,
  sudokuData,
  mode,
  onGameStateUpdate,
}) {
  const handlePuzzleSolved = (newState) => {
    if (onGameStateUpdate) onGameStateUpdate(newState);
  };

  const renderPuzzle = () => {
    if (gameState.escaped) {
      return (
        <div className="puzzle-container">
          <div className="escape-screen animate-fade-in-up">
            <h1>🎉 YOU ESCAPED! 🎉</h1>
            <p>
              Congratulations! You solved all puzzles and escaped the room!
            </p>
            <div style={{ marginTop: '2rem' }}>
              <span style={{ fontSize: '5rem' }} className="animate-float">
                🏆
              </span>
            </div>
          </div>
        </div>
      );
    }

    if (gameState.currentPuzzle === 'maze' || !gameState.mazeSolved) {
      return (
        <MazePuzzle
          mazeData={mazeData}
          mode={mode}
          onSolved={handlePuzzleSolved}
        />
      );
    }

    if (gameState.currentPuzzle === 'sudoku' || (gameState.mazeSolved && !gameState.sudokuSolved)) {
      if (!gameState.sudokuUnlocked) {
        return (
          <div className="puzzle-container">
            <div className="locked-overlay">
              <div className="lock-icon">🔒</div>
              <h2>LOCKED</h2>
              <p>Solve the maze first to unlock this room</p>
            </div>
          </div>
        );
      }

      return (
        <SudokuPuzzle
          sudokuData={sudokuData}
          mode={mode}
          onSolved={handlePuzzleSolved}
        />
      );
    }

    return null;
  };

  return (
    <>
      <GameStatus gameState={gameState} />
      <div className="main-content">{renderPuzzle()}</div>
    </>
  );
}
