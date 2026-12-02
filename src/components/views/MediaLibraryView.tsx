import React, { useMemo, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Music, Plus, Search, Trash2, Upload } from 'lucide-react';
import type { MediaAsset, MediaCategory, MediaKind, SceneItem } from '../../../shared/types';

interface MediaLibraryViewProps {
  assets: MediaAsset[];
  hasActiveProject: boolean;
  scenes: SceneItem[];
  onUpload: (file: File, category: MediaCategory) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onAddToProject: (asset: MediaAsset, sceneId?: string) => void;
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  assets,
  hasActiveProject,
  scenes,
  onUpload,
  onDelete,
  onAddToProject,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [filter, setFilter] = useState<'all' | MediaKind>('all');
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('upload');
  const [query, setQuery] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [selectedSceneId, setSelectedSceneId] = useState(scenes[0]?.id || '');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (filter !== 'all' && a.kind !== filter) return false;
      if (q && !a.originalName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assets, filter, query]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError('');
    try {
      for (const file of Array.from(files)) {
        await onUpload(file, uploadCategory);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 max-w-6xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Media Library</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Upload local videos (MP4/WebM/MOV), photos/logos (PNG/JPG/WEBP), and audio/voiceovers (MP3/WAV/M4A).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as MediaCategory)}
            className="bg-[#0e121c] border border-[#1e2536] rounded-lg px-3 py-2 text-xs text-slate-200 outline-none"
          >
            <option value="upload">General Media</option>
            <option value="music">Background Music</option>
            <option value="voiceover">Voiceover Sample</option>
            <option value="logo">Brand Logo</option>
          </select>

          <input
            ref={inputRef}
            type="file"
            multiple
            accept="video/*,image/*,audio/*"
            className="hidden"
            onChange={(e) => void handleFiles(e.target.files)}
          />
          <button
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 text-xs font-semibold text-white disabled:opacity-50 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Upload Media'}
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
          {error}
        </div>
      )}

      {hasActiveProject && scenes.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 p-3 rounded-lg bg-[#0e121c] border border-[#1e2536]">
          <label htmlFor="media-target-scene" className="text-xs font-medium text-slate-300">
            Attach visual media to:
          </label>
          <select
            id="media-target-scene"
            value={scenes.some((scene) => scene.id === selectedSceneId) ? selectedSceneId : scenes[0].id}
            onChange={(e) => setSelectedSceneId(e.target.value)}
            className="flex-1 bg-[#090b10] border border-[#26334d] rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-blue-500"
          >
            {scenes.map((scene) => (
              <option key={scene.id} value={scene.id}>
                Scene {scene.order}: {scene.title}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-slate-500">
            Used when you add a video or image. Audio is added to its own track.
          </span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search uploaded files..."
            className="w-full bg-[#0e121c] border border-[#1e2536] rounded-lg pl-9 pr-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          />
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-[#0e121c] border border-[#1e2536] self-start">
          {(['all', 'video', 'image', 'audio'] as const).map((kind) => (
            <button
              key={kind}
              onClick={() => setFilter(kind)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                filter === kind ? 'bg-blue-600/25 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {kind}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#242c42] p-12 text-center text-sm text-slate-400">
          No media files uploaded yet. Click Upload Media to import videos, photos, logos, or audio.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visible.map((asset) => (
            <div
              key={asset.id}
              className="rounded-xl bg-[#0e121c] border border-[#1e2536] overflow-hidden flex flex-col"
            >
              <div className="h-44 bg-[#07090e] flex items-center justify-center overflow-hidden">
                {asset.kind === 'video' && (
                  <video src={asset.url} controls className="w-full h-full object-contain" />
                )}
                {asset.kind === 'image' && (
                  <img
                    src={asset.url}
                    alt={asset.originalName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                )}
                {asset.kind === 'audio' && (
                  <div className="p-4 w-full space-y-3 text-center">
                    <Music className="w-8 h-8 text-emerald-400 mx-auto" />
                    <audio src={asset.url} controls className="w-full" />
                  </div>
                )}
              </div>

              <div className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{asset.originalName}</div>
                    <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 tabular-nums">
                      {asset.kind === 'video' && <Film className="w-3 h-3 text-blue-400" />}
                      {asset.kind === 'image' && <ImageIcon className="w-3 h-3 text-cyan-400" />}
                      {asset.kind === 'audio' && <Music className="w-3 h-3 text-emerald-400" />}
                      <span>
                        {asset.kind.toUpperCase()} · {asset.category} ·{' '}
                        {(asset.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => void onDelete(asset.id)}
                    className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                    title="Delete media"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {hasActiveProject && (
                  <button
                    onClick={() => onAddToProject(asset, asset.kind === 'audio' ? undefined : (scenes.some((scene) => scene.id === selectedSceneId) ? selectedSceneId : scenes[0]?.id))}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 text-xs font-medium text-blue-300"
                  >
                    <Plus className="w-3.5 h-3.5" /> {asset.kind === 'audio' ? 'Add to Active Project' : 'Attach to Selected Scene'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
