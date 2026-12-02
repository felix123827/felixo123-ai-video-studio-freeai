import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Film,
  History,
  Image as ImageIcon,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  Plus,
  Scissors,
  Subtitles,
  Trash2,
  Type,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  BrandKit,
  MediaAsset,
  ProjectHistoryEntry,
  SceneItem,
  ScriptDocument,
  SubtitleCue,
  SubtitleStyle,
  TrackType,
  VideoProject,
} from '../../../shared/types';
import { api } from '../../api/client';
import { ResizeHandle } from '../layout/ResizeHandle';
import { ScriptwriterPanel } from './ScriptwriterPanel';

interface StudioWorkspaceProps {
  project: VideoProject;
  mediaAssets: MediaAsset[];
  historyEntries: ProjectHistoryEntry[];
  geminiConfigured: boolean;
  brandKit: BrandKit;
  onMediaUploaded: (asset: MediaAsset) => void;
  onDeleteMedia: (assetId: string) => Promise<void>;
  onChangeProject: (updater: (prev: VideoProject) => VideoProject) => void;
  onRestoreHistory: (snapshotId: string) => Promise<void>;
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

const TRACK_DEFINITIONS: Array<{
  type: TrackType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeColor: string;
}> = [
  { type: 'video', label: 'Video Track', icon: Film, badgeColor: 'bg-blue-500/20 text-blue-200 border-blue-500/40' },
  { type: 'image', label: 'Image Track', icon: ImageIcon, badgeColor: 'bg-cyan-500/20 text-cyan-200 border-cyan-500/40' },
  { type: 'voiceover', label: 'Voiceover', icon: Mic, badgeColor: 'bg-violet-500/20 text-violet-200 border-violet-500/40' },
  { type: 'audio', label: 'Audio / Music', icon: Music, badgeColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40' },
  { type: 'subtitle', label: 'Subtitles', icon: Subtitles, badgeColor: 'bg-amber-500/20 text-amber-200 border-amber-500/40' },
  { type: 'text', label: 'Text & Graphics', icon: Type, badgeColor: 'bg-pink-500/20 text-pink-200 border-pink-500/40' },
];

export const StudioWorkspace: React.FC<StudioWorkspaceProps> = ({
  project,
  mediaAssets,
  historyEntries,
  geminiConfigured,
  brandKit,
  onMediaUploaded,
  onDeleteMedia,
  onChangeProject,
  onRestoreHistory,
  onNotify,
}) => {
  const [leftWidth, setLeftWidth] = useState(315);
  const [rightWidth, setRightWidth] = useState(315);
  const [timelineHeight, setTimelineHeight] = useState(250);

  const [leftTab, setLeftTab] = useState<'scenes' | 'script' | 'media' | 'history'>('scenes');
  const [rightTab, setRightTab] = useState<'inspector' | 'subtitles'>('inspector');
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(
    project.scenes[0]?.id || null
  );
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [pxPerSec, setPxPerSec] = useState(26);

  const [uploading, setUploading] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [transcribeAssetId, setTranscribeAssetId] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const totalDuration = useMemo(
    () => Math.max(5, project.scenes.reduce((sum, s) => sum + s.durationSec, 0)),
    [project.scenes]
  );

  useEffect(() => {
    if (!project.scenes.some((s) => s.id === selectedSceneId)) {
      setSelectedSceneId(project.scenes[0]?.id || null);
    }
  }, [project.scenes, selectedSceneId]);

  const sceneWindows = useMemo(() => {
    let cursor = 0;
    return project.scenes.map((scene) => {
      const start = cursor;
      cursor += scene.durationSec;
      return { scene, start, end: cursor };
    });
  }, [project.scenes]);

  const activeWindow = useMemo(() => {
    return (
      sceneWindows.find((w) => playheadSec >= w.start && playheadSec < w.end) ||
      sceneWindows[0] ||
      null
    );
  }, [sceneWindows, playheadSec]);

  const activeScene = activeWindow?.scene || null;
  const activeMedia = useMemo(
    () => mediaAssets.find((m) => m.id === activeScene?.mediaAssetId) || null,
    [mediaAssets, activeScene?.mediaAssetId]
  );

  const activeAudioClip = useMemo(() => {
    return (
      project.clips.find(
        (c) =>
          (c.trackType === 'audio' || c.trackType === 'voiceover') &&
          c.mediaAssetId &&
          playheadSec >= c.startSec &&
          playheadSec < c.startSec + c.durationSec
      ) || null
    );
  }, [project.clips, playheadSec]);

  const activeAudioAsset = useMemo(
    () => mediaAssets.find((m) => m.id === activeAudioClip?.mediaAssetId) || null,
    [mediaAssets, activeAudioClip?.mediaAssetId]
  );

  const activeSubtitleCue = useMemo(() => {
    return (
      project.subtitles?.find(
        (cue) => playheadSec >= cue.startSec && playheadSec <= cue.endSec
      ) || null
    );
  }, [project.subtitles, playheadSec]);

  const subtitleStyle: SubtitleStyle = project.subtitleStyle || {
    fontFamily: 'Plus Jakarta Sans',
    fontSize: 28,
    textColor: '#ffffff',
    bgColor: '#090b10',
    position: 'bottom',
    highlightActiveWord: true,
  };

  // Playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setPlayheadSec((prev) => {
        if (prev + 0.1 >= totalDuration) {
          setIsPlaying(false);
          return 0;
        }
        return Number((prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [isPlaying, totalDuration]);

  // Sync HTML5 Video playback & seeking
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || activeMedia?.kind !== 'video' || !activeWindow) return;

    const speed = activeWindow.scene.speed || 1;
    const targetTime = Math.max(
      0,
      (activeWindow.scene.trimStartSec || 0) + (playheadSec - activeWindow.start) * speed
    );

    vid.playbackRate = speed;
    vid.volume = Math.min(1, Math.max(0, activeWindow.scene.volume ?? 1));

    if (Math.abs(vid.currentTime - targetTime) > 0.35) {
      vid.currentTime = targetTime;
    }

    if (isPlaying && vid.paused) {
      void vid.play().catch(() => undefined);
    } else if (!isPlaying && !vid.paused) {
      vid.pause();
    }
  }, [activeMedia, activeWindow, isPlaying, playheadSec]);

