import React from 'react';
import './RecordingSection.css';

function RecordingSection({
  isRecording,
  isProcessing,
  audioBlob,
  onStartRecording,
  onStopRecording,
  onAssess,
  referenceText
}) {
  return (
    <div className="recording-section">
      <div className="recording-controls">
        {!isRecording && !audioBlob && (
          <button
            className="record-button"
            onClick={onStartRecording}
            disabled={isProcessing || !referenceText.trim()}
          >
            <span className="mic-icon">🎤</span>
            Start Recording
          </button>
        )}

        {isRecording && (
          <button
            className="record-button recording"
            onClick={onStopRecording}
          >
            <span className="recording-indicator"></span>
            Stop Recording
          </button>
        )}

        {audioBlob && !isRecording && (
          <div className="audio-ready">
            <div className="audio-preview">
              <span className="checkmark">✓</span>
              <p>Recording ready!</p>
            </div>
            <div className="action-buttons">
              <button
                className="assess-button"
                onClick={onAssess}
                disabled={isProcessing}
              >
                {isProcessing ? (
                  <>
                    <span className="spinner"></span>
                    Analyzing...
                  </>
                ) : (
                  <>
                    <span>📊</span>
                    Assess Pronunciation
                  </>
                )}
              </button>
              <button
                className="reset-button"
                onClick={onStartRecording}
                disabled={isProcessing}
              >
                🔄 Record Again
              </button>
            </div>
          </div>
        )}
      </div>

      {!referenceText.trim() && !isRecording && (
        <p className="instruction-text">
          Please enter or select reference text above to begin
        </p>
      )}
    </div>
  );
}

export default RecordingSection;

