const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const sdk = require('microsoft-cognitiveservices-speech-sdk');
const fs = require('fs');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Configure multer for file uploads
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Pronunciation Assessment API is running' });
});

// Free speaking analysis endpoint (no reference text)
app.post('/api/analyze-speaking', upload.single('audio'), async (req, res) => {
  let audioFilePath = null;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    audioFilePath = req.file.path;

    // Azure Speech Service configuration
    const speechConfig = sdk.SpeechConfig.fromSubscription(
      process.env.AZURE_SPEECH_KEY,
      process.env.AZURE_SPEECH_REGION
    );

    // Set recognition language
    speechConfig.speechRecognitionLanguage = 'en-US';

    // Enable pronunciation assessment without reference text
    const pronunciationConfig = new sdk.PronunciationAssessmentConfig(
      "",  // Empty reference text for free speaking
      sdk.PronunciationAssessmentGradingSystem.HundredMark,
      sdk.PronunciationAssessmentGranularity.Word,
      false
    );
    pronunciationConfig.enableProsodyAssessment = true;

    // Read audio file as buffer
    const audioBuffer = fs.readFileSync(audioFilePath);
    
    // Create audio config from WAV file
    const audioConfig = sdk.AudioConfig.fromWavFileInput(audioBuffer);

    // Create speech recognizer with pronunciation assessment
    const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);
    pronunciationConfig.applyTo(recognizer);

    // Use continuous recognition to capture all speech
    let allTranscripts = [];
    let totalDuration = 0;
    let totalAccuracy = 0;
    let totalFluency = 0;
    let totalProsody = 0;
    let recognitionCount = 0;
    let allWords = [];
    let errorCounts = {
      mispronunciations: 0,
      unexpectedBreaks: 0,
      missingBreaks: 0,
      monotone: 0
    };

    recognizer.recognized = (s, e) => {
      if (e.result.reason === sdk.ResultReason.RecognizedSpeech && e.result.text) {
        allTranscripts.push(e.result.text);
        totalDuration += e.result.duration / 10000000;
        
        // Get pronunciation scores
        try {
          const pronunciationResult = sdk.PronunciationAssessmentResult.fromResult(e.result);
          totalAccuracy += pronunciationResult.accuracyScore || 0;
          totalFluency += pronunciationResult.fluencyScore || 0;
          totalProsody += pronunciationResult.prosodyScore || 0;
          recognitionCount++;

          // Get word details and count errors
          const detailedResult = JSON.parse(e.result.properties.getProperty(
            sdk.PropertyId.SpeechServiceResponse_JsonResult
          ));
          if (detailedResult.NBest && detailedResult.NBest[0] && detailedResult.NBest[0].Words) {
            detailedResult.NBest[0].Words.forEach((word, wordIndex) => {
              if (word.PronunciationAssessment) {
                const accuracyScore = word.PronunciationAssessment.AccuracyScore || 0;
                const errorType = word.PronunciationAssessment.ErrorType || 'None';
                
                allWords.push({
                  word: word.Word,
                  accuracyScore: accuracyScore,
                  errorType: errorType,
                  offset: word.Offset || 0,
                  duration: word.Duration || 0
                });

                // Count error types
                if (errorType === 'Mispronunciation' || accuracyScore < 60) {
                  errorCounts.mispronunciations++;
                }
              }
            });
          }

          // Detect breaks between sentences
          if (allWords.length > 0) {
            allWords[allWords.length - 1].hasBreakAfter = true;
          }

          // Detect monotone (low prosody score)
          if ((pronunciationResult.prosodyScore || 0) < 60) {
            errorCounts.monotone++;
          }

          // Detect breaks based on fluency issues
          if ((pronunciationResult.fluencyScore || 0) < 70) {
            errorCounts.unexpectedBreaks++;
          }

        } catch (err) {
          console.error('Error parsing pronunciation:', err);
        }
      }
    };

    // Perform continuous recognition
    await new Promise((resolve, reject) => {
      recognizer.sessionStopped = (s, e) => {
        recognizer.stopContinuousRecognitionAsync();
        recognizer.close();
        resolve();
      };

      recognizer.canceled = (s, e) => {
        recognizer.stopContinuousRecognitionAsync();
        recognizer.close();
        if (e.reason === sdk.CancellationReason.Error) {
          reject(new Error(e.errorDetails));
        } else {
          resolve();
        }
      };

      recognizer.startContinuousRecognitionAsync(
        () => {
          // Recognition started successfully
        },
        (error) => {
          recognizer.close();
          reject(error);
        }
      );
    });

    // Combine all transcripts
    const transcribedText = allTranscripts.join(' ');
    
    if (transcribedText.length === 0) {
      return res.status(400).json({
        error: 'No speech could be recognized',
        details: 'Please speak clearly and try again'
      });
    }

    const wordCount = transcribedText.split(' ').filter(w => w.length > 0).length;
    const duration = Math.round(totalDuration);
    
    // Calculate average scores (0-100 scale from Azure)
    const accuracyScore = recognitionCount > 0 ? Math.round(totalAccuracy / recognitionCount) : 0;
    const fluencyScore = recognitionCount > 0 ? Math.round(totalFluency / recognitionCount) : 0;
    const prosodyScore = recognitionCount > 0 ? Math.round(totalProsody / recognitionCount) : 0;
    
    // Convert to PTE 0-90 scale
    const pronunciationScore90 = Math.round(accuracyScore * 0.9);
    const fluencyScore90 = Math.round(fluencyScore * 0.9);
    
    // Calculate content score based on word count and complexity
    // PTE content scoring: word count, relevance, vocabulary
    let contentScore = 0;
    if (wordCount >= 35) {
      contentScore = 90; // Full points for good length
    } else if (wordCount >= 25) {
      contentScore = 70;
    } else if (wordCount >= 15) {
      contentScore = 50;
    } else if (wordCount >= 10) {
      contentScore = 30;
    } else {
      contentScore = 10;
    }
    
    // Adjust content score based on fluency (fewer breaks = better content delivery)
    const fluencyPenalty = errorCounts.unexpectedBreaks * 2;
    contentScore = Math.max(0, contentScore - fluencyPenalty);
    
    // Calculate overall PTE score (average of 3 enabling skills)
    const pteScore = Math.round((contentScore + pronunciationScore90 + fluencyScore90) / 3);

    const response = {
      transcribedText: transcribedText,
      wordCount: wordCount,
      duration: duration,
      // PTE scores (0-90 scale)
      pteScore: pteScore,
      contentScore: contentScore,
      pronunciationScore: pronunciationScore90,
      fluencyScore: fluencyScore90,
      // Original Azure scores (0-100 scale) for reference
      accuracyScore: accuracyScore,
      prosodyScore: prosodyScore,
      words: allWords,
      errors: errorCounts
    };

    res.json(response);
  } catch (error) {
    console.error('Error during speech analysis:', error);
    res.status(500).json({
      error: 'Internal server error during speech analysis',
      details: error.message
    });
  } finally {
    // Clean up uploaded file
    if (audioFilePath && fs.existsSync(audioFilePath)) {
      fs.unlinkSync(audioFilePath);
    }
  }
});

