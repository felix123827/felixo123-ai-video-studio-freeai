# FELIXO123 AI VIDEO STUDIO 2.0 — Development Track

This branch is the isolated 2.0 development line. The existing default branch and original private repository must remain untouched while this branch is developed.

## Product principles
- Local-first editing and rendering with FFmpeg.
- Designed for an older Windows PC with 8 GB RAM and entry-level graphics.
- AI features are optional and clearly identify when they need a provider API key or internet access.
- No hidden paid usage, automatic subscriptions, or claims of unlimited free cloud generation.
- User projects, uploads, exports, and API credentials stay out of Git commits.
- External video-generation services are offered only through verified, supported integrations; otherwise use transparent import/export workflows.

## 2.0 work sequence
1. **Foundation and safe startup:** keep the existing code baseline; add a Windows launcher that starts from its own folder and reports failures; document supported Node.js versions; keep local secrets, data, generated media, and dependencies out of source control.
2. **Reliability audit:** trace audio from AI voice generation and imported audio through the media library, timeline, project save/load, and final MP4 export. Verify original video audio, voiceover, music, timing, volume, fades, and subtitles. Add checks to prevent silent exports being reported as successful when audio was expected. Verify FFmpeg and provide diagnostics.
3. **Editing experience:** preserve project, media-library, timeline, subtitle, and export workflows. Improve the interface without removing working capabilities. Prefer proxy/low-resolution previews and conservative render defaults for modest hardware.
4. **AI and provider integrations:** keep Gemini scripting and narration optional. Add integrations only when real supported APIs exist. Display provider, verifiable free limits, and possible costs before sending a request. Never expose API keys in frontend code or Git.
5. **Release checks:** run type checks and production builds through GitHub Actions. Verify the complete export pipeline with test media before asking the user to replace the current installation. Deliver one tested 2.0 ZIP and simple Windows installation instructions.

## Current known baseline
- React + TypeScript + Vite frontend; Express + TypeScript server.
- Gemini SDK integration; local project/media storage.
- FFmpeg-based MP4 export.
- Audio mixing code needs end-to-end verification; source inspection alone cannot prove that the exported MP4 contains audible sound.

## Safety rules
- Never commit .env, API keys, node_modules, user projects, uploaded media, or generated exports.
- Do not overwrite the user's existing local Studio folder during development.
- Do not ask the user to run command-line commands for routine development.
- Do not label a build or audio workflow as verified until an automated or manual test has passed.
