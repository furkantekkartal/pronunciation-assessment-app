# 🎤 PTE Academic Practice App

Practice for PTE Academic Speaking test with AI-powered assessment + OCR tool.

## Quick Setup

### 1. Get Azure Key (2 minutes)
1. Go to https://portal.azure.com
2. Create "Speech Service" 
3. Copy your **KEY** and **REGION**

### 2. Install (2 minutes)
```bash
cd pronunciation-assessment-app

# Install backend
cd backend
npm install

# Install frontend
cd ../frontend
npm install
```

### 3. Configure (1 minute)
Create file: `backend/.env`
```
AZURE_SPEECH_KEY=your_key_here
AZURE_SPEECH_REGION=your_region_here
PORT=5000
```

### 4. Run
**Windows:** Double-click `START_APP.bat`

**Mac/Linux:** 
```bash
chmod +x START_APP.sh
./START_APP.sh
```

**Or manually:**
```bash
# Terminal 1
cd backend
npm start

# Terminal 2
cd frontend
npm start
```

App opens at: http://localhost:3000

## How to Use

### Pronunciation Assessment
1. Click "🎤 Pronunciation" tab
2. Enter or select text
3. Click "Start Recording" 🎤
4. Speak the text
5. Click "Stop Recording"
6. Click "Assess Pronunciation"
7. View your results!

### Image to Text (OCR)
1. Click "📸 Image to Text" tab
2. **Paste screenshot**: Press Ctrl+V (or Cmd+V on Mac)
3. **Or upload image**: Click "Upload Image" button
4. Wait for text extraction
5. Copy extracted text to clipboard

## Troubleshooting

**Microphone not working?**
- Click 🎤 icon in browser address bar
- Allow microphone access

**Azure error?**
- Check `backend/.env` has correct KEY and REGION
- No quotes, no spaces around =

**Port already in use?**
- Change `PORT=5001` in backend/.env
- Change `"proxy": "http://localhost:5001"` in frontend/package.json

---

**That's it! Start practicing your pronunciation! 🎉**
