import React from 'react';
import './ResultsSection.css';

function ResultsSection({ results, onReset }) {
  const getScoreColor = (score) => {
    if (score >= 80) return '#4caf50';
    if (score >= 60) return '#ff9800';
    return '#f44336';
  };

  const getScoreLabel = (score) => {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs Improvement';
  };

  const getErrorTypeLabel = (errorType) => {
    switch (errorType) {
      case 'None':
        return '✓ Correct';
      case 'Omission':
        return '⊘ Omitted';
      case 'Insertion':
        return '+ Inserted';
      case 'Mispronunciation':
        return '✗ Mispronounced';
      default:
        return errorType;
    }
  };

  return (
    <div className="results-section">
      <div className="results-header">
        <h2>📊 Pronunciation Assessment Results</h2>
      </div>

      {/* Overall Scores */}
      <div className="overall-scores">
        <div className="score-card main-score">
          <div className="score-label">Overall Score</div>
          <div 
            className="score-value large"
            style={{ color: getScoreColor(results.pronunciationScore) }}
          >
            {Math.round(results.pronunciationScore)}
          </div>
          <div className="score-rating">
            {getScoreLabel(results.pronunciationScore)}
          </div>
        </div>

        <div className="score-grid">
          <div className="score-card">
            <div className="score-label">Accuracy</div>
            <div 
              className="score-value"
              style={{ color: getScoreColor(results.accuracyScore) }}
            >
              {Math.round(results.accuracyScore)}
            </div>
            <div className="score-bar">
              <div 
                className="score-fill"
                style={{ 
                  width: `${results.accuracyScore}%`,
                  backgroundColor: getScoreColor(results.accuracyScore)
                }}
              ></div>
            </div>
          </div>

          <div className="score-card">
            <div className="score-label">Fluency</div>
            <div 
              className="score-value"
              style={{ color: getScoreColor(results.fluencyScore) }}
            >
              {Math.round(results.fluencyScore)}
            </div>
            <div className="score-bar">
              <div 
                className="score-fill"
                style={{ 
                  width: `${results.fluencyScore}%`,
                  backgroundColor: getScoreColor(results.fluencyScore)
                }}
              ></div>
            </div>
          </div>

          <div className="score-card">
            <div className="score-label">Completeness</div>
            <div 
              className="score-value"
              style={{ color: getScoreColor(results.completenessScore) }}
            >
              {Math.round(results.completenessScore)}
            </div>
            <div className="score-bar">
              <div 
                className="score-fill"
                style={{ 
                  width: `${results.completenessScore}%`,
                  backgroundColor: getScoreColor(results.completenessScore)
                }}
              ></div>
            </div>
          </div>

          {results.prosodyScore !== null && (
            <div className="score-card">
              <div className="score-label">Prosody</div>
              <div 
                className="score-value"
                style={{ color: getScoreColor(results.prosodyScore) }}
              >
                {Math.round(results.prosodyScore)}
              </div>
              <div className="score-bar">
                <div 
                  className="score-fill"
                  style={{ 
                    width: `${results.prosodyScore}%`,
                    backgroundColor: getScoreColor(results.prosodyScore)
                  }}
                ></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Text Comparison */}
      <div className="text-comparison">
        <div className="comparison-section">
          <h3>Reference Text</h3>
          <p className="reference-text">{results.referenceText}</p>
        </div>
        <div className="comparison-section">
          <h3>Your Speech</h3>
          <p className="recognized-text">{results.recognizedText}</p>
        </div>
      </div>

      {/* Word-by-Word Analysis */}
      <div className="word-analysis">
        <h3>Word-by-Word Analysis</h3>
        <div className="words-container">
          {results.words.map((word, index) => (
            <div 
              key={index}
              className="word-card"
              style={{ borderColor: getScoreColor(word.accuracyScore) }}
            >
              <div className="word-text">{word.word}</div>
              <div 
                className="word-score"
                style={{ color: getScoreColor(word.accuracyScore) }}
              >
                {Math.round(word.accuracyScore)}
              </div>
              <div className="word-status">
                {getErrorTypeLabel(word.errorType)}
              </div>
            </div>
          ))}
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

