import React, { useState } from 'react';
import { Clapperboard, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import type { ScriptDocument, VideoProject } from '../../../shared/types';
import { api } from '../../api/client';

interface ScriptwriterPanelProps {
  project: VideoProject;
  geminiConfigured: boolean;
  onUpdateScript: (script: ScriptDocument) => void;
  onConvertScriptToStoryboard: (script: ScriptDocument) => void;
}

export const ScriptwriterPanel: React.FC<ScriptwriterPanelProps> = ({
  project,
  geminiConfigured,
  onUpdateScript,
  onConvertScriptToStoryboard,
}) => {
  const [topic, setTopic] = useState(project.script?.topic || project.description || '');
  const [targetAudience, setTargetAudience] = useState(
    project.script?.targetAudience || 'Creators & Business Owners'
  );
  const [targetDurationSec, setTargetDurationSec] = useState(
    project.script?.targetDurationSec || 45
  );
  const [tone, setTone] = useState(project.script?.tone || 'Engaging & Clear');
  const [language, setLanguage] = useState(project.script?.language || 'English');
  const [format, setFormat] = useState(project.script?.format || 'Explainer');
  const [platform, setPlatform] = useState(project.script?.platform || 'YouTube');
  const [loading, setLoading] = useState(false);
  const [regenKey, setRegenKey] = useState<string | null>(null);
  const [error, setError] = useState('');

  const script = project.script;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      setError('Enter a video topic first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.generateScript({
        topic: topic.trim(),
        targetAudience,
        targetDurationSec,
        tone,
        language,
        format,
        platform,
      });
      onUpdateScript(res.script);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Script generation failed');
    } finally {
      setLoading(false);
    }
  };

  const regenerateSection = async (
    section: 'title' | 'openingHook' | 'completeNarration' | 'closingCta' | 'scene',
    sceneNumber?: number
  ) => {
    if (!script) return;
    const key = sceneNumber ? `scene_${sceneNumber}` : section;
    setRegenKey(key);
    setError('');
    try {
      const res = await api.regenerateScriptSection({ script, section, sceneNumber });
      if (section === 'scene' && res.updatedScene) {
        onUpdateScript({
          ...script,
          scenes: script.scenes.map((s) =>
            s.sceneNumber === sceneNumber ? res.updatedScene! : s
          ),
        });
      } else if (res.updatedText !== undefined) {
        onUpdateScript({ ...script, [section]: res.updatedText });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Regeneration failed');
    } finally {
      setRegenKey(null);
    }
  };

  return (
    <div className="space-y-4">
      {!geminiConfigured && (
        <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 space-y-1">
          <div className="font-semibold">Gemini Secret Needed</div>
          <p className="text-amber-200/80">
            Configure GEMINI_API_KEY in AI Studio Secrets (or local .env) to generate scripts and storyboards.
          </p>
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-300">
          {error}
        </div>
      )}

      <form onSubmit={handleGenerate} className="space-y-2.5">
        <div>
          <label className="block text-[11px] text-slate-400 mb-1">Video Topic</label>
          <textarea
            rows={2}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., 5 Ways Small Businesses Can Automate Video Ads"
            className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-blue-500 resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Audience</label>
            <input
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Duration (sec)</label>
            <input
              type="number"
              min={10}
              max={600}
              value={targetDurationSec}
              onChange={(e) => setTargetDurationSec(Number(e.target.value) || 45)}
              className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-xs text-white tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Tone</label>
            <input
              value={tone}
              onChange={(e) => setTone(e.target.value)}
              className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Language</label>
            <input
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-xs text-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-xs text-white"
            >
              <option>Explainer</option>
              <option>Tutorial</option>
              <option>Commercial Ad</option>
              <option>Documentary</option>
              <option>Motivational</option>
              <option>Presentation</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Platform</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-xs text-white"
            >
              <option>YouTube</option>
              <option>YouTube Shorts</option>
              <option>TikTok</option>
              <option>Instagram Reels</option>
              <option>Facebook Ads</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-xs font-semibold text-white disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          {loading ? 'Generating Script...' : 'Generate AI Script & Storyboard'}
        </button>
      </form>

      {script && (
        <div className="space-y-3 pt-3 border-t border-[#1e2536]">
          <button
            onClick={() => onConvertScriptToStoryboard(script)}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-600/30 text-xs font-semibold"
          >
            <Clapperboard className="w-3.5 h-3.5" />
            Apply to Timeline ({script.scenes.length} scenes)
          </button>

          {(
            [
              { key: 'title', label: 'Video Title' },
              { key: 'openingHook', label: 'Opening Hook' },
              { key: 'completeNarration', label: 'Complete Narration' },
              { key: 'closingCta', label: 'Closing Call to Action' },
            ] as const
          ).map(({ key, label }) => (
            <div key={key} className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-300">{label}</span>
                <button
                  type="button"
                  disabled={regenKey === key}
                  onClick={() => void regenerateSection(key)}
                  className="text-[11px] text-blue-400 hover:text-blue-300 flex items-center gap-1"
                >
                  <RefreshCw
                    className={`w-3 h-3 ${regenKey === key ? 'animate-spin' : ''}`}
                  />
                  Regen
                </button>
              </div>
              <textarea
                rows={key === 'completeNarration' ? 4 : 2}
                value={script[key]}
                onChange={(e) => onUpdateScript({ ...script, [key]: e.target.value })}
                className="w-full bg-[#101521] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-xs text-white resize-none"
              />
            </div>
          ))}

          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-slate-300">
              Script Scenes ({script.scenes.length})
            </div>
            {script.scenes.map((sc) => (
              <div
                key={sc.sceneNumber}
                className="p-2.5 rounded-lg bg-[#101521] border border-[#232b3f] space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">
                    #{sc.sceneNumber} {sc.title} ({sc.durationSec}s)
                  </span>
                  <button
                    type="button"
                    disabled={regenKey === `scene_${sc.sceneNumber}`}
                    onClick={() => void regenerateSection('scene', sc.sceneNumber)}
                    className="text-[11px] text-blue-400 flex items-center gap-1 shrink-0"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${
                        regenKey === `scene_${sc.sceneNumber}` ? 'animate-spin' : ''
                      }`}
                    />
                    Regen
                  </button>
                </div>
                <div className="text-[11px] text-slate-400">{sc.visualDescription}</div>
                <div className="text-[11px] text-blue-300/90">
                  Visual: {sc.visualInstructions}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
