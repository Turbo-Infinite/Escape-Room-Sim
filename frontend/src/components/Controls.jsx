import React from 'react';

export default function Controls({
  isPlaying,
  onPlay,
  onPause,
  onReset,
  speed,
  onSpeedChange,
  currentStep,
  totalSteps,
  disabled,
}) {
  return (
    <div className="controls-bar">
      <button
        className={`control-btn ${isPlaying ? 'active' : ''}`}
        onClick={isPlaying ? onPause : onPlay}
        disabled={disabled}
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? '⏸' : '▶'}
      </button>

      <button
        className="control-btn"
        onClick={onReset}
        disabled={disabled}
        title="Reset"
      >
        ↺
      </button>

      <div className="speed-control">
        <span>🐢</span>
        <input
          type="range"
          className="speed-slider"
          min="0.25"
          max="4"
          step="0.25"
          value={speed}
          onChange={(e) => onSpeedChange(parseFloat(e.target.value))}
        />
        <span>🐇</span>
        <span style={{ minWidth: '2.5rem', textAlign: 'center' }}>
          {speed}x
        </span>
      </div>

      <div className="step-counter">
        Step {currentStep} / {totalSteps}
      </div>
    </div>
  );
}
