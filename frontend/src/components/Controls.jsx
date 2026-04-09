import React from 'react';

export default function Controls({
  isPlaying,
  onPlay,
  onPause,
  onReset,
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



      <div className="step-counter">
        Step {currentStep} / {totalSteps}
      </div>
    </div>
  );
}
