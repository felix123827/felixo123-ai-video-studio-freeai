import React, { useEffect, useState } from 'react';
import { Check, Download, Play, Plus, Redo2, Save, Settings, Undo2 } from 'lucide-react';
import type { AspectRatio, VideoProject } from '../../../shared/types';

interface TopToolbarProps {
  project: VideoProject | null;
  dirty: boolean;
  saving: boolean;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onRename: (name: string) => void;
  onAspectRatioChange: (ratio: AspectRatio) => void;
  onPreview: () => void;
  onExportClick: () => void;
  onNewProject: () => void;
  onOpenSettings: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  project,
  dirty,
  saving,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  onRename,
  onAspectRatioChange,
  onPreview,
  onExportClick,
  onNewProject,
  onOpenSettings,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');

  useEffect(() => {
    setNameDraft(project?.name || '');
    setEditingName(false);
  }, [project?.id, project?.name]);

  const commitName = () => {
    setEditingName(false);
    if (project && nameDraft.trim() && nameDraft.trim() !== project.name) {
      onRename(nameDraft.trim());
    } else if (project) {
      setNameDraft(project.name);
    }
  };

  return (
    <header className="h-14 shrink-0 bg-[#0d111a] border-b border-[#1e2536] px-4 flex items-center justify-between gap-4">
      {/* Left: Active Project & Save Status */}
      <div className="flex items-center gap-3 min-w-0">
        {project ? (
          <>
            {editingName ? (
              <input
                autoFocus
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                onBlur={commitName}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitName();
                  if (e.key === 'Escape') {
                    setNameDraft(project.name);
                    setEditingName(false);
                  }
                }}
                className="bg-[#151b2b] border border-blue-500/60 rounded-lg px-2.5 py-1 text-sm font-semibold text-white outline-none w-56"
              />
            ) : (
              <button
                onClick={() => setEditingName(true)}
                title="Click to rename project"
                className="text-sm font-semibold text-white hover:text-blue-300 truncate max-w-[240px] px-2 py-1 rounded-lg hover:bg-[#151b2b] transition-colors whitespace-nowrap"
              >
                {project.name}
              </button>
            )}

            <span className="text-xs text-slate-400 flex items-center gap-1 shrink-0 whitespace-nowrap">
              {saving ? (
                'Saving...'
              ) : dirty ? (
                <span className="text-amber-400">Unsaved edits</span>
              ) : (
                <span className="text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> Saved
                </span>
              )}
            </span>
          </>
        ) : (
          <div className="text-sm font-medium text-slate-300 whitespace-nowrap">
            FELIXO123 AI Video Studio
          </div>
        )}
      </div>

      {/* Center: Editing Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="p-2 rounded-lg border border-[#232b3f] bg-[#121723] text-slate-300 hover:text-white hover:border-blue-500/40 disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="p-2 rounded-lg border border-[#232b3f] bg-[#121723] text-slate-300 hover:text-white hover:border-blue-500/40 disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <button
          onClick={onSave}
          disabled={!project || saving}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#232b3f] bg-[#121723] text-xs font-medium text-slate-200 hover:border-blue-500/50 hover:text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
        >
          <Save className="w-3.5 h-3.5 text-blue-400" />
          Save
        </button>

        {project && (
          <select
            value={project.aspectRatio}
            onChange={(e) => onAspectRatioChange(e.target.value as AspectRatio)}
            aria-label="Aspect Ratio"
            className="bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none focus:border-blue-500"
          >
            <option value="16:9">16:9 Landscape</option>
            <option value="9:16">9:16 Portrait</option>
            <option value="1:1">1:1 Square</option>
            <option value="custom">
              Custom ({project.width}x{project.height})
            </option>
          </select>
        )}
      </div>

      {/* Right: Preview / Export / Settings */}
      <div className="flex items-center gap-2 shrink-0">
        {!project && (
          <button
            onClick={onNewProject}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Video
          </button>
        )}

        <button
          onClick={onPreview}
          disabled={!project}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#151b2b] border border-[#252e45] text-xs font-medium text-slate-100 hover:bg-[#1c2438] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-3.5 h-3.5 text-blue-400" />
          Preview
        </button>

        <button
          onClick={onExportClick}
          disabled={!project}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-xs font-semibold text-white disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Export Video
        </button>

        <button
          onClick={onOpenSettings}
          title="Settings"
          className="p-2 rounded-lg border border-[#232b3f] bg-[#121723] text-slate-300 hover:text-white hover:border-blue-500/40 transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
