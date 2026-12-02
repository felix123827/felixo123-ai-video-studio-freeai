import React, { useState } from 'react';
import { Film, X } from 'lucide-react';
import type { AspectRatio } from '../../../shared/types';

interface NewProjectModalProps {
  open: boolean;
  defaultAspectRatio?: AspectRatio;
  defaultFps?: 24 | 30 | 60;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    description: string;
    aspectRatio: AspectRatio;
    width?: number;
    height?: number;
    fps: 24 | 30 | 60;
  }) => Promise<void>;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  open,
  defaultAspectRatio = '16:9',
  defaultFps = 30,
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(defaultAspectRatio);
  const [customWidth, setCustomWidth] = useState(1920);
  const [customHeight, setCustomHeight] = useState(1080);
  const [fps, setFps] = useState<24 | 30 | 60>(defaultFps);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a project name.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await onCreate({
        name: name.trim(),
        description: description.trim(),
        aspectRatio,
        width: aspectRatio === 'custom' ? customWidth : undefined,
        height: aspectRatio === 'custom' ? customHeight : undefined,
        fps,
      });
      setName('');
      setDescription('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-xl bg-[#101521] border border-[#242c42] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1e2538] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-400 flex items-center justify-center">
              <Film className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-white">Create New Video Project</h2>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Project Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Product Launch Promo"
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Description or Topic Brief
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Target audience, topic, or visual direction..."
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3.5 py-2 text-sm text-white outline-none focus:border-blue-500 resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Aspect Ratio</label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as AspectRatio)}
                className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="16:9">16:9 (YouTube / Desktop)</option>
                <option value="9:16">9:16 (Shorts / TikTok / Reels)</option>
                <option value="1:1">1:1 (Square Social)</option>
                <option value="custom">Custom Dimensions</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Frame Rate</label>
              <select
                value={fps}
                onChange={(e) => setFps(Number(e.target.value) as 24 | 30 | 60)}
                className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value={24}>24 fps (Cinematic)</option>
                <option value={30}>30 fps (Standard)</option>
                <option value={60}>60 fps (Smooth)</option>
              </select>
            </div>
          </div>

          {aspectRatio === 'custom' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Width (px)</label>
                <input
                  type="number"
                  min={320}
                  max={3840}
                  value={customWidth}
                  onChange={(e) => setCustomWidth(Number(e.target.value))}
                  className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Height (px)</label>
                <input
                  type="number"
                  min={320}
                  max={3840}
                  value={customHeight}
                  onChange={(e) => setCustomHeight(Number(e.target.value))}
                  className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-sm text-white outline-none"
                />
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-[#192032]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-xs font-semibold text-white disabled:opacity-50"
            >
              {submitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
