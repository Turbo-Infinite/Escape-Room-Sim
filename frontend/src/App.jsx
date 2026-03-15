import React, { useState, useEffect } from 'react';
import EscapeRoom from './components/EscapeRoom';
import * as api from './utils/api';

const DIFFICULTIES = [
  { key: 'easy', label: 'Easy', icon: '🟢', desc: '15×15 maze · 35 clues' },
  { key: 'medium', label: 'Medium', icon: '🟡', desc: '21×21 maze · 28 clues' },
  { key: 'hard', label: 'Hard', icon: '🔴', desc: '31×31 maze · 22 clues' },
];

export default function App() {
  const [gameState, setGameState] = useState(null);
  const [mazeData, setMazeData] = useState(null);
  const [sudokuData, setSudokuData] = useState(null);
  const [mode, setMode] = useState('ai');
  const [difficulty, setDifficulty] = useState('medium');
  const [loading, setLoading] = useState(true);

  const startGame = async (diff) => {
    const d = diff || difficulty;
    setLoading(true);
    try {
      const data = await api.startNewGame(d);
      setGameState(data.gameState);
      setMazeData(data.maze);
      setSudokuData(data.sudoku);
      if (data.difficulty) setDifficulty(data.difficulty);
    } catch (err) {
      console.error('Failed to start game:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    startGame();
  }, []);

  const handleDifficultyChange = (d) => {
    setDifficulty(d);
    startGame(d);
  };

  const handleGameStateUpdate = (newState) => {
    setGameState(newState);
  };

  if (loading || !gameState) {
    return (
      <div className="loading">
        <div className="loading-spinner" />
        <p>INITIALIZING ESCAPE ROOM...</p>
      </div>
    );
  }

  return (
    <div className="escape-room">
      {/* Header */}
      <header className="header">
        <h1 className="header-title">ESCAPE ROOM</h1>

        <div className="header-controls">
          {/* Difficulty selector */}
          <div className="difficulty-toggle">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.key}
                className={`diff-btn ${difficulty === d.key ? 'active' : ''} ${d.key}`}
                onClick={() => handleDifficultyChange(d.key)}
                title={d.desc}
              >
                {d.icon} {d.label}
              </button>
            ))}
          </div>

          {/* Mode toggle */}
          <div className="mode-toggle">
            <button
              className={`mode-btn ${mode === 'user' ? 'active' : ''}`}
              onClick={() => setMode('user')}
            >
              👤 User
            </button>
            <button
              className={`mode-btn ${mode === 'ai' ? 'active' : ''}`}
              onClick={() => setMode('ai')}
            >
              🤖 AI
            </button>
          </div>

          <button className="new-game-btn" onClick={() => startGame()}>
            NEW GAME
          </button>
        </div>
      </header>

      {/* Game */}
      <EscapeRoom
        gameState={gameState}
        mazeData={mazeData}
        sudokuData={sudokuData}
        mode={mode}
        onGameStateUpdate={handleGameStateUpdate}
      />
    </div>
  );
}
