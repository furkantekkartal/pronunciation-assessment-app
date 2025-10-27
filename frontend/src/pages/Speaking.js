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
            <h3>What You Said:</h3>
            <div className="transcribed-text">
              {results.transcribedText}
            </div>

            <div className="metrics-grid">
              <div className="metric-card">
                <div className="metric-icon">📈</div>
                <div className="metric-label">Words Spoken</div>
                <div className="metric-value">{results.wordCount}</div>
              </div>

              <div className="metric-card">
                <div className="metric-icon">⏱️</div>
                <div className="metric-label">Duration</div>
                <div className="metric-value">{results.duration}s</div>
              </div>

              <div className="metric-card">
                <div className="metric-icon">🎯</div>
                <div className="metric-label">Confidence</div>
                <div className="metric-value">{results.confidence}%</div>
              </div>
            </div>

            <div className="feedback-section">
              <h4>💡 Tips:</h4>
              <ul>
                <li>Speak clearly and at a natural pace</li>
                <li>Try to speak for at least 10-15 seconds</li>
                <li>Practice regularly to improve fluency</li>
              </ul>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Speaking;

