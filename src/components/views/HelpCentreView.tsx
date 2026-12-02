import React from 'react';
import { BookOpen, CheckCircle2, Terminal } from 'lucide-react';

export const HelpCentreView: React.FC = () => {
  const workflow = [
    '1. Create a new project or pick a template in 16:9, 9:16, or 1:1.',
    '2. Open the AI Script tab in the left studio panel, enter your topic, and generate an editable script & storyboard.',
    '3. Click Convert Script to Storyboard & Timeline to populate scenes and subtitle cues automatically.',
    '4. Upload your own MP4, PNG/JPG, or MP3/WAV media in the Media Library, or generate voiceovers in AI Voice Studio.',
    '5. Trim clips, split scenes at the playhead, adjust speed/volume/overlays, and edit or transcribe subtitles.',
    '6. Click Export Video to render a genuine H.264 MP4 file and downloadable .SRT subtitles with FFmpeg.',
  ];

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 max-w-4xl w-full mx-auto">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-500/15 text-blue-400 flex items-center justify-center">
          <BookOpen className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Help Centre & Windows Guide</h1>
          <p className="text-xs text-slate-400">
            Workflow reference for FELIXO123 AI Video Studio and local Windows execution.
          </p>
        </div>
      </div>

      <section className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">Idea-to-MP4 Studio Workflow</h2>
        <div className="space-y-2">
          {workflow.map((step) => (
            <div key={step} className="flex items-start gap-2.5 text-xs text-slate-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>{step}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white flex items-center gap-2">
          <Terminal className="w-4 h-4 text-violet-400" />
          Running Locally on Windows (8GB RAM Friendly)
        </h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Download the full project source files, copy <span className="font-mono text-slate-200">.env.example</span> to <span className="font-mono text-slate-200">.env</span>, set your <span className="font-mono text-slate-200">GEMINI_API_KEY</span>, and double-click <span className="font-mono text-slate-200">start-windows.bat</span>. All projects, uploads, and exports persist locally inside <span className="font-mono text-slate-200">./data/</span>.
        </p>
      </section>
    </div>
  );
};
