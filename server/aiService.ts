import fs from 'node:fs/promises';
import { Type } from '@google/genai';
import { z } from 'zod';
import { getGeminiClient } from './geminiClient.ts';
import { getMediaById, registerBufferMedia } from './mediaService.ts';
import type { MediaAsset, ScriptDocument, SubtitleCue } from '../shared/types.ts';

const scriptDraftSchema = z.object({
  title: z.string().min(1),
  openingHook: z.string().min(1),
  completeNarration: z.string().min(1),
  closingCta: z.string().min(1),
  scenes: z
    .array(
      z.object({
        sceneNumber: z.number().int().min(1),
        title: z.string().min(1),
        narration: z.string(),
        visualDescription: z.string().min(1),
        visualInstructions: z.string().min(1),
        voiceoverText: z.string(),
        durationSec: z.number().min(2).max(120),
        transition: z.enum(['none', 'fade', 'crossfade', 'slide']),
      })
    )
    .min(1),
});

function stripJsonFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}

export async function generateAiScript(input: {
  topic: string;
  targetAudience: string;
  targetDurationSec: number;
  tone: string;
  language: string;
  format: string;
  platform: string;
}): Promise<ScriptDocument> {
  const ai = getGeminiClient();
  const targetScenes = Math.max(3, Math.min(12, Math.round(input.targetDurationSec / 6)));

  const prompt = `
You are an expert video scriptwriter and storyboard director.
Create a complete, production-ready video script and scene-by-scene storyboard:
- Topic: ${input.topic}
- Target Audience: ${input.targetAudience}
- Target Duration: ~${input.targetDurationSec} seconds across roughly ${targetScenes} scenes (scene durations should sum close to ${input.targetDurationSec}s)
- Tone: ${input.tone}
- Language: ${input.language}
- Format: ${input.format}
- Target Platform: ${input.platform}

Ensure every scene includes concrete visualDescription, camera/lighting/overlay visualInstructions, spoken narration, clean voiceoverText, realistic durationSec (at least 3s), and transition.
  `.trim();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          openingHook: { type: Type.STRING },
          completeNarration: { type: Type.STRING },
          closingCta: { type: Type.STRING },
          scenes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sceneNumber: { type: Type.INTEGER },
                title: { type: Type.STRING },
                narration: { type: Type.STRING },
                visualDescription: { type: Type.STRING },
                visualInstructions: { type: Type.STRING },
                voiceoverText: { type: Type.STRING },
                durationSec: { type: Type.NUMBER },
                transition: { type: Type.STRING, enum: ['none', 'fade', 'crossfade', 'slide'] },
              },
              required: [
                'sceneNumber',
                'title',
                'narration',
                'visualDescription',
                'visualInstructions',
                'voiceoverText',
                'durationSec',
                'transition',
              ],
            },
          },
        },
        required: ['title', 'openingHook', 'completeNarration', 'closingCta', 'scenes'],
      },
    },
  });

  const text = stripJsonFences(response.text || '');
  if (!text) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }

  const parsed = scriptDraftSchema.parse(JSON.parse(text));
  return {
    ...input,
    ...parsed,
    generatedAt: new Date().toISOString(),
  };
}

export async function regenerateScriptSection(input: {
  script: ScriptDocument;
  section: 'title' | 'openingHook' | 'completeNarration' | 'closingCta' | 'scene';
  sceneNumber?: number;
  instruction?: string;
}): Promise<{ updatedText?: string; updatedScene?: ScriptDocument['scenes'][number] }> {
  const ai = getGeminiClient();

  if (input.section === 'scene') {
    const existingScene = input.script.scenes.find((s) => s.sceneNumber === input.sceneNumber);
    if (!existingScene) {
      throw new Error('Scene not found in script');
    }

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Regenerate scene #${existingScene.sceneNumber} for video "${input.script.title}" (${input.script.tone} tone, ${input.script.language}).
Current scene: ${JSON.stringify(existingScene)}
User instruction: ${input.instruction || 'Improve visual clarity, pacing, and narration impact.'}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sceneNumber: { type: Type.INTEGER },
            title: { type: Type.STRING },
            narration: { type: Type.STRING },
            visualDescription: { type: Type.STRING },
            visualInstructions: { type: Type.STRING },
            voiceoverText: { type: Type.STRING },
            durationSec: { type: Type.NUMBER },
            transition: { type: Type.STRING, enum: ['none', 'fade', 'crossfade', 'slide'] },
          },
          required: [
            'sceneNumber',
            'title',
            'narration',
            'visualDescription',
            'visualInstructions',
            'voiceoverText',
            'durationSec',
            'transition',
          ],
        },
      },
    });

    const parsed = scriptDraftSchema.shape.scenes.element.parse(
      JSON.parse(stripJsonFences(response.text || ''))
    );
    return { updatedScene: parsed };
  }

  const currentVal = String(input.script[input.section] || '');
  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Rewrite ONLY the "${input.section}" section for the video "${input.script.title}" (${input.script.tone} tone, ${input.script.language}).