// Pronunciation assessment endpoint
app.post('/api/assess-pronunciation', upload.single('audio'), async (req, res) => {
  let audioFilePath = null;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    audioFilePath = req.file.path;
    const referenceText = req.body.referenceText || '';

    if (!referenceText) {
      return res.status(400).json({ error: 'Reference text is required' });
    }

    // Azure Speech Service configuration
    const speechConfig = sdk.SpeechConfig.fromSubscription(
      process.env.AZURE_SPEECH_KEY,
      process.env.AZURE_SPEECH_REGION
    );

    // Set recognition language
    speechConfig.speechRecognitionLanguage = 'en-US';

    // Configure pronunciation assessment
    const pronunciationAssessmentConfig = new sdk.PronunciationAssessmentConfig(
      referenceText,
      sdk.PronunciationAssessmentGradingSystem.HundredMark,
      sdk.PronunciationAssessmentGranularity.Phoneme,
      true // Enable miscue calculation
    );

    pronunciationAssessmentConfig.enableProsodyAssessment = true;

    // Read audio file as buffer
    const audioBuffer = fs.readFileSync(audioFilePath);
    
    // Create audio config from WAV file
    // The frontend now sends proper WAV format (16kHz, 16-bit, mono PCM)
    const audioConfig = sdk.AudioConfig.fromWavFileInput(audioBuffer);

    // Create speech recognizer
    const recognizer = new sdk.SpeechRecognizer(speechConfig, audioConfig);

    // Apply pronunciation assessment config
    pronunciationAssessmentConfig.applyTo(recognizer);

    // Perform recognition
    const result = await new Promise((resolve, reject) => {
      recognizer.recognizeOnceAsync(
        (result) => {
          recognizer.close();
          resolve(result);
        },
        (error) => {
          recognizer.close();
          reject(error);
        }
      );
    });

    // Check if recognition was successful
    if (result.reason === sdk.ResultReason.RecognizedSpeech) {
      const pronunciationResult = sdk.PronunciationAssessmentResult.fromResult(result);

      // Parse detailed results
      const detailedResult = JSON.parse(result.properties.getProperty(
        sdk.PropertyId.SpeechServiceResponse_JsonResult
      ));

      // Convert to PTE 0-90 scale
      const overallScore = Math.round(pronunciationResult.pronunciationScore || 0);
      const accuracyScore = Math.round(pronunciationResult.accuracyScore || 0);
      const fluencyScore = Math.round(pronunciationResult.fluencyScore || 0);
      const completenessScore = Math.round(pronunciationResult.completenessScore || 0);
      const prosodyScore = Math.round(pronunciationResult.prosodyScore || 0);
      
      // PTE Read Aloud scoring: Content + Pronunciation + Oral Fluency
      const pronunciationScore90 = Math.round(accuracyScore * 0.9);
      const fluencyScore90 = Math.round(fluencyScore * 0.9);
      
      // Content score based on completeness (how much of the text was read)
      const contentScore = Math.round(completenessScore * 0.9);
      
      // Overall PTE score (average of 3 enabling skills)
      const pteScore = Math.round((contentScore + pronunciationScore90 + fluencyScore90) / 3);

      // Format the response
      const response = {
        recognizedText: result.text,
        referenceText: referenceText,
        // PTE scores (0-90 scale)
        pteScore: pteScore,
        contentScore: contentScore,
        pronunciationScore: pronunciationScore90,
        fluencyScore: fluencyScore90,
        // Original Azure scores (0-100 scale) for reference
        overallScore: overallScore,
        accuracyScore: accuracyScore,
        completenessScore: completenessScore,
        prosodyScore: prosodyScore,
        words: detailedResult.NBest[0].Words.map(word => ({
          word: word.Word,
          accuracyScore: word.PronunciationAssessment.AccuracyScore,
          errorType: word.PronunciationAssessment.ErrorType,
          phonemes: word.Phonemes || []
        })),
        detailedResult: detailedResult
      };

      res.json(response);
    } else if (result.reason === sdk.ResultReason.NoMatch) {
      res.status(400).json({
        error: 'No speech could be recognized',
        details: result.errorDetails
      });
    } else {
      res.status(500).json({
        error: 'Speech recognition failed',
        details: result.errorDetails
      });
    }
  } catch (error) {
    console.error('Error during pronunciation assessment:', error);
    res.status(500).json({
      error: 'Internal server error during pronunciation assessment',
      details: error.message
    });
  } finally {
    // Clean up uploaded file
    if (audioFilePath && fs.existsSync(audioFilePath)) {
      fs.unlinkSync(audioFilePath);
    }
  }
});

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log('Azure Speech Service configured:');
  console.log(`- Region: ${process.env.AZURE_SPEECH_REGION || 'NOT SET'}`);
  console.log(`- Key: ${process.env.AZURE_SPEECH_KEY ? '***' + process.env.AZURE_SPEECH_KEY.slice(-4) : 'NOT SET'}`);
});

