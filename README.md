# FELIXO123 AI VIDEO STUDIO

An original, full-stack AI video creation and multi-track editing studio built with React, TypeScript, Tailwind CSS, Express, Google Gemini SDK (`@google/genai`), and FFmpeg. Designed to run cleanly in a modern browser on an 8GB RAM Windows PC and remain ready for Electron desktop packaging.

## Key Capabilities
- **Project Management**: Create, open, rename, duplicate, delete, 15s autosave, and revision snapshot restore stored in `./data/projects`.
- **Multi-Track Video Editor**: 6-track timeline (Video, Image, Voiceover, Audio/Music, Subtitles, Text & Graphics) with HTML5 synchronized preview, clip trimming, playhead splitting, playback speed (`0.5x–2.0x`), fades, volume, aspect-ratio fit modes, and styled text overlays.
- **AI Scriptwriter & Automatic Storyboard Generator**: Powered by Google Gemini (`gemini-4-hydrogen`), generating editable titles, hooks, full narration, scene visual instructions, voiceover text, and closing CTAs that convert directly into timeline scenes.
- **AI Voice Studio & Automatic Subtitles**: Multi-accent text-to-speech (`gemini-3.8-flash-lite-tts`), audio transcription (`gemini-3.5-transcribe`), word/cue editing, subtitle styling, and downloadable `.srt` files.
- **Media Library**: Local file uploads (MP4, WebM, MOV, PNG, JPG, WEBP, MP3, WAV, M4A) with HTTP Range streaming, search, and filtering.
- **Genuine MP4 Export**: Local FFmpeg rendering (`720p`, `1080p`, `4K`, `24/30/60 fps`, `16:9` / `9:16` / `1:1` / custom) with audio mixing and optional burned-in subtitles.

## Running Locally on Windows
1. Install **Node.js 20 LTS or 22 LTS** (`https://nodejs.org/`) and ensure **FFmpeg** is in your system PATH (optional if using bundled FFmpeg).
2. Copy `.env.example` to `.env` and add your `GEMINI_API_KEY`.
3. Double-click `start-windows.bat` or run:
   ```powershell
   npm install
   npm run dev
   ```
4. Open `http://localhost:3000` in Chrome or Edge.
