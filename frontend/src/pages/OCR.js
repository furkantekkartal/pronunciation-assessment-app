import React, { useState, useRef } from 'react';
import './OCR.css';
import { createWorker } from 'tesseract.js';

function OCR() {
  const [image, setImage] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef(null);

  const handlePaste = async (e) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        const imageUrl = URL.createObjectURL(blob);
        setImage(imageUrl);
        setExtractedText('');
        await processImage(imageUrl);
        break;
      }
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setImage(imageUrl);
      setExtractedText('');
      await processImage(imageUrl);
    }
  };

  const processImage = async (imageUrl) => {
    setIsProcessing(true);
    setProgress(0);

    try {
      const worker = await createWorker('eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setProgress(Math.round(m.progress * 100));
          }
        },
        workerPath: 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/worker.min.js',
        langPath: 'https://tessdata.projectnaptha.com/4.0.0',
        corePath: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5/tesseract-core.wasm.js',
      });
      
      const { data: { text } } = await worker.recognize(imageUrl);
      
      setExtractedText(text || 'No text detected in image.');
      
      await worker.terminate();
    } catch (error) {
      console.error('OCR Error:', error);
      setExtractedText('Error: Unable to extract text from image. Please try again.');
    } finally {
      setIsProcessing(false);
      setProgress(0);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(extractedText);
  };

  const clearAll = () => {
    setImage(null);
    setExtractedText('');
    setProgress(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="ocr-container">
      <div className="ocr-header">
        <h2>📸 Image to Text</h2>
        <p>Paste screenshot or upload image to extract text</p>
      </div>

      <div className="ocr-content">
        {!image ? (
          <div className="upload-area" onPaste={handlePaste} tabIndex={0}>
            <div className="upload-icon">📋</div>
            <h3>Paste Screenshot (Ctrl+V)</h3>
            <p>or</p>
            <button
              className="upload-button"
              onClick={() => fileInputRef.current?.click()}
            >
              📁 Upload Image
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            <p className="hint">Supports: PNG, JPG, JPEG, GIF, BMP</p>
          </div>
        ) : (
          <div className="result-area">
            <div className="image-preview">
              <img src={image} alt="Uploaded" />
              <button className="clear-button" onClick={clearAll}>
                ✕ Clear
              </button>
            </div>

            {isProcessing && (
              <div className="processing">
                <div className="spinner"></div>
                <p>Extracting text... {progress}%</p>
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{ width: `${progress}%` }}
                  ></div>
                </div>
              </div>
            )}

            {extractedText && !isProcessing && (
              <div className="text-result">
                <div className="result-header">
                  <h3>Extracted Text</h3>
                  <button className="copy-button" onClick={copyToClipboard}>
                    📋 Copy Text
                  </button>
                </div>
                <textarea
                  value={extractedText}
                  onChange={(e) => setExtractedText(e.target.value)}
                  rows="15"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default OCR;