Current value: "${currentVal}"
Instruction: ${input.instruction || 'Make it sharper, engaging, and natural to read aloud.'}
Return ONLY the rewritten text without surrounding quotes or markdown.`,
  });

  return { updatedText: (response.text || '').trim() };
}
export async function generateVoiceoverAudio(input: {
  text: string;
  voiceName: string;
  accent: string;
  emotion: string;
  speed: number;
  language: string;
  label?: string;
}): Promise<{ asset: MediaAsset }> {
  const ai = getGeminiClient();

  const speedLabel =
    input.speed <= 0.85
      ? 'measured, slower pace'
      : input.speed >= 1.15
      ? 'energetic, brisk pace'
      : 'natural conversational pace';

  const styleDirective = `${input.accent} accent in ${input.language}, ${input.emotion} delivery, ${speedLabel}`;

  const interaction = await ai.interactions.create({
    model: 'gemini-3.8-flash-lite-tts',
    input: [{
      type: 'user_input',
      content: [{
        type: 'text',
        text: input.text,
        annotations: [{
          type: 'speech_metadata',
          style: styleDirective,
        }],
      }],
    }],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        { voice: input.voiceName || 'Kore' },
      ],
    },
  });

  const audioData = interaction.output_audio?.data;

  if (!audioData) {
    throw new Error('Voice studio did not receive audio data from Gemini TTS.');
  }

  const wavBuffer = Buffer.from(audioData, 'base64');

  const safeSlug = (input.label || 'voiceover')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 32);

  const asset = await registerBufferMedia({
    buffer: wavBuffer,
    originalName: `${safeSlug}_${input.voiceName}.wav`,
    mimeType: 'audio/wav',
    kind: 'audio',
    category: 'voiceover',
  });

  return { asset };
}


const subtitleCuesSchema = z.object({
  cues: z
    .array(
      z.object({
        startSec: z.number().min(0),
        endSec: z.number().min(0.2),
        text: z.string().min(1),
      })
    )
    .min(1),
});

export async function transcribeMediaToSubtitles(input: {
  mediaAssetId: string;
  language?: string;
}): Promise<SubtitleCue[]> {
  const found = await getMediaById(input.mediaAssetId);
  if (!found) {
    throw new Error('Media asset not found for transcription');
  }
  if (found.asset.sizeBytes > 20 * 1024 * 1024) {
    throw new Error('Audio/video file exceeds 20 MB inline transcription limit.');
  }

  const ai = getGeminiClient();
  const fileBuffer = await fs.readFile(found.filePath);
  const base64Data = fileBuffer.toString('base64');

  // Step 1: Accurate speech transcription using gemini-3.5-transcribe
  const transcribeRes = await ai.models.generateContent({
    model: 'gemini-3.5-transcribe',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: found.asset.mimeType || 'audio/mp3',
            data: base64Data,
          },
        },
        {
          text: `Transcribe the spoken audio accurately in ${input.language || 'English'} with timestamps where phrases start and end.`,
        },
      ],
    },
  });

  const transcriptText = (transcribeRes.text || '').trim();
  if (!transcriptText) {
    throw new Error('No speech detected in the selected audio file.');
  }

  // Step 2: Structure into clean timed subtitle cues
  const cueRes = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Convert this transcript into crisp, readable video subtitle cues (1-2 short lines each, sequential non-overlapping startSec and endSec in seconds):\n\n${transcriptText}`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          cues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                startSec: { type: Type.NUMBER },
                endSec: { type: Type.NUMBER },
                text: { type: Type.STRING },
              },
              required: ['startSec', 'endSec', 'text'],
            },
          },
        },
        required: ['cues'],
      },
    },
  });

  const parsed = subtitleCuesSchema.parse(JSON.parse(stripJsonFences(cueRes.text || '')));
  return parsed.cues.map((c, idx) => ({
    id: `sub_${Date.now().toString(36)}_${idx}`,
    startSec: Number(c.startSec.toFixed(1)),
    endSec: Number(Math.max(c.startSec + 0.5, c.endSec).toFixed(1)),
    text: c.text.trim(),
  }));
}