  // Sync HTML5 Audio track playback
  useEffect(() => {
    const aud = audioRef.current;
    if (!aud) return;
    if (!activeAudioAsset || !activeAudioClip) {
      if (!aud.paused) aud.pause();
      return;
    }
 const targetTime = Math.max(
  0,
  (activeAudioClip.trimStartSec || 0) + (playheadSec - activeAudioClip.startSec)
);                                                                   aud.volume = Math.min(1, Math.max(0, activeAudioClip.volume ?? 0.9));
    if (Math.abs(aud.currentTime - targetTime) > 0.4) {
      aud.currentTime = targetTime;
    }
    if (isPlaying && aud.paused) {
      void aud.play().catch(() => undefined);
    } else if (!isPlaying && !aud.paused) {
      aud.pause();
    }
  }, [activeAudioAsset, activeAudioClip, isPlaying, playheadSec]);

  const selectedScene =
    project.scenes.find((s) => s.id === selectedSceneId) || activeScene;

  const selectedClip =
    project.clips.find((c) => c.id === selectedClipId) || null;

  const rebuildClipsFromScenes = (
    scenes: SceneItem[],
    existingClips: VideoProject['clips'],
    subtitles?: SubtitleCue[]
  ) => {
    const nonSceneClips = existingClips.filter(
      (c) => !c.sceneId && c.trackType !== 'subtitle'
    );
    let cursor = 0;
    const sceneClips = scenes.map((s) => {
      const isImage = s.mediaKind === 'image';
      const clip = {
        id: `clip_${s.id}`,
        trackType: (isImage ? 'image' : 'video') as TrackType,
        title: s.title,
        startSec: cursor,
        durationSec: s.durationSec,
        sceneId: s.id,
        mediaAssetId: s.mediaAssetId,
        mediaUrl: s.mediaUrl,
        mediaKind: s.mediaKind,
        trimStartSec: s.trimStartSec,
        speed: s.speed,
        volume: s.volume,
        color: isImage ? '#06b6d4' : '#3b82f6',
      };
      cursor += s.durationSec;
      return clip;
    });

    const subClips = (subtitles || project.subtitles || []).map((cue) => ({
      id: `clip_${cue.id}`,
      trackType: 'subtitle' as const,
      title: cue.text.slice(0, 32),
      startSec: cue.startSec,
      durationSec: Math.max(0.5, cue.endSec - cue.startSec),
      color: '#f59e0b',
    }));

    return [...sceneClips, ...subClips, ...nonSceneClips];
  };

  const addScene = () => {
    const newId = `sc_${Date.now().toString(36)}`;
    onChangeProject((prev) => {
      const nextScenes: SceneItem[] = [
        ...prev.scenes,
        {
          id: newId,
          order: prev.scenes.length + 1,
          title: `Scene ${prev.scenes.length + 1}`,
          visualDescription: 'Describe or attach visual media for this scene',
          narration: '',
          durationSec: 5,
          transition: 'crossfade',
          fitMode: 'contain',
          volume: 1,
          speed: 1,
          overlayColor: '#ffffff',
          overlaySize: 42,
          overlayPosition: 'center',
        },
      ];
      return {
        ...prev,
        scenes: nextScenes,
        clips: rebuildClipsFromScenes(nextScenes, prev.clips, prev.subtitles),
      };
    });
    setSelectedSceneId(newId);
  };

  const updateScene = (sceneId: string, patch: Partial<SceneItem>) => {
    onChangeProject((prev) => {
      const nextScenes = prev.scenes.map((s) =>
        s.id === sceneId ? { ...s, ...patch } : s
      );
      return {
        ...prev,
        scenes: nextScenes,
        clips: rebuildClipsFromScenes(nextScenes, prev.clips, prev.subtitles),
      };
    });
  };

  const splitActiveSceneAtPlayhead = () => {
    if (!activeWindow || activeWindow.scene.durationSec < 2) {
      onNotify('Scene must be at least 2 seconds long to split.', 'error');
      return;
    }
    const offset = Number((playheadSec - activeWindow.start).toFixed(1));
    if (offset < 0.8 || offset > activeWindow.scene.durationSec - 0.8) {
      onNotify('Move the playhead at least 0.8s inside the scene to split.', 'error');
      return;
    }

    const orig = activeWindow.scene;
    const part1Dur = Number(offset.toFixed(1));
    const part2Dur = Number((orig.durationSec - part1Dur).toFixed(1));
    const splitId = `sc_${Date.now().toString(36)}`;

    onChangeProject((prev) => {
      const idx = prev.scenes.findIndex((s) => s.id === orig.id);
      if (idx === -1) return prev;
      const part1: SceneItem = { ...orig, durationSec: part1Dur };
      const part2: SceneItem = {
        ...orig,
        id: splitId,
        title: `${orig.title} (Part 2)`,
        durationSec: part2Dur,
        trimStartSec: (orig.trimStartSec || 0) + part1Dur * (orig.speed || 1),
      };
      const copy = [...prev.scenes];
      copy.splice(idx, 1, part1, part2);
      const reordered = copy.map((s, i) => ({ ...s, order: i + 1 }));
      return {
        ...prev,
        scenes: reordered,
        clips: rebuildClipsFromScenes(reordered, prev.clips, prev.subtitles),
      };
    });
    setSelectedSceneId(splitId);
    onNotify('Scene split at playhead');
  };

