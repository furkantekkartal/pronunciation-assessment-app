import React, { useState, useRef, useEffect } from 'react';
import './Speaking.css';
import { AudioRecorder } from '../utils/audioRecorder';
import { describeImagePrompts } from '../data/ptePrompts';
import axios from 'axios';

function Speaking() {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [currentPrompt, setCurrentPrompt] = useState(null);
  const [preparationTime, setPreparationTime] = useState(25);
  const [isPrep, setIsPrep] = useState(false);

  const audioRecorderRef = useRef(null);

  useEffect(() => {
    // Load random prompt on mount
    const randomPrompt = describeImagePrompts[Math.floor(Math.random() * describeImagePrompts.length)];
    setCurrentPrompt(randomPrompt);
  }, []);

  useEffect(() => {
    let timer;
    if (isPrep && preparationTime > 0) {
      timer = setTimeout(() => setPreparationTime(preparationTime - 1), 1000);
    } else if (isPrep && preparationTime === 0) {
      setIsPrep(false);
      startRecording();
    }
    return () => clearTimeout(timer);
  }, [isPrep, preparationTime]);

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
    // Load new prompt
    const randomPrompt = describeImagePrompts[Math.floor(Math.random() * describeImagePrompts.length)];
    setCurrentPrompt(randomPrompt);
  };

  const startPreparation = () => {
    setPreparationTime(25);
    setIsPrep(true);
  };

  return (
    <div className="speaking-container">
      <div className="speaking-header">
        <h2>🗣️ Describe Image (PTE Speaking)</h2>
        <p>Practice PTE Academic speaking with AI assessment</p>
      </div>

      {/* PTE Prompt */}
      {currentPrompt && !results && (
        <div className="pte-prompt-box">
          <h3>{currentPrompt.topic}</h3>
          <p>{currentPrompt.description}</p>
          {isPrep && (
            <div className="prep-timer">
              Preparation time: <strong>{preparationTime}s</strong>
            </div>
          )}
        </div>
      )}

      <div className="speaking-content">
        <div className="recording-area">
          {!isRecording && !audioBlob && !isPrep && (
            <button className="speak-button" onClick={startPreparation}>
              <span className="mic-icon">📝</span>
              Begin (25s prep)
            </button>
          )}

          {isPrep && (
            <div className="prep-message">
              <div className="prep-icon">⏳</div>
              <p>Prepare your response...</p>
              <div className="prep-timer-large">{preparationTime}s</div>
            </div>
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
                  {wordObj.hasBreakAfter && <span className="pause-box">[ ]</span>}
                </React.Fragment>
              ))}
            </div>

            {/* PTE Overall Score */}
            <div className="pte-overall-score">
              <div className="pte-score-label">PTE Speaking Score</div>
              <div className="pte-score-value">{results.pteScore || 0}</div>
              <div className="pte-score-range">out of 90</div>
            </div>

            {/* Pronunciation Scores - PTE Style */}
            <div className="scores-section">
              <h4>Enabling Skills (0-90)</h4>
              <div className="score-breakdown">
                <div className="score-item">
                  <div className="score-label">
                    <span>📝 Content</span>
                    <span className="score-value">{results.contentScore || 0} / 90</span>
                  </div>
                  <div className="score-bar">
                    <div 
                      className="score-bar-fill"
                      style={{ width: `${(results.contentScore || 0) * 100 / 90}%`, backgroundColor: '#4a90e2' }}
                    ></div>
                  </div>
                </div>

                <div className="score-item">
                  <div className="score-label">
                    <span>🗣️ Pronunciation</span>
                    <span className="score-value">{results.pronunciationScore} / 90</span>
                  </div>
                  <div className="score-bar">
                    <div 
                      className="score-bar-fill"
                      style={{ width: `${results.pronunciationScore * 100 / 90}%`, backgroundColor: '#4a90e2' }}
                    ></div>
                  </div>
                </div>

                <div className="score-item">
                  <div className="score-label">
                    <span>⚡ Oral Fluency</span>
                    <span className="score-value">{results.fluencyScore} / 90</span>
                  </div>
                  <div className="score-bar">
                    <div 
                      className="score-bar-fill"
                      style={{ width: `${results.fluencyScore * 100 / 90}%`, backgroundColor: '#4a90e2' }}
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

