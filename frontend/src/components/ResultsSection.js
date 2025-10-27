import React from 'react';
import './ResultsSection.css';

function ResultsSection({ results, audioUrl, onReset }) {
  const getScoreColor = (score) => {
    if (score >= 80) return '#4caf50';
    if (score >= 60) return '#ff9800';
    return '#f44336';
  };

  const getWordClassName = (errorType) => {
    switch (errorType) {
      case 'None':
        return 'word-correct';
      case 'Omission':
        return 'word-missing';
      case 'Mispronunciation':
        return 'word-wrong';
      default:
        return '';
    }
  };

  return (
    <div className="results-section">
      <div className="results-header">
        <h2>Your Results</h2>
      </div>

      <div className="results-layout">
        {/* Left side - Answer and Audio */}
        <div className="results-left">
          <div className="answer-section">
            <h3>Your Answer: <span className="ai-label">(AI Detection)</span></h3>
            
            {/* Recognized text with color coding */}
            <div className="recognized-text">
              {results.words.map((word, index) => (
                <span
                  key={index}
                  className={`word ${getWordClassName(word.errorType)}`}
                  title={`Score: ${Math.round(word.accuracyScore)}`}
                >
                  {word.word}{' '}
                </span>
              ))}
            </div>

            {/* Audio Player */}
            {audioUrl && (
              <div className="audio-player-container">
                <audio controls src={audioUrl}>
                  Your browser does not support the audio element.
                </audio>
              </div>
            )}
          </div>

          {/* Reference Text */}
          <div className="reference-section">
            <h3>Result:</h3>
            <div className="reference-text-box">
              {results.words.map((word, index) => (
                <span
                  key={index}
                  className={`word ${getWordClassName(word.errorType)}`}
                >
                  {word.word}{' '}
                </span>
              ))}
            </div>
            
            {/* Legend */}
            <div className="legend">
              <span className="legend-item">
                <span className="legend-color correct"></span> matched
              </span>
              <span className="legend-item">
                <span className="legend-color missing"></span> missing
              </span>
              <span className="legend-item">
                <span className="legend-color wrong"></span> wrong
              </span>
            </div>
          </div>
        </div>

        {/* Right side - AI Score */}
        <div className="results-right">
          {/* PTE Overall Score */}
          <div className="pte-overall-score-card">
            <div className="pte-score-label">PTE Speaking Score</div>
            <div className="pte-score-value">{results.pteScore || 0}</div>
            <div className="pte-score-range">out of 90</div>
          </div>

          <div className="ai-score-card">
            <div className="score-header">
              <span>Enabling Skills (0-90)</span>
            </div>

            <div className="score-metrics">
              <div className="metric">
                <div className="metric-header">
                  <span>Fluency</span>
                  <span className="metric-score">
                    ({Math.round(results.fluencyScore / 20)} / 5)
                  </span>
                  <span className="metric-percentage">
                    {Math.round(results.fluencyScore * 0.9)}%
                  </span>
                </div>
                <div className="metric-bar">
                  <div
                    className="metric-fill"
                    style={{
                      width: `${results.fluencyScore}%`,
                      backgroundColor: '#4a90e2'
                    }}
                  ></div>
                </div>
              </div>

              <div className="metric">
                <div className="metric-header">
                  <span>Pronunciation</span>
                  <span className="metric-score">
                    ({Math.round(results.accuracyScore / 20)} / 5)
                  </span>
                  <span className="metric-percentage">
                    {Math.round(results.accuracyScore * 0.9)}%
                  </span>
                </div>
                <div className="metric-bar">
                  <div
                    className="metric-fill"
                    style={{
                      width: `${results.accuracyScore}%`,
                      backgroundColor: '#4a90e2'
                    }}
                  ></div>
                </div>
              </div>

              <div className="metric">
                <div className="metric-header">
                  <span>Content</span>
                  <span className="metric-score">
                    ({Math.round(results.completenessScore / 20)} / 6)
                  </span>
                  <span className="metric-percentage">
                    {Math.round(results.completenessScore * 0.9)}%
                  </span>
                </div>
                <div className="metric-bar">
                  <div
                    className="metric-fill"
                    style={{
                      width: `${results.completenessScore}%`,
                      backgroundColor: '#4a90e2'
                    }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="results-actions">
        <button className="try-again-button" onClick={onReset}>
          🔄 Try Another Assessment
        </button>
      </div>
    </div>
  );
}

export default ResultsSection;
