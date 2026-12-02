import React from 'react';
import { FolderOpen, LayoutTemplate, Mic, Plus, Sparkles, Video } from 'lucide-react';
import type { NavSection, ProjectSummary, SystemHealth } from '../../../shared/types';

interface HomeViewProps {
  projects: ProjectSummary[];
  systemHealth: SystemHealth | null;
  onNewProject: () => void;
  onOpenProject: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  projects,
  systemHealth,
  onNewProject,
  onOpenProject,
  onNavigate,
}) => {
  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-8 max-w-6xl w-full mx-auto">
      {/* Studio Hero */}
      <section className="rounded-xl bg-gradient-to-br from-[#111726] via-[#0e1320] to-[#151226] border border-[#222a40] p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="text-xs font-medium text-blue-400">
            FELIXO123 AI Video Studio
          </div>
          <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight text-balance">
            Script, storyboard, edit, and export finished MP4 videos in one studio.
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Create projects from scratch or templates, generate structured scripts with Gemini, upload local footage and music, synthesize voiceovers, and render real MP4 files with FFmpeg.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={onNewProject}
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-sm font-semibold text-white whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Create New Video
          </button>
          <button
            onClick={() => onNavigate('templates')}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#141a29] border border-[#242d44] hover:border-blue-500/40 text-sm font-medium text-slate-200 whitespace-nowrap"
          >
            <LayoutTemplate className="w-4 h-4 text-violet-400" />
            Templates
          </button>
        </div>
      </section>

      {/* Capabilities & Readiness Summary */}
      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-4 space-y-1">
          <div className="text-xs text-slate-400">Saved Projects</div>
          <div className="text-lg font-semibold text-white tabular-nums">{projects.length}</div>
          <div className="text-xs text-slate-400">
            {systemHealth?.storageWritable ? 'Local storage ready' : 'Checking storage'}
          </div>
        </div>

        <div className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-4 space-y-1">
          <div className="text-xs text-slate-400">MP4 Render Engine</div>
          <div className="text-lg font-semibold text-white">
            {systemHealth?.ffmpegAvailable ? 'FFmpeg Ready' : 'FFmpeg Unavailable'}
          </div>
          <div className="text-xs text-slate-400">
            {systemHealth?.ffmpegFilters.subtitles ? 'Burn-in subtitles & SRT' : 'MP4 & SRT export'}
          </div>
        </div>

        <div className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-4 space-y-1">
          <div className="text-xs text-slate-400">Gemini Script & Voice</div>
          <div className="text-lg font-semibold text-white">
            {systemHealth?.geminiConfigured ? 'Connected' : 'Setup Needed'}
          </div>
          <div className="text-xs text-slate-400">
            {systemHealth?.geminiConfigured
              ? 'Scriptwriter, TTS & STT active'
              : 'Set GEMINI_API_KEY in Secrets'}
          </div>
        </div>

        <div className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-4 flex flex-col justify-between gap-2">
          <div>
            <div className="text-xs text-slate-400">Quick Studio Tools</div>
            <div className="text-sm font-semibold text-white mt-0.5">Voice & Media</div>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <button
              onClick={() => onNavigate('ai-voice')}
              className="text-blue-400 hover:underline flex items-center gap-1"
            >
              <Mic className="w-3.5 h-3.5" /> Voice Studio
            </button>
            <button
              onClick={() => onNavigate('media')}
              className="text-violet-400 hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Media Library
            </button>
          </div>
        </div>
      </section>

      {/* Recent Projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#1b2233] pb-3">
          <h2 className="text-base font-semibold text-white">Recent Projects</h2>
          <button
            onClick={() => onNavigate('projects')}
            className="text-xs font-medium text-blue-400 hover:text-blue-300"
          >
            Manage all projects
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#242d44] bg-[#0c1018] p-10 text-center space-y-3">
            <Video className="w-9 h-9 text-slate-600 mx-auto" />
            <div className="text-sm font-medium text-slate-200">No video projects yet</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Create your first project to open the multi-track editor, AI scriptwriter, storyboard, and MP4 export pipeline.
            </p>
            <button
              onClick={onNewProject}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
            >
              Create First Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.slice(0, 6).map((p) => (
              <button
                key={p.id}
                onClick={() => onOpenProject(p.id)}
                className="text-left rounded-xl bg-[#0e121c] border border-[#1e2536] hover:border-blue-500/50 overflow-hidden transition-colors group"
              >
                <div className={`h-24 bg-gradient-to-br ${p.thumbnailColor} p-4 flex items-end justify-between`}>
                  <span className="text-xs font-mono tabular-nums text-slate-200">
                    {p.aspectRatio} · {p.fps}fps
                  </span>
                  <FolderOpen className="w-4 h-4 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <div className="p-4 space-y-1.5">
                  <div className="text-sm font-semibold text-white truncate">{p.name}</div>
                  <div className="text-xs text-slate-400 tabular-nums">
                    {p.sceneCount} scenes · {p.totalDurationSec}s · Updated{' '}
                    {new Date(p.updatedAt).toLocaleDateString()}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
