import React, { useState, useRef } from 'react';
import './App.css';
import RecordingSection from './components/RecordingSection';
import ResultsSection from './components/ResultsSection';
import OCR from './pages/OCR';
import axios from 'axios';
import { AudioRecorder } from './utils/audioRecorder';

function App() {
  const [currentPage, setCurrentPage] = useState('pronunciation');
  const [referenceText, setReferenceText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [audioBlob, setAudioBlob] = useState(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState(null);

  const audioRecorderRef = useRef(null);

  const sampleTexts = [
    "Hello, how are you today?",
    "The quick brown fox jumps over the lazy dog.",
    "I love learning new languages every day.",
    "Practice makes perfect.",
    "Communication is the key to success."
  ];

  const startRecording = async () => {
    try {
      setError(null);
      setResults(null);
      setAudioBlob(null);

      // Create new audio recorder instance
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
      // Create URL for audio playback
      const audioUrl = URL.createObjectURL(wavBlob);
      setRecordedAudioUrl(audioUrl);
      setIsRecording(false);
      audioRecorderRef.current = null;
    }
  };

  const assessPronunciation = async () => {
    if (!audioBlob || !referenceText.trim()) {
      setError('Please record audio and provide reference text.');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('audio', audioBlob, 'recording.wav');
      formData.append('referenceText', referenceText);

      const response = await axios.post('/api/assess-pronunciation', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setResults(response.data);
    } catch (err) {
      console.error('Error assessing pronunciation:', err);
      setError(
        err.response?.data?.error || 
        'Failed to assess pronunciation. Please try again.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const resetAssessment = () => {
    setResults(null);
    setAudioBlob(null);
    setRecordedAudioUrl(null);
    setError(null);
  };

  return (
    <div className="App">
      <div className="container">
        <header className="header">
          <h1>🎤 AI Learning Tools</h1>
          <p>Pronunciation assessment & Image to text</p>
          <div className="nav-tabs">
            <button
              className={`nav-tab ${currentPage === 'pronunciation' ? 'active' : ''}`}
              onClick={() => setCurrentPage('pronunciation')}
            >
              🎤 Pronunciation
            </button>
            <button
              className={`nav-tab ${currentPage === 'ocr' ? 'active' : ''}`}
              onClick={() => setCurrentPage('ocr')}
            >
              📸 Image to Text
            </button>
          </div>
        </header>

        <div className="main-content">
          {currentPage === 'ocr' ? (
            <OCR />
          ) : (
            <>
          
          {!results ? (
            <>
              <div className="input-section">
                <label htmlFor="referenceText">
                  <strong>Enter text to practice:</strong>
                </label>
                <textarea
                  id="referenceText"
                  value={referenceText}
                  onChange={(e) => setReferenceText(e.target.value)}
                  placeholder="Type or select a sample text below..."
                  rows="4"
                  disabled={isRecording || isProcessing}
                />
                
                <div className="sample-texts">
                  <p><strong>Sample texts:</strong></p>
                  <div className="sample-buttons">
                    {sampleTexts.map((text, index) => (
                      <button
                        key={index}
                        onClick={() => setReferenceText(text)}
                        className="sample-button"
                        disabled={isRecording || isProcessing}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <RecordingSection
                isRecording={isRecording}
                isProcessing={isProcessing}
                audioBlob={audioBlob}
                onStartRecording={startRecording}
                onStopRecording={stopRecording}
                onAssess={assessPronunciation}
                referenceText={referenceText}
              />

              {error && (
                <div className="error-message">
                  <strong>Error:</strong> {error}
                </div>
              )}
            </>
          ) : (
            <ResultsSection
              results={results}
              audioUrl={recordedAudioUrl}
              onReset={resetAssessment}
            />
          )}
            </>
          )}
        </div>

        <footer className="footer">
          <p>Powered by Azure AI & Tesseract.js</p>
        </footer>
      </div>
    </div>
  );
}

export default App;

