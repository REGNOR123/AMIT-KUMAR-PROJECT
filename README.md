# Text to Speech Personas (Expo + Azure Speech)

Build an Android text-to-speech app with Expo Go that uses Microsoft Azure Speech to generate audio from predefined personas and lets users download the MP3.

## Features
- Predefined Azure Neural voices (personas) with descriptions.
- Generate audio from text using the Microsoft Speech API.
- Preview and download/share the resulting MP3 file.

## Requirements
- Node.js + npm
- Expo Go app installed on your Android device
- Azure Speech resource (API key + region)

## Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Add your Azure Speech credentials in `app.json`:
   ```json
   "extra": {
     "azureSpeechKey": "YOUR_AZURE_SPEECH_KEY",
     "azureSpeechRegion": "YOUR_AZURE_REGION"
   }
   ```
3. Start the Expo dev server:
   ```bash
   npm start
   ```
4. Scan the QR code with Expo Go to launch the app.

## Testing the app
### Expo Go on Android (recommended)
1. Install Expo Go from the Google Play Store.
2. Run the dev server:
   ```bash
   npm start
   ```
3. Scan the QR code with Expo Go.
4. Paste some text, choose a persona, and tap **Generate audio**.
5. Tap **Play** to preview or **Download** to share/save the MP3.

### Android emulator (optional)
1. Install Android Studio + an emulator image.
2. Start the emulator.
3. Run:
   ```bash
   npm run android
   ```

## Notes
- Azure TTS output format is set to `audio-16khz-32kbitrate-mono-mp3`.
- Use the **Download** button to share/save the MP3 after generation.
