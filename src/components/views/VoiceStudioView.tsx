import React, { useState } from 'react';
import { Download, Loader2, Mic, Plus, Volume2 } from 'lucide-react';
import type { MediaAsset, VideoProject } from '../../../shared/types';
import { api } from '../../api/client';

interface VoiceStudioViewProps {
  activeProject: VideoProject | null;
  geminiConfigured: boolean;
  onVoiceGenerated: (asset: MediaAsset) => void;
  onAttachToProject: (asset: MediaAsset) => void;
}

const VOICES: Array<{ id: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'; label: string }> = [
  { id: 'Kore', label: 'Kore (Female · Balanced Studio)' },
  { id: 'Zephyr', label: 'Zephyr (Female · Bright & Expressive)' },
  { id: 'Puck', label: 'Puck (Male · Energetic Narrator)' },
  { id: 'Charon', label: 'Charon (Male · Deep Documentary)' },
  { id: 'Fenrir', label: 'Fenrir (Male · Authoritative)' },
];

export const VoiceStudioView: React.FC<VoiceStudioViewProps> = ({
  activeProject,
  geminiConfigured,
  onVoiceGenerated,
  onAttachToProject,
}) => {
  const [text, setText] = useState(
    activeProject?.scenes[0]?.narration ||
      'Welcome to FELIXO123 AI Video Studio. Turn your script into clear narration in seconds.'
  );
  const [voiceName, setVoiceName] = useState<'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr'>('Kore');
  const [accent, setAccent] = useState('Nigerian English');
  const [emotion, setEmotion] = useState('Warm, confident & clear');
  const [language, setLanguage] = useState('English');
  const [speed, setSpeed] = useState(1.0);
  const [label, setLabel] = useState('narration_take');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedAsset, setGeneratedAsset] = useState<MediaAsset | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      setError('Enter narration text to synthesize.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.generateVoiceover({
        text: text.trim(),
        voiceName,
        accent,
        emotion,
        speed,
        language,
        label,
      });
      setGeneratedAsset(res.asset);
      onVoiceGenerated(res.asset);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice generation failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 max-w-5xl w-full mx-auto">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Mic className="w-5 h-5 text-blue-400" />
          AI Voice & Narration Studio
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Synthesize studio WAV voiceovers across Nigerian, British, and American English accents and multiple languages, then attach directly to your timeline.
        </p>
      </div>

      {!geminiConfigured && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">
          Gemini API key is not detected on the server. Configure GEMINI_API_KEY in AI Studio Secrets (or local .env) to enable live voice synthesis.
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-7 rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-4"
        >
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-300">Narration Script</label>
              {activeProject && activeProject.scenes.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setText(
                      activeProject.scenes
                        .map((s) => s.narration.trim())
                        .filter(Boolean)
                        .join(' ')
                    )
                  }
                  className="text-[11px] text-blue-400 hover:underline"
                >
                  Load all scene narrations
                </button>
              )}
            </div>
            <textarea
              rows={5}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste or write your narration text..."
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-slate-400 mb-1">Voice Persona</label>
              <select
                value={voiceName}
                onChange={(e) =>
                  setVoiceName(e.target.value as 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr')
                }
                className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
              >
                {VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Accent & Regional Style</label>
              <select
                value={accent}
                onChange={(e) => setAccent(e.target.value)}
                className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
              >
                <option value="Nigerian English">Nigerian English</option>
                <option value="British English">British English</option>
                <option value="American English">American English</option>
                <option value="West African">West African</option>
                <option value="Neutral International">Neutral International</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Language</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
              >
                <option>English</option>
                <option>French</option>
                <option>Spanish</option>
                <option>Portuguese</option>
                <option>Arabic</option>
                <option>Yoruba</option>
                <option>Igbo</option>
                <option>Hausa</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Emotion / Tone</label>
              <input
                value={emotion}
                onChange={(e) => setEmotion(e.target.value)}
                className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs items-center">
            <div>
              <div className="flex justify-between text-slate-400 mb-1">
                <span>Speaking Speed</span>
                <span className="font-mono tabular-nums text-blue-300">{speed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 mb-1">Clip Label</label>
              <input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-xs font-semibold text-white disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Volume2 className="w-4 h-4" />}
            {loading ? 'Synthesizing Narration...' : 'Generate Narration Audio'}
          </button>
        </form>

        <div className="lg:col-span-5 rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-4 self-start">
          <h2 className="text-sm font-semibold text-white">Generated Voiceover Output</h2>

          {!generatedAsset ? (
            <div className="py-10 text-center text-xs text-slate-400 space-y-2 border border-dashed border-[#242c42] rounded-lg p-4">
              <Volume2 className="w-7 h-7 text-slate-600 mx-auto" />
              <p>
                Your synthesized WAV voiceover will appear here for instant playback, download, and timeline attachment.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs font-medium text-white truncate">{generatedAsset.originalName}</div>
              <audio src={generatedAsset.url} controls className="w-full" />

              <div className="flex flex-wrap gap-2">
                <a
                  href={generatedAsset.url}
                  download={generatedAsset.originalName}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#161d2f] hover:bg-[#1e273f] text-xs font-medium text-slate-200"
                >
                  <Download className="w-3.5 h-3.5" /> Download WAV
                </a>

                {activeProject && (
                  <button
                    onClick={() => onAttachToProject(generatedAsset)}
                    className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add to Voiceover Track
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
