import React, { useState, useRef } from 'react';
import './Speaking.css';
import { AudioRecorder } from '../utils/audioRecorder';
import axios from 'axios';

function Speaking() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const audioRecorderRef = useRef(null);

  const startRecording = async () => {
    try {
      setError(null);
      setResults(null);
      setAudioBlob(null);
      setAudioUrl(null);

      audioRecorderRef.current = new AudioRecorder();
      await audioRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      setError('Unable to access microphone. Please ensure microphone permissions are granted.');
      audioRecorderRef.current = null;
    }
  };

  const stopRecording = () => {
    if (audioRecorderRef.current && isRecording) {
      const wavBlob = audioRecorderRef.current.stop();
      setAudioBlob(wavBlob);
      const url = URL.createObjectURL(wavBlob);
      setAudioUrl(url);
      setIsRecording(false);
      audioRecorderRef.current = null;
    }
  };

  const analyzeSpeech = async () => {
    if (!audioBlob) {
      setError('Please record audio first.');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.wav');

      const response = await axios.post('/api/analyze-speaking', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setResults(response.data);
    } catch (err) {
      console.error('Error analyzing speech:', err);
      setError(
        err.response?.data?.error || 
        'Failed to analyze speech. Please try again.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const reset = () => {
    setResults(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setError(null);
  };

  return (
    <div className="speaking-container">
      <div className="speaking-header">
        <h2>🗣️ Free Speaking Practice</h2>
        <p>Speak freely and get AI feedback on your fluency and pronunciation</p>
      </div>

      <div className="speaking-content">
        <div className="recording-area">
          {!isRecording && !audioBlob && (
            <button className="speak-button" onClick={startRecording}>
              <span className="mic-icon">🎤</span>
              Start Speaking
            </button>
          )}

          {isRecording && (
            <button className="speak-button recording" onClick={stopRecording}>
              <span className="recording-pulse"></span>
              Stop Recording
            </button>
          )}

          {audioBlob && !isRecording && (
            <div className="recorded-section">
              <div className="audio-ready-icon">✓</div>
              <p>Recording ready!</p>
              
              {audioUrl && (
                <audio controls src={audioUrl} className="audio-player">
                  Your browser does not support the audio element.
                </audio>
              )}

              <div className="action-buttons">
                <button
                  className="analyze-button"
                  onClick={analyzeSpeech}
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
                      Analyze My Speech
                    </>
                  )}
                </button>
                <button className="retry-button" onClick={reset}>
                  🔄 Record Again
                </button>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="error-message">
            <strong>Error:</strong> {error}
          </div>
        )}

        {results && (
          <div className="results-area">
            <h3>Your Answer: <span className="ai-label">(AI Detection)</span></h3>
            <div className="recognized-text-box">
              {results.words && results.words.map((wordObj, index) => (
                <React.Fragment key={index}>
                  {index > 0 && index % 10 === 0 && <span className="break-indicator">📄</span>}
                  <span 
                    className={`word ${
                      wordObj.errorType === 'Mispronunciation' || wordObj.accuracyScore < 60 ? 'word-mispronounced' : 
                      wordObj.accuracyScore >= 80 ? 'word-correct' : 
                      'word-warning'
                    }`}
                    title={`Score: ${Math.round(wordObj.accuracyScore)}`}
                  >
                    {wordObj.word}
                  </span>{' '}
                </React.Fragment>
              ))}
            </div>

            {/* Pronunciation Scores */}
            <div className="scores-section">
              <div className="score-card-large">
                <h4>Pronunciation Score</h4>
                <div className="score-circle">
                  <div className="score-number">{results.pronunciationScore}</div>
                </div>
              </div>

              <div className="score-breakdown">
                <div className="score-item">
                  <div className="score-label">
                    <span>Accuracy</span>
                    <span className="score-value">{results.accuracyScore} / 100</span>
                  </div>
                  <div className="score-bar">
                    <div 
                      className="score-bar-fill"
                      style={{ width: `${results.accuracyScore}%`, backgroundColor: '#4a90e2' }}
                    ></div>
                  </div>
                </div>

                <div className="score-item">
                  <div className="score-label">
                    <span>Fluency</span>
                    <span className="score-value">{results.fluencyScore} / 100</span>
                  </div>
                  <div className="score-bar">
                    <div 
                      className="score-bar-fill"
                      style={{ width: `${results.fluencyScore}%`, backgroundColor: '#4a90e2' }}
                    ></div>
                  </div>
                </div>

                <div className="score-item">
                  <div className="score-label">
                    <span>Prosody</span>
                    <span className="score-value">{results.prosodyScore} / 100</span>
                  </div>
                  <div className="score-bar">
                    <div 
                      className="score-bar-fill"
                      style={{ width: `${results.prosodyScore}%`, backgroundColor: '#4a90e2' }}
                    ></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Error Summary */}
            {results.errors && (
              <div className="errors-section">
                <h4>Errors</h4>
                <div className="error-grid">
                  <div className="error-item">
                    <div className="error-badge yellow">{results.errors.mispronunciations}</div>
                    <span className="error-label">Mispronunciations</span>
                  </div>
                  <div className="error-item">
                    <div className="error-badge blue">{results.errors.unexpectedBreaks}</div>
                    <span className="error-label">Unexpected break</span>
                  </div>
                  <div className="error-item">
                    <div className="error-badge gray">{results.errors.missingBreaks}</div>
                    <span className="error-label">Missing break</span>
                  </div>
                  <div className="error-item">
                    <div className="error-badge purple">{results.errors.monotone}</div>
                    <span className="error-label">Monotone</span>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Stats */}
            <div className="stats-row">
              <div className="stat-item">
                <span className="stat-icon">📈</span>
                <span className="stat-label">Words:</span>
                <span className="stat-value">{results.wordCount}</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">⏱️</span>
                <span className="stat-label">Duration:</span>
                <span className="stat-value">{results.duration}s</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Speaking;

