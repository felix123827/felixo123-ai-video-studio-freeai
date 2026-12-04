import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileText, Film, Loader2, X } from 'lucide-react';
import type { AspectRatio, ExportJobStatus, ExportRequest, VideoProject } from '../../../shared/types';
import { api } from '../../api/client';

interface ExportModalProps {
  open: boolean;
  project: VideoProject | null;
  onClose: () => void;
  onBeforeExportSave: () => Promise<void>;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  project,
  onClose,
  onBeforeExportSave,
}) => {
  const [resolution, setResolution] = useState<ExportRequest['resolution']>('1080p');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [fps, setFps] = useState<24 | 30 | 60>(30);
  const [quality, setQuality] = useState<ExportRequest['quality']>('standard');
  const [audioBitrate, setAudioBitrate] = useState<ExportRequest['audioBitrate']>('192k');
  const [burnSubtitles, setBurnSubtitles] = useState(true);
  const [job, setJob] = useState<ExportJobStatus | null>(null);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (project) {
      setAspectRatio(project.aspectRatio);
      setFps(project.fps);
    }
    if (!open) {
      setJob(null);
      setError('');
    }
  }, [open, project]);

  useEffect(() => {
    if (!job || job.status === 'completed' || job.status === 'failed') return;
    const timer = window.setInterval(async () => {
      try {
        const res = await api.getExportJob(job.jobId);
        setJob(res.job);
      } catch {
        // Keep polling transiently
      }
    }, 700);
    return () => window.clearInterval(timer);
  }, [job]);

  if (!open || !project) return null;

  const handleStart = async () => {
    setStarting(true);
    setError('');
    try {
      await onBeforeExportSave();
      const res = await api.startExport(project.id, {
        resolution,
        aspectRatio,
        customWidth: project.width,
        customHeight: project.height,
        fps,
        quality,
        audioBitrate,
        burnSubtitles,
      });
      setJob(res.job);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start export');
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#101521] border border-[#242c42] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1e2538] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Film className="w-5 h-5 text-blue-400" />
            <h2 className="text-base font-semibold text-white">Export MP4 Video</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {!job ? (
            <>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Resolution</label>
                  <select
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value as ExportRequest['resolution'])}
                    className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
                  >
                    <option value="360p">360p Low (fastest)</option>
                    <option value="480p">480p Standard (lighter export)</option>
                    <option value="720p">720p HD</option>
                    <option value="1080p">1080p Full HD</option>
                    <option value="4k">4K UHD</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Aspect Ratio</label>
                  <select
                    value={aspectRatio}
                    onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                    className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
                  >
                    <option value="16:9">16:9 Landscape</option>
                    <option value="9:16">9:16 Portrait</option>
                    <option value="1:1">1:1 Square</option>
                    <option value="custom">Custom ({project.width}x{project.height})</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Frame Rate</label>
                  <select
                    value={fps}
                    onChange={(e) => setFps(Number(e.target.value) as 24 | 30 | 60)}
                    className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
                  >
                    <option value={24}>24 fps</option>
                    <option value={30}>30 fps</option>
                    <option value={60}>60 fps</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Encoding Quality</label>
                  <select
                    value={quality}
                    onChange={(e) => setQuality(e.target.value as ExportRequest['quality'])}
                    className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
                  >
                    <option value="draft">Draft (Fast)</option>
                    <option value="standard">Standard</option>
                    <option value="high">High Quality</option>
                  </select>
                </div>
              </div>

              <div className="text-xs">
                <label className="block text-slate-400 mb-1">Audio Bitrate</label>
                <select
                  value={audioBitrate}
                  onChange={(e) => setAudioBitrate(e.target.value as ExportRequest['audioBitrate'])}
                  className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
                >
                  <option value="128k">128 kbps</option>
                  <option value="192k">192 kbps (Recommended)</option>
                  <option value="320k">320 kbps (Studio)</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={burnSubtitles}
                  onChange={(e) => setBurnSubtitles(e.target.checked)}
                  className="accent-blue-500"
                />
                Burn subtitles into final MP4 and generate downloadable .SRT file
              </label>

              {project.clips.some((clip) =>
                (clip.trackType === 'audio' || clip.trackType === 'voiceover') && Boolean(clip.mediaAssetId)
              ) ? (
                <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-[11px] leading-relaxed text-emerald-200">
                  Audio track detected. Your attached voiceover/music will be included in the MP4.
                </div>
              ) : (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-200">
                  No separate voiceover or music track is attached. Scene narration is text only and will not be spoken automatically. Open AI Voice &amp; Narration Studio, generate a voiceover, then attach it to this project's timeline before exporting.
                </div>
              )}

              <p className="text-[11px] text-slate-400 leading-relaxed">
                Renders a genuine H.264 MP4 + AAC audio file via FFmpeg using attached video audio, voiceover/music timeline tracks, text overlays, and subtitles.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs text-slate-300 hover:bg-[#192032]"
                >
                  Cancel
                </button>
                <button
                  disabled={starting}
                  onClick={() => void handleStart()}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-xs font-semibold text-white disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  {starting ? 'Starting FFmpeg...' : 'Render & Export MP4'}
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs gap-3">
                <span className="font-medium text-white flex items-center gap-2 min-w-0">
                  {job.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : job.status === 'failed' ? (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <Loader2 className="w-4 h-4 text-blue-400 animate-spin shrink-0" />
                  )}
                  <span className="truncate">{job.message}</span>
                </span>
                <span className="font-mono tabular-nums text-blue-300 shrink-0">
                  {job.progress}%
                </span>
              </div>

              <div className="h-2 rounded-full bg-[#090c13] overflow-hidden border border-[#1f263a]">
                <div
                  className={`h-full transition-all duration-300 ${
                    job.status === 'failed'
                      ? 'bg-rose-500'
                      : job.status === 'completed'
                      ? 'bg-emerald-500'
                      : 'bg-gradient-to-r from-blue-500 to-violet-500'
                  }`}
                  style={{ width: `${job.progress}%` }}
                />
              </div>

              {job.status === 'completed' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {job.mp4Url && (
                    <a
                      href={job.mp4Url}
                      download={job.outputFileName}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                    >
                      <Download className="w-4 h-4" /> Download MP4
                    </a>
                  )}
                  {job.srtUrl && (
                    <a
                      href={job.srtUrl}
                      download
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#192032] hover:bg-[#232d45] text-xs font-medium text-slate-200"
                    >
                      <FileText className="w-4 h-4" /> Download .SRT
                    </a>
                  )}
                </div>
              )}

              {(job.status === 'completed' || job.status === 'failed') && (
                <div className="flex justify-end">
                  <button
                    onClick={() => setJob(null)}
                    className="text-xs text-blue-400 hover:underline"
                  >
                    Configure another export
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
