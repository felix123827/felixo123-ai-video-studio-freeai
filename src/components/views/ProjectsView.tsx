import React, { useMemo, useState } from 'react';
import { Check, Copy, Edit3, FolderOpen, Plus, Search, Trash2, X } from 'lucide-react';
import type { ProjectSummary } from '../../../shared/types';

interface ProjectsViewProps {
  projects: ProjectSummary[];
  onNewProject: () => void;
  onOpenProject: (id: string) => void;
  onRenameProject: (id: string, newName: string) => Promise<void>;
  onDuplicateProject: (id: string) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  onNewProject,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
}) => {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects
      .filter((p) => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
      .sort((a, b) =>
        sortBy === 'name' ? a.name.localeCompare(b.name) : b.updatedAt.localeCompare(a.updatedAt)
      );
  }, [projects, query, sortBy]);

  const submitRename = async (id: string) => {
    if (renameDraft.trim()) {
      await onRenameProject(id, renameDraft.trim());
    }
    setRenamingId(null);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 max-w-6xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">My Projects</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Persistent local projects with revision snapshot history.
          </p>
        </div>
        <button
          onClick={onNewProject}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-xs font-semibold text-white self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          New Project
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-full bg-[#0e121c] border border-[#1e2536] rounded-lg pl-9 pr-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'updated' | 'name')}
          className="bg-[#0e121c] border border-[#1e2536] rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
        >
          <option value="updated">Sort: Last Updated</option>
          <option value="name">Sort: Name (A–Z)</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#242c42] p-12 text-center text-sm text-slate-400">
          No matching projects found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="rounded-xl bg-[#0e121c] border border-[#1e2536] hover:border-blue-500/40 overflow-hidden flex flex-col"
            >
              <button
                type="button"
                onClick={() => onOpenProject(p.id)}
                className={`h-28 bg-gradient-to-br ${p.thumbnailColor} p-4 flex flex-col justify-between text-left`}
              >
                <div className="text-xs font-mono tabular-nums text-slate-200">
                  {p.width}×{p.height} · {p.sceneCount} scenes · {p.totalDurationSec}s
                </div>
                <span className="text-xs font-medium text-white/90 inline-flex items-center gap-1.5">
                  <FolderOpen className="w-3.5 h-3.5" /> Open in Studio
                </span>
              </button>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                {renamingId === p.id ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      autoFocus
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void submitRename(p.id);
                        if (e.key === 'Escape') setRenamingId(null);
                      }}
                      className="flex-1 bg-[#090c13] border border-blue-500 rounded px-2 py-1 text-xs text-white outline-none"
                    />
                    <button
                      onClick={() => void submitRename(p.id)}
                      className="p-1 text-emerald-400 hover:bg-[#192032] rounded"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setRenamingId(null)}
                      className="p-1 text-slate-400 hover:bg-[#192032] rounded"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-sm font-semibold text-white truncate">{p.name}</h3>
                    <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">
                      {p.description || 'No description'}
                    </p>
                  </div>
                )}

                <div className="pt-2 border-t border-[#192032] flex items-center justify-between text-xs text-slate-500">
                  <span className="tabular-nums">{new Date(p.updatedAt).toLocaleDateString()}</span>

                  {confirmDeleteId === p.id ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={async () => {
                          await onDeleteProject(p.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-medium"
                      >
                        Confirm Delete
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[11px] text-slate-400 hover:text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setRenamingId(p.id);
                          setRenameDraft(p.name);
                        }}
                        title="Rename"
                        className="p-1.5 rounded hover:bg-[#192032] text-slate-300"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => void onDuplicateProject(p.id)}
                        title="Duplicate"
                        className="p-1.5 rounded hover:bg-[#192032] text-slate-300"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(p.id)}
                        title="Delete"
                        className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