  const moveScene = (index: number, delta: -1 | 1) => {
    onChangeProject((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.scenes.length) return prev;
      const copy = [...prev.scenes];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      const reordered = copy.map((s, idx) => ({ ...s, order: idx + 1 }));
      return {
        ...prev,
        scenes: reordered,
        clips: rebuildClipsFromScenes(reordered, prev.clips, prev.subtitles),
      };
    });
  };

  const deleteScene = (sceneId: string) => {
    if (project.scenes.length <= 1) return;
    onChangeProject((prev) => {
      const filtered = prev.scenes
        .filter((s) => s.id !== sceneId)
        .map((s, idx) => ({ ...s, order: idx + 1 }));
      return {
        ...prev,
        scenes: filtered,
        clips: rebuildClipsFromScenes(filtered, prev.clips, prev.subtitles),
      };
    });
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const res = await api.uploadMedia(file, 'upload');
        onMediaUploaded(res.asset);
      }
      onNotify('Media uploaded');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const assignMediaToProject = (asset: MediaAsset) => {
    if (asset.kind === 'audio') {
      const trackType = asset.category === 'voiceover' ? 'voiceover' : 'audio';
      onChangeProject((prev) => ({
        ...prev,
        clips: [
          ...prev.clips,
          {
            id: `clip_${Date.now().toString(36)}`,
            trackType,
            title: asset.originalName,
            startSec: playheadSec,
            durationSec: Math.max(4, totalDuration - playheadSec),
            mediaAssetId: asset.id,
            mediaUrl: asset.url,
            mediaKind: 'audio',
            volume: 0.85,
            color: trackType === 'voiceover' ? '#8b5cf6' : '#10b981',
          },
        ],
      }));
      onNotify(`Added "${asset.originalName}" to ${trackType} track`);
      return;
    }

    if (!selectedScene) return;
    updateScene(selectedScene.id, {
      mediaAssetId: asset.id,
      mediaUrl: asset.url,
      mediaKind: asset.kind,
      trimStartSec: 0,
    });
    onNotify(`Attached "${asset.originalName}" to ${selectedScene.title}`);
  };

  const convertScriptToStoryboard = (script: ScriptDocument) => {
    let cursor = 0;
    const newScenes: SceneItem[] = script.scenes.map((sc, idx) => ({
      id: `sc_${Date.now().toString(36)}_${idx}`,
      order: idx + 1,
      title: sc.title,
      narration: sc.narration,
      visualDescription: sc.visualDescription,
      visualInstructions: sc.visualInstructions,
      durationSec: sc.durationSec,
      transition: sc.transition || (idx === 0 ? 'fade' : 'crossfade'),
      fitMode: 'contain',
      volume: 1,
      speed: 1,
      overlayColor: '#ffffff',
      overlaySize: 42,
      overlayPosition: 'center',
    }));

    const subtitles: SubtitleCue[] = newScenes
      .filter((s) => s.narration.trim().length > 0)
      .map((s) => {
        const startSec = cursor;
        cursor += s.durationSec;
        return { id: `sub_${s.id}`, startSec, endSec: cursor, text: s.narration.trim() };
      });

    onChangeProject((prev) => ({
      ...prev,
      name: script.title || prev.name,
      script,
      subtitles,
      scenes: newScenes,
      clips: rebuildClipsFromScenes(
        newScenes,
        prev.clips.filter((c) => !c.sceneId),
        subtitles
      ),
    }));
    setSelectedSceneId(newScenes[0]?.id || null);
    setLeftTab('scenes');
    onNotify(`Applied ${newScenes.length} storyboard scenes & subtitles`);
  };

  const generateSubtitlesFromNarration = () => {
    let cursor = 0;
    const cues: SubtitleCue[] = [];
    for (const s of project.scenes) {
      if (s.narration.trim()) {
        cues.push({
          id: `sub_${s.id}`,
          startSec: Number(cursor.toFixed(1)),
          endSec: Number((cursor + s.durationSec).toFixed(1)),
          text: s.narration.trim(),
        });
      }
      cursor += s.durationSec;
    }
    onChangeProject((prev) => ({
      ...prev,
      subtitles: cues,
      clips: rebuildClipsFromScenes(prev.scenes, prev.clips, cues),
    }));
    onNotify(`Generated ${cues.length} subtitle cues from scene narration`);
  };

  const transcribeSelectedAudio = async () => {
    if (!transcribeAssetId) {
      onNotify('Select an audio or video file to transcribe.', 'error');
      return;
    }
    setTranscribing(true);
    try {
      const res = await api.transcribeMedia({ mediaAssetId: transcribeAssetId });
      onChangeProject((prev) => ({
        ...prev,
        subtitles: res.cues,
        clips: rebuildClipsFromScenes(prev.scenes, prev.clips, res.cues),
      }));
      onNotify(`Transcribed ${res.cues.length} timed subtitle cues`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Transcription failed', 'error');
    } finally {
      setTranscribing(false);
    }
  };

  const updateSubtitles = (nextCues: SubtitleCue[]) => {
    onChangeProject((prev) => ({
      ...prev,
      subtitles: nextCues,
      clips: rebuildClipsFromScenes(prev.scenes, prev.clips, nextCues),
    }));
  };

  const addCustomTrackClip = (trackType: TrackType) => {
    if (trackType === 'video' || trackType === 'image') return;
    if (trackType === 'subtitle') {
      const nextCue: SubtitleCue = {
        id: `sub_${Date.now().toString(36)}`,
        startSec: Number(playheadSec.toFixed(1)),
        endSec: Number((playheadSec + 3).toFixed(1)),
        text: 'New subtitle caption',
      };
      updateSubtitles([...(project.subtitles || []), nextCue]);
      setRightTab('subtitles');
      return;
    }
    const newId = `clip_${Date.now().toString(36)}`;
    onChangeProject((prev) => ({
      ...prev,
      clips: [
        ...prev.clips,
        {
          id: newId,
          trackType,
          title: trackType === 'text' ? 'Title Graphic' : `${trackType} clip`,
          startSec: Number(playheadSec.toFixed(1)),
          durationSec: 4,
          volume: 0.85,
          overlayText: trackType === 'text' ? 'Lower Third Title' : undefined,
          color: trackType === 'text' ? '#ec4899' : '#10b981',
        },
      ],
    }));
    setSelectedClipId(newId);
  };

  const stageAspectClass =
    project.aspectRatio === '9:16'
      ? 'aspect-[9/16] h-[90%]'
      : project.aspectRatio === '1:1'
      ? 'aspect-square h-[88%]'
      : 'aspect-video w-[92%] max-w-3xl';

  const overlayPosClass =
    activeScene?.overlayPosition === 'top'
      ? 'top-8'
      : activeScene?.overlayPosition === 'center'
      ? 'top-1/2 -translate-y-1/2'
      : 'bottom-12';

  const subPosClass =
    subtitleStyle.position === 'top'
      ? 'top-10'
      : subtitleStyle.position === 'center'
      ? 'top-1/2 -translate-y-1/2'
      : 'bottom-5';

  // Active word index for karaoke-style highlighting during playback
  const highlightedWordIndex = useMemo(() => {
    if (!activeSubtitleCue || !subtitleStyle.highlightActiveWord) return -1;
    const words = activeSubtitleCue.text.trim().split(/\s+/);
    if (words.length <= 1) return 0;
    const dur = Math.max(0.1, activeSubtitleCue.endSec - activeSubtitleCue.startSec);
    const ratio = Math.min(0.99, Math.max(0, (playheadSec - activeSubtitleCue.startSec) / dur));
    return Math.floor(ratio * words.length);
  }, [activeSubtitleCue, subtitleStyle.highlightActiveWord, playheadSec]);

  const activeTextLayerClip = useMemo(() => {
    return (
      project.clips.find(
        (c) =>
          c.trackType === 'text' &&
          playheadSec >= c.startSec &&
          playheadSec < c.startSec + c.durationSec
      ) || null
    );
  }, [project.clips, playheadSec]);

  const logoAsset = useMemo(
    () => mediaAssets.find((m) => m.id === brandKit.logoAssetId) || null,
    [mediaAssets, brandKit.logoAssetId]
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {activeAudioAsset && (
        <audio ref={audioRef} src={activeAudioAsset.url} className="hidden" />
      )}

      {/* Upper Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT PANEL */}
        <div
          style={{ width: leftWidth }}
          className="shrink-0 bg-[#0d111a] border-r border-[#1e2536] flex flex-col min-h-0"
        >
          <div className="flex border-b border-[#1e2536] text-[11px] font-medium">
            {(
              [
                { id: 'scenes', label: 'Scenes' },
                { id: 'script', label: 'AI Script' },
                { id: 'media', label: 'Media' },
                { id: 'history', label: 'History' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setLeftTab(tab.id)}
                className={`flex-1 py-2.5 transition-colors whitespace-nowrap ${
                  leftTab === tab.id
                    ? 'text-blue-400 border-b-2 border-blue-500 bg-[#121725]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {leftTab === 'scenes' && (
              <>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-slate-300">
                    Storyboard ({project.scenes.length})
                  </span>
                  <button
                    onClick={addScene}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 text-blue-300 hover:bg-blue-600/30 text-xs font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Scene
                  </button>
                </div>

                {project.scenes.map((scene, idx) => {
                  const selected = scene.id === selectedScene?.id;
                  const attached = mediaAssets.find((m) => m.id === scene.mediaAssetId);
                  return (
                    <div
                      key={scene.id}
                      onClick={() => {
                        setSelectedSceneId(scene.id);
                        setSelectedClipId(null);
                      }}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors space-y-1.5 ${
                        selected
                          ? 'bg-[#151c2e] border-blue-500/60'
                          : 'bg-[#101521] border-[#1e2536] hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {scene.order}. {scene.title}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-blue-300 shrink-0">
                          {scene.durationSec}s
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-2">
                        {scene.visualDescription}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[10px] text-slate-500 truncate max-w-[140px]">
                          {attached ? attached.originalName : 'Title card'}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              moveScene(idx, -1);
                            }}
                            disabled={idx === 0}
                            className="p-1 rounded hover:bg-[#1f273c] text-slate-400 disabled:opacity-30"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              moveScene(idx, 1);
                            }}
                            disabled={idx === project.scenes.length - 1}
                            className="p-1 rounded hover:bg-[#1f273c] text-slate-400 disabled:opacity-30"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteScene(scene.id);
                            }}
                            disabled={project.scenes.length <= 1}
                            className="p-1 rounded hover:bg-rose-500/20 text-rose-400 disabled:opacity-30"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {leftTab === 'script' && (
              <ScriptwriterPanel
                project={project}
                geminiConfigured={geminiConfigured}
                onUpdateScript={(script) => onChangeProject((p) => ({ ...p, script }))}
                onConvertScriptToStoryboard={convertScriptToStoryboard}
              />
            )}

            {leftTab === 'media' && (
              <div className="space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="video/*,image/*,audio/*"
                  className="hidden"
                  onChange={(e) => void handleUploadFiles(e.target.files)}
                />
                <button
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30 text-xs font-semibold"
                >
                  <Upload className="w-4 h-4" />
                  {uploading ? 'Uploading...' : 'Upload Video / Image / Audio'}
                </button>

                {mediaAssets.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-6">
                    No media uploaded yet.
                  </p>
                ) : (
                  mediaAssets.map((asset) => (
                    <div
                      key={asset.id}
                      className="p-2.5 rounded-lg bg-[#101521] border border-[#1e2536] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-white truncate">
                          {asset.originalName}
                        </span>
                        <span className="text-[10px] uppercase text-slate-400 shrink-0">
                          {asset.kind}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => assignMediaToProject(asset)}
                          className="flex-1 py-1 rounded bg-blue-600/20 hover:bg-blue-600/35 text-[11px] font-medium text-blue-300"
                        >
                          {asset.kind === 'audio' ? 'Add to Audio Track' : 'Attach to Scene'}
                        </button>
                        <button
                          onClick={() => void onDeleteMedia(asset.id)}
                          className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
                          title="Delete media"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {leftTab === 'history' && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-blue-400" />
                  Saved Snapshots ({historyEntries.length})
                </div>
                {historyEntries.length === 0 ? (
                  <p className="text-xs text-slate-500">Save the project to create snapshots.</p>
                ) : (
                  historyEntries.map((h) => (
                    <div
                      key={h.snapshotId}
                      className="p-2.5 rounded-lg bg-[#101521] border border-[#1e2536] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs text-white truncate">{h.name}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          {new Date(h.savedAt).toLocaleTimeString()} · {h.sceneCount} scenes
                        </div>
                      </div>
                      <button
                        onClick={() => void onRestoreHistory(h.snapshotId)}
                        className="px-2 py-1 rounded bg-blue-600/20 text-blue-300 hover:bg-blue-600/35 text-[11px]"
                      >
                        Restore
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <ResizeHandle
          direction="vertical"
          onResize={(d) => setLeftWidth((w) => Math.max(240, Math.min(480, w + d)))}
        />

        {/* CENTER VIDEO STAGE */}
        <div className="flex-1 bg-[#07090e] flex flex-col min-w-0 min-h-0">
          <div className="flex-1 flex items-center justify-center p-4 min-h-0">
            <div
              className={`${stageAspectClass} rounded-xl bg-black border border-[#252f49] shadow-2xl flex items-center justify-center relative overflow-hidden`}
            >
              <div className="absolute top-2.5 left-2.5 z-20 px-2 py-0.5 rounded bg-black/70 text-[10px] font-mono tabular-nums text-slate-300">
                {project.width}×{project.height} · {project.fps}fps
              </div>

              {logoAsset && (
                <img
                  src={logoAsset.url}
                  alt={brandKit.brandName}
                  referrerPolicy="no-referrer"
                  style={{ opacity: brandKit.watermarkOpacity }}
                  className="absolute top-3 right-3 z-20 h-8 w-auto object-contain pointer-events-none"
                />
              )}

              {activeMedia?.kind === 'video' ? (
                <video
                  ref={videoRef}
                  src={activeMedia.url}
                  className={`w-full h-full ${
                    activeScene?.fitMode === 'cover' ? 'object-cover' : 'object-contain'
                  }`}
                  playsInline
                />
              ) : activeMedia?.kind === 'image' ? (
                <img
                  src={activeMedia.url}
                  alt={activeScene?.title || 'Scene visual'}
                  referrerPolicy="no-referrer"
                  className={`w-full h-full ${
                    activeScene?.fitMode === 'cover' ? 'object-cover' : 'object-contain'
                  }`}
                />
              ) : activeScene ? (
                <div className="p-6 text-center space-y-2 max-w-md">
                  <div className="text-xs font-semibold text-violet-400">
                    Scene {activeScene.order}
                  </div>
                  <div className="text-lg font-bold text-white">{activeScene.title}</div>
                  <p className="text-xs text-slate-300">{activeScene.visualDescription}</p>
                </div>
              ) : null}

              {/* Text Overlay Layer */}
              {(activeScene?.overlayText || activeTextLayerClip?.overlayText) && (
                <div
                  className={`absolute left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-lg bg-black/60 font-semibold text-center max-w-[85%] ${overlayPosClass}`}
                  style={{
                    color: activeScene?.overlayColor || '#ffffff',
                    fontSize: `${Math.max(
                      12,
                      Math.round((activeScene?.overlaySize || 38) * 0.45)
                    )}px`,
                  }}
                >
                  {activeScene?.overlayText || activeTextLayerClip?.overlayText}
                </div>
              )}

              {/* Live Subtitle Layer */}
              {activeSubtitleCue && (
                <div
                  className={`absolute left-1/2 -translate-x-1/2 z-20 px-3.5 py-1.5 rounded-lg text-center max-w-[88%] ${subPosClass}`}
                  style={{
                    backgroundColor: `${subtitleStyle.bgColor}cc`,
                    fontFamily: subtitleStyle.fontFamily,
                    fontSize: `${Math.max(12, Math.round(subtitleStyle.fontSize * 0.52))}px`,
                  }}
                >
                  {subtitleStyle.highlightActiveWord ? (
                    <span className="leading-snug">
                      {activeSubtitleCue.text
                        .trim()
                        .split(/\s+/)
                        .map((word, idx) => (
                          <span
                            key={idx}
                            style={{
                              color:
                                idx === highlightedWordIndex
                                  ? '#60a5fa'
                                  : subtitleStyle.textColor,
                            }}
                            className={idx === highlightedWordIndex ? 'font-bold' : ''}
                          >
                            {word}{' '}
                          </span>
                        ))}
                    </span>
                  ) : (
                    <span style={{ color: subtitleStyle.textColor }}>
                      {activeSubtitleCue.text}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="h-10 shrink-0 border-t border-[#1c2233] bg-[#0b0f18] px-4 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="p-1.5 rounded-lg bg-blue-600/20 text-blue-300 hover:bg-blue-600/35"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              </button>
              <span className="font-mono tabular-nums text-slate-300">
                {playheadSec.toFixed(1)}s / {totalDuration.toFixed(1)}s
              </span>
              <button
                onClick={splitActiveSceneAtPlayhead}
                title="Split active scene at playhead"
                className="ml-2 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#151b2b] hover:bg-[#1e263b] text-slate-200"
              >
                <Scissors className="w-3.5 h-3.5 text-violet-400" /> Split at Playhead
              </button>
            </div>
            <span className="text-[11px] text-slate-500">Synchronized HTML5 Preview</span>
          </div>
        </div>

        <ResizeHandle
          direction="vertical"
          onResize={(d) => setRightWidth((w) => Math.max(250, Math.min(440, w - d)))}
        />

        {/* RIGHT PROPERTIES & SUBTITLES INSPECTOR */}
        <div
          style={{ width: rightWidth }}
          className="shrink-0 bg-[#0d111a] border-l border-[#1e2536] flex flex-col min-h-0"
        >
          <div className="flex border-b border-[#1e2536] text-[11px] font-medium">
            <button
              onClick={() => setRightTab('inspector')}
              className={`flex-1 py-2.5 ${
                rightTab === 'inspector'
                  ? 'text-blue-400 border-b-2 border-blue-500 bg-[#121725]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Scene & Clip
            </button>
            <button
              onClick={() => setRightTab('subtitles')}
              className={`flex-1 py-2.5 ${
                rightTab === 'subtitles'
                  ? 'text-blue-400 border-b-2 border-blue-500 bg-[#121725]'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Subtitles ({project.subtitles?.length || 0})
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
            {rightTab === 'inspector' && selectedClip && !selectedClip.sceneId ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">Timeline Layer Clip</span>
                  <button
                    onClick={() => {
                      onChangeProject((prev) => ({
                        ...prev,
                        clips: prev.clips.filter((c) => c.id !== selectedClip.id),
                      }));
                      setSelectedClipId(null);
                    }}
                    className="text-rose-400 hover:underline text-[11px]"
                  >
                    Remove Clip
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Clip Title</label>
                  <input
                    value={selectedClip.title}
                    onChange={(e) =>
                      onChangeProject((prev) => ({
                        ...prev,
                        clips: prev.clips.map((c) =>
                          c.id === selectedClip.id ? { ...c, title: e.target.value } : c
                        ),
                      }))
                    }
                    className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Start (sec)</label>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={selectedClip.startSec}
                      onChange={(e) =>
                        onChangeProject((prev) => ({
                          ...prev,
                          clips: prev.clips.map((c) =>
                            c.id === selectedClip.id
                              ? { ...c, startSec: Math.max(0, Number(e.target.value) || 0) }
                              : c
                          ),
                        }))
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Duration (sec)</label>
                    <input
                      type="number"
                      min={1}
                      step={0.5}
                      value={selectedClip.durationSec}
                      onChange={(e) =>
                        onChangeProject((prev) => ({
                          ...prev,
                          clips: prev.clips.map((c) =>
                            c.id === selectedClip.id
                              ? { ...c, durationSec: Math.max(0.5, Number(e.target.value) || 1) }
                              : c
                          ),
                        }))
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white tabular-nums"
                    />
                  </div>
                </div>

                {(selectedClip.trackType === 'audio' || selectedClip.trackType === 'voiceover') && (
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                      <span>Volume</span>
                      <span className="font-mono tabular-nums">
                        {Math.round((selectedClip.volume ?? 0.85) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1.5}
                      step={0.05}
                      value={selectedClip.volume ?? 0.85}
                      onChange={(e) =>
                        onChangeProject((prev) => ({
                          ...prev,
                          clips: prev.clips.map((c) =>
                            c.id === selectedClip.id
                              ? { ...c, volume: Number(e.target.value) }
                              : c
                          ),
                        }))
                      }
                      className="w-full accent-blue-500"
                    />
                  </div>
                )}

                {(selectedClip.trackType === 'audio' || selectedClip.trackType === 'voiceover') && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">
                      Trim Start (sec)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={selectedClip.trimStartSec ?? 0}
                      onChange={(e) =>
                        onChangeProject((prev) => ({
                          ...prev,
                          clips: prev.clips.map((c) =>
                            c.id === selectedClip.id
                              ? {
                                  ...c,
                                  trimStartSec: Math.max(0, Number(e.target.value) || 0),
                                }
                              : c
                          ),
                        }))
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white tabular-nums"
                    />
                    <p className="text-[10px] text-slate-500 mt-1">
                      Seconds to remove from the beginning of this audio clip.
                    </p>
                  </div>
                )}

                {(selectedClip.trackType === 'audio' || selectedClip.trackType === 'voiceover') && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Fade In (sec)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={selectedClip.fadeInSec ?? 0}
                        onChange={(e) =>
                          onChangeProject((prev) => ({
                            ...prev,
                            clips: prev.clips.map((c) =>
                              c.id === selectedClip.id
                                ? { ...c, fadeInSec: Math.max(0, Number(e.target.value) || 0) }
                                : c
                            ),
                          }))
                        }
                        className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        Fade Out (sec)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={selectedClip.fadeOutSec ?? 0}
                        onChange={(e) =>
                          onChangeProject((prev) => ({
                            ...prev,
                            clips: prev.clips.map((c) =>
                              c.id === selectedClip.id
                                ? { ...c, fadeOutSec: Math.max(0, Number(e.target.value) || 0) }
                                : c
                            ),
                          }))
                        }
                        className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white tabular-nums"
                      />
                    </div>
                    <p className="col-span-2 text-[10px] text-slate-500 -mt-1">
                      Gradually raise the volume at the beginning and lower it at the end.
                    </p>
                  </div>
                )}

                {selectedClip.trackType === 'text' && (
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Overlay Text</label>
                    <input
                      value={selectedClip.overlayText || ''}
                      onChange={(e) =>
                        onChangeProject((prev) => ({
                          ...prev,
                          clips: prev.clips.map((c) =>
                            c.id === selectedClip.id ? { ...c, overlayText: e.target.value } : c
                          ),
                        }))
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>
                )}
              </div>
            ) : rightTab === 'inspector' && selectedScene ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Scene Title</label>
                  <input
                    value={selectedScene.title}
                    onChange={(e) => updateScene(selectedScene.id, { title: e.target.value })}
                    className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Attached Visual Media
                  </label>
                  <select
                    value={selectedScene.mediaAssetId || ''}
                    onChange={(e) => {
                      const asset = mediaAssets.find((m) => m.id === e.target.value);
                      updateScene(selectedScene.id, {
                        mediaAssetId: asset?.id,
                        mediaUrl: asset?.url,
                        mediaKind:
                          asset?.kind === 'video' || asset?.kind === 'image'
                            ? asset.kind
                            : undefined,
                      });
                    }}
                    className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-white"
                  >
                    <option value="">Storyboard Title Card</option>
                    {mediaAssets
                      .filter((m) => m.kind === 'video' || m.kind === 'image')
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.originalName} ({m.kind})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Duration (sec)</label>
                    <input
                      type="number"
                      min={1}
                      max={300}
                      value={selectedScene.durationSec}
                      onChange={(e) =>
                        updateScene(selectedScene.id, {
                          durationSec: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Trim Start (sec)</label>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={selectedScene.trimStartSec || 0}
                      onChange={(e) =>
                        updateScene(selectedScene.id, {
                          trimStartSec: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Speed</label>
                    <select
                      value={selectedScene.speed || 1}
                      onChange={(e) =>
                        updateScene(selectedScene.id, { speed: Number(e.target.value) })
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-white"
                    >
                      <option value={0.5}>0.5x Slow</option>
                      <option value={1}>1.0x Normal</option>
                      <option value={1.5}>1.5x Fast</option>
                      <option value={2}>2.0x Fast</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Transition</label>
                    <select
                      value={selectedScene.transition}
                      onChange={(e) =>
                        updateScene(selectedScene.id, {
                          transition: e.target.value as SceneItem['transition'],
                        })
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-white"
                    >
                      <option value="none">None</option>
                      <option value="fade">Fade</option>
                      <option value="crossfade">Crossfade</option>
                      <option value="slide">Slide</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Crop / Fit</label>
                    <select
                      value={selectedScene.fitMode || 'contain'}
                      onChange={(e) =>
                        updateScene(selectedScene.id, {
                          fitMode: e.target.value as 'contain' | 'cover',
                        })
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-white"
                    >
                      <option value="contain">Fit Frame</option>
                      <option value="cover">Fill / Crop</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Fade In (sec)</label>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      step={0.5}
                      value={selectedScene.fadeInSec || 0}
                      onChange={(e) =>
                        updateScene(selectedScene.id, {
                          fadeInSec: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-white tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    On-Screen Text Overlay
                  </label>
                  <input
                    value={selectedScene.overlayText || ''}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { overlayText: e.target.value })
                    }
                    placeholder="Optional headline overlay..."
                    className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Overlay Position</label>
                    <select
                      value={selectedScene.overlayPosition || 'center'}
                      onChange={(e) =>
                        updateScene(selectedScene.id, {
                          overlayPosition: e.target.value as 'top' | 'center' | 'bottom',
                        })
                      }
                      className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2 py-1.5 text-white"
                    >
                      <option value="top">Top</option>
                      <option value="center">Center</option>
                      <option value="bottom">Bottom</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Text Color</label>
                    <input
                      type="color"
                      value={selectedScene.overlayColor || '#ffffff'}
                      onChange={(e) =>
                        updateScene(selectedScene.id, { overlayColor: e.target.value })
                      }
                      className="h-8 w-full rounded bg-[#121723] border border-[#232b3f] cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Visual Description
                  </label>
                  <textarea
                    rows={2}
                    value={selectedScene.visualDescription}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { visualDescription: e.target.value })
                    }
                    className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Narration / Voiceover Text
                  </label>
                  <textarea
                    rows={3}
                    value={selectedScene.narration}
                    onChange={(e) =>
                      updateScene(selectedScene.id, { narration: e.target.value })
                    }
                    className="w-full bg-[#121723] border border-[#232b3f] rounded-lg px-2.5 py-1.5 text-white resize-none"
                  />
                </div>
              </div>
            ) : rightTab === 'subtitles' ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <button
                    onClick={generateSubtitlesFromNarration}
                    className="w-full py-2 rounded-lg bg-blue-600/20 border border-blue-500/40 text-blue-300 hover:bg-blue-600/30 font-medium"
                  >
                    Sync Subtitles from Scene Narration
                  </button>

                  <div className="p-2.5 rounded-lg bg-[#101521] border border-[#1e2536] space-y-2">
                    <div className="text-[11px] font-semibold text-slate-300">
                      Speech-to-Text Transcription
                    </div>
                    <select
                      value={transcribeAssetId}
                      onChange={(e) => setTranscribeAssetId(e.target.value)}
                      className="w-full bg-[#090c13] border border-[#232b3f] rounded px-2 py-1.5 text-white"
                    >
                      <option value="">Choose audio or video file...</option>
                      {mediaAssets
                        .filter((m) => m.kind === 'audio' || m.kind === 'video')
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.originalName}
                          </option>
                        ))}
                    </select>
                    <button
                      disabled={transcribing || !transcribeAssetId}
                      onClick={() => void transcribeSelectedAudio()}
                      className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-violet-600/25 border border-violet-500/40 text-violet-200 disabled:opacity-40"
                    >
                      {transcribing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {transcribing ? 'Transcribing...' : 'Auto-Transcribe Audio'}
                    </button>
                  </div>

                  <a
                    href={`/api/projects/${project.id}/subtitles.srt`}
                    download={`${project.id}.srt`}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-[#151b2b] border border-[#232b3f] text-slate-200 hover:bg-[#1d253a]"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Subtitles (.SRT)
                  </a>
                </div>

                {/* Subtitle Style Controls */}
                <div className="space-y-2 pt-2 border-t border-[#1e2536]">
                  <div className="text-[11px] font-semibold text-slate-300">Subtitle Styling</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Position</label>
                      <select
                        value={subtitleStyle.position}
                        onChange={(e) =>
                          onChangeProject((p) => ({
                            ...p,
                            subtitleStyle: {
                              ...subtitleStyle,
                              position: e.target.value as 'top' | 'center' | 'bottom',
                            },
                          }))
                        }
                        className="w-full bg-[#121723] border border-[#232b3f] rounded px-2 py-1 text-white"
                      >
                        <option value="bottom">Bottom</option>
                        <option value="center">Center</option>
                        <option value="top">Top</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Font Size</label>
                      <input
                        type="number"
                        min={16}
                        max={64}
                        value={subtitleStyle.fontSize}
                        onChange={(e) =>
                          onChangeProject((p) => ({
                            ...p,
                            subtitleStyle: {
                              ...subtitleStyle,
                              fontSize: Number(e.target.value) || 28,
                            },
                          }))
                        }
                        className="w-full bg-[#121723] border border-[#232b3f] rounded px-2 py-1 text-white tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Text Color</label>
                      <input
                        type="color"
                        value={subtitleStyle.textColor}
                        onChange={(e) =>
                          onChangeProject((p) => ({
                            ...p,
                            subtitleStyle: { ...subtitleStyle, textColor: e.target.value },
                          }))
                        }
                        className="h-7 w-full rounded bg-[#121723] border border-[#232b3f]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] text-slate-400 mb-1">Background</label>
                      <input
                        type="color"
                        value={subtitleStyle.bgColor}
                        onChange={(e) =>
                          onChangeProject((p) => ({
                            ...p,
                            subtitleStyle: { ...subtitleStyle, bgColor: e.target.value },
                          }))
                        }
                        className="h-7 w-full rounded bg-[#121723] border border-[#232b3f]"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={subtitleStyle.highlightActiveWord}
                      onChange={(e) =>
                        onChangeProject((p) => ({
                          ...p,
                          subtitleStyle: {
                            ...subtitleStyle,
                            highlightActiveWord: e.target.checked,
                          },
                        }))
                      }
                      className="accent-blue-500"
                    />
                    Highlight active spoken word
                  </label>
                </div>

                {/* Cue List */}
                <div className="space-y-2 pt-2 border-t border-[#1e2536]">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-slate-300">
                      Subtitle Cues
                    </span>
                    <button
                      onClick={() =>
                        updateSubtitles([
                          ...(project.subtitles || []),
                          {
                            id: `sub_${Date.now().toString(36)}`,
                            startSec: Number(playheadSec.toFixed(1)),
                            endSec: Number((playheadSec + 3).toFixed(1)),
                            text: 'New caption',
                          },
                        ])
                      }
                      className="text-[11px] text-blue-400 hover:underline"
                    >
                      + Add Cue
                    </button>
                  </div>

                  {(project.subtitles || []).map((cue) => (
                    <div
                      key={cue.id}
                      className="p-2 rounded-lg bg-[#101521] border border-[#1e2536] space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <input
                          type="number"
                          step={0.1}
                          value={cue.startSec}
                          onChange={(e) =>
                            updateSubtitles(
                              (project.subtitles || []).map((c) =>
                                c.id === cue.id
                                  ? { ...c, startSec: Number(e.target.value) || 0 }
                                  : c
                              )
                            )
                          }
                          className="w-16 bg-[#090c13] border border-[#232b3f] rounded px-1.5 py-0.5 text-white tabular-nums"
                        />
                        <span className="text-slate-500">→</span>
                        <input
                          type="number"
                          step={0.1}
                          value={cue.endSec}
                          onChange={(e) =>
                            updateSubtitles(
                              (project.subtitles || []).map((c) =>
                                c.id === cue.id
                                  ? { ...c, endSec: Number(e.target.value) || 0 }
                                  : c
                              )
                            )
                          }
                          className="w-16 bg-[#090c13] border border-[#232b3f] rounded px-1.5 py-0.5 text-white tabular-nums"
                        />
                        <button
                          onClick={() =>
                            updateSubtitles(
                              (project.subtitles || []).filter((c) => c.id !== cue.id)
                            )
                          }
                          className="ml-auto text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={cue.text}
                        onChange={(e) =>
                          updateSubtitles(
                            (project.subtitles || []).map((c) =>
                              c.id === cue.id ? { ...c, text: e.target.value } : c
                            )
                          )
                        }
                        className="w-full bg-[#090c13] border border-[#232b3f] rounded px-2 py-1 text-[11px] text-white resize-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Select a scene or clip to inspect.</p>
            )}
          </div>
        </div>
      </div>

      <ResizeHandle
        direction="horizontal"
        onResize={(d) => setTimelineHeight((h) => Math.max(170, Math.min(400, h - d)))}
      />

      {/* BOTTOM MULTI-TRACK TIMELINE */}
      <div
        style={{ height: timelineHeight }}
        className="shrink-0 bg-[#0b0f18] border-t border-[#1e2536] flex flex-col min-h-0"
      >
        <div className="h-9 shrink-0 px-3 border-b border-[#1b2234] flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold text-slate-300">Multi-Track Timeline</span>
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={0.1}
              value={playheadSec}
              onChange={(e) => setPlayheadSec(Number(e.target.value))}
              className="w-44 accent-blue-500"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPxPerSec((z) => Math.max(12, z - 4))}
              className="p-1 rounded hover:bg-[#192033] text-slate-400"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-[11px] font-mono tabular-nums text-slate-400 w-12 text-center">
              {pxPerSec}px/s
            </span>
            <button
              onClick={() => setPxPerSec((z) => Math.min(60, z + 4))}
              className="p-1 rounded hover:bg-[#192033] text-slate-400"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto relative">
          <div className="min-w-max">
            {TRACK_DEFINITIONS.map((track) => {
              const Icon = track.icon;
              const clips = project.clips.filter((c) => c.trackType === track.type);
              return (
                <div key={track.type} className="flex border-b border-[#171d2c] h-9">
                  <div className="w-44 shrink-0 sticky left-0 z-10 bg-[#0e131f] border-r border-[#1e2536] px-2.5 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
                      <Icon className="w-3.5 h-3.5 text-slate-400" />
                      {track.label}
                    </span>
                    {track.type !== 'video' && track.type !== 'image' && (
                      <button
                        onClick={() => addCustomTrackClip(track.type)}
                        title={`Add ${track.label} clip`}
                        className="p-0.5 rounded hover:bg-[#1e263b] text-slate-400 hover:text-white"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div
                    className="relative flex-1 bg-[#090d14]"
                    style={{ width: Math.max(850, totalDuration * pxPerSec + 140) }}
                  >
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-violet-400 z-20 pointer-events-none"
                      style={{ left: playheadSec * pxPerSec }}
                    />
                    {clips.map((clip) => (
                      <div
                        key={clip.id}
                        onClick={() => {
                          if (clip.sceneId) {
                            setSelectedSceneId(clip.sceneId);
                            setSelectedClipId(null);
                          } else {
                            setSelectedClipId(clip.id);
                            setRightTab('inspector');
                          }
                          setPlayheadSec(clip.startSec);
                        }}
                        style={{
                          left: clip.startSec * pxPerSec,
                          width: Math.max(28, clip.durationSec * pxPerSec - 2),
                        }}
                        className={`absolute top-1 bottom-1 rounded border px-2 flex items-center justify-between text-[11px] font-medium cursor-pointer truncate ${
                          track.badgeColor
                        } ${
                          (clip.sceneId && clip.sceneId === selectedScene?.id) ||
                          clip.id === selectedClipId
                            ? 'ring-1 ring-white/75'
                            : ''
                        }`}
                      >
                        <span className="truncate">{clip.title}</span>
                        <span className="text-[10px] font-mono tabular-nums opacity-75 ml-1">
                          {clip.durationSec}s
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
