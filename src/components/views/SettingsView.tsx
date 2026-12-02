import React, { useState } from 'react';
import { Check, RefreshCw, ShieldCheck } from 'lucide-react';
import type { AspectRatio, SystemHealth, WorkspaceSettings } from '../../../shared/types';

interface SettingsViewProps {
  settings: WorkspaceSettings;
  systemHealth: SystemHealth | null;
  onSaveSettings: (patch: Partial<WorkspaceSettings>) => Promise<void>;
  onRefreshHealth: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  systemHealth,
  onSaveSettings,
  onRefreshHealth,
}) => {
  const [defaultAspectRatio, setDefaultAspectRatio] = useState<AspectRatio>(
    settings.defaultAspectRatio
  );
  const [defaultFps, setDefaultFps] = useState<24 | 30 | 60>(settings.defaultFps);
  const [defaultExportResolution, setDefaultExportResolution] = useState<'720p' | '1080p' | '4k'>(
    settings.defaultExportResolution
  );
  const [defaultExportQuality, setDefaultExportQuality] = useState<'draft' | 'standard' | 'high'>(
    settings.defaultExportQuality
  );
  const [autosaveEnabled, setAutosaveEnabled] = useState(settings.autosaveEnabled);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        defaultAspectRatio,
        defaultFps,
        defaultExportResolution,
        defaultExportQuality,
        autosaveEnabled,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-8 max-w-5xl w-full mx-auto">
      <div>
        <h1 className="text-xl font-bold text-white">Workspace Settings & System Readiness</h1>
        <p className="text-xs text-slate-400 mt-1">
          Configure default project presets and inspect local FFmpeg rendering & server AI status.
        </p>
      </div>

      {/* System Diagnostics */}
      <section className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Runtime & Rendering Environment</h2>
          <button
            onClick={() => void onRefreshHealth()}
            className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Diagnostics
          </button>
        </div>

        {systemHealth ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-[#090c13] border border-[#1a2030]">
              <div className="text-slate-400">Platform & Node</div>
              <div className="font-semibold text-white mt-0.5">{systemHealth.platform}</div>
              <div className="text-slate-500 font-mono">{systemHealth.nodeVersion}</div>
            </div>

            <div className="p-3 rounded-lg bg-[#090c13] border border-[#1a2030]">
              <div className="text-slate-400">System Memory</div>
              <div className="font-semibold text-white mt-0.5 tabular-nums">
                {systemHealth.totalRamGb} GB RAM
              </div>
              <div className="text-emerald-400 tabular-nums">{systemHealth.freeRamGb} GB free</div>
            </div>

            <div className="p-3 rounded-lg bg-[#090c13] border border-[#1a2030]">
              <div className="text-slate-400">FFmpeg Video Engine</div>
              <div
                className={`font-semibold mt-0.5 ${
                  systemHealth.ffmpegAvailable ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {systemHealth.ffmpegAvailable ? 'Ready' : 'Not Detected'}
              </div>
              <div className="text-slate-500">
                {systemHealth.ffmpegFilters.drawtext && systemHealth.ffmpegFilters.subtitles
                  ? 'drawtext + subtitles active'
                  : systemHealth.ffmpegSource}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#090c13] border border-[#1a2030]">
              <div className="text-slate-400">Server Gemini AI</div>
              <div
                className={`font-semibold mt-0.5 ${
                  systemHealth.geminiConfigured ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {systemHealth.geminiConfigured ? 'Connected' : 'Secret Required'}
              </div>
              <div className="text-slate-500">Managed via Secrets / .env</div>
            </div>
          </div>
        ) : (
          <div className="text-xs text-slate-500">Loading diagnostics...</div>
        )}
      </section>

      {/* AI Provider Architecture Summary */}
      <section className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          Server-Side AI Provider Architecture
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          All AI requests run exclusively through server-side Express routes so credentials are never exposed in the browser. Configure <span className="font-mono text-slate-200">GEMINI_API_KEY</span> in AI Studio <strong className="text-slate-200">Settings &gt; Secrets</strong> (or in your local <span className="font-mono text-slate-200">.env</span> file on Windows).
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
          <div className="p-3 rounded-lg bg-[#090c13] border border-[#1a2030]">
            <div className="font-semibold text-white">Active Modules</div>
            <div className="text-slate-400 mt-1">
              AI Scriptwriter · Storyboard Generator · AI Voice Studio (TTS) · Audio Transcription Subtitles · FFmpeg MP4 Export
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#090c13] border border-[#1a2030]">
            <div className="font-semibold text-white">Paid-Tier Media Extensions</div>
            <div className="text-slate-400 mt-1">
              Text-to-Video / Image-to-Video (Veo / Omni Flash) and AI Image Generation require a billing-enabled tier.
            </div>
          </div>
        </div>
      </section>

      {/* Workspace Defaults */}
      <form
        onSubmit={handleSave}
        className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-4 text-xs"
      >
        <h2 className="text-sm font-semibold text-white">Default Project & Export Preferences</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-400 mb-1">Default Aspect Ratio</label>
            <select
              value={defaultAspectRatio}
              onChange={(e) => setDefaultAspectRatio(e.target.value as AspectRatio)}
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
            >
              <option value="16:9">16:9 Landscape</option>
              <option value="9:16">9:16 Portrait</option>
              <option value="1:1">1:1 Square</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Default Frame Rate</label>
            <select
              value={defaultFps}
              onChange={(e) => setDefaultFps(Number(e.target.value) as 24 | 30 | 60)}
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
            >
              <option value={24}>24 fps</option>
              <option value={30}>30 fps</option>
              <option value={60}>60 fps</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Default Export Resolution</label>
            <select
              value={defaultExportResolution}
              onChange={(e) =>
                setDefaultExportResolution(e.target.value as '720p' | '1080p' | '4k')
              }
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
            >
              <option value="720p">720p HD</option>
              <option value="1080p">1080p Full HD</option>
              <option value="4k">4K UHD</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-400 mb-1">Default Quality Preset</label>
            <select
              value={defaultExportQuality}
              onChange={(e) =>
                setDefaultExportQuality(e.target.value as 'draft' | 'standard' | 'high')
              }
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
            >
              <option value="draft">Draft</option>
              <option value="standard">Standard</option>
              <option value="high">High Quality</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={autosaveEnabled}
            onChange={(e) => setAutosaveEnabled(e.target.checked)}
            className="accent-blue-500"
          />
          Enable 15-second automatic project saving
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>
    </div>
  );
};
