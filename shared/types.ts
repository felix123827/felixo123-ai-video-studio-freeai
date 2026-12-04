export type NavSection =
  | 'home'
  | 'projects'
  | 'create'
  | 'ai-video'
  | 'ai-image'
  | 'ai-voice'
  | 'ai-providers'
  | 'templates'
  | 'media'
  | 'brand-kit'
  | 'settings'
  | 'help';

export type AspectRatio = '16:9' | '9:16' | '1:1' | 'custom';

export type TrackType = 'video' | 'image' | 'audio' | 'voiceover' | 'subtitle' | 'text';

export type MediaKind = 'video' | 'image' | 'audio';

export type MediaCategory = 'upload' | 'voiceover' | 'music' | 'logo' | 'generated';

export interface MediaAsset {
  id: string;
  originalName: string;
  storedName: string;
  mimeType: string;
  kind: MediaKind;
  category: MediaCategory;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

export interface TimelineClip {
  id: string;
  trackType: TrackType;
  title: string;
  startSec: number;
  durationSec: number;
  sceneId?: string;
  mediaAssetId?: string;
  mediaUrl?: string;
  mediaKind?: MediaKind;
  trimStartSec?: number;
  speed?: number;
  volume?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  overlayText?: string;
  color: string;
}

export interface SceneItem {
  id: string;
  order: number;
  title: string;
  narration: string;
  visualDescription: string;
  visualInstructions?: string;
  durationSec: number;
  transition: 'none' | 'fade' | 'crossfade' | 'slide';
  mediaAssetId?: string;
  mediaUrl?: string;
  mediaKind?: 'video' | 'image';
  trimStartSec?: number;
  speed?: number;
  volume?: number;
  fadeInSec?: number;
  fadeOutSec?: number;
  fitMode?: 'contain' | 'cover';
  overlayText?: string;
  overlayColor?: string;
  overlaySize?: number;
  overlayPosition?: 'top' | 'center' | 'bottom';
  backgroundAudio?: string;
}

export interface SubtitleCue {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface SubtitleStyle {
  fontFamily: string;
  fontSize: number;
  textColor: string;
  bgColor: string;
  position: 'top' | 'center' | 'bottom';
  highlightActiveWord: boolean;
}

export interface ScriptSceneDraft {
  sceneNumber: number;
  title: string;
  narration: string;
  visualDescription: string;
  visualInstructions: string;
  voiceoverText: string;
  durationSec: number;
  transition: 'none' | 'fade' | 'crossfade' | 'slide';
}

export interface ScriptDocument {
  topic: string;
  targetAudience: string;
  targetDurationSec: number;
  tone: string;
  language: string;
  format: string;
  platform: string;
  title: string;
  openingHook: string;
  completeNarration: string;
  closingCta: string;
  scenes: ScriptSceneDraft[];
  generatedAt: string;
}

export interface VideoProject {
  id: string;
  name: string;
  description: string;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  fps: 24 | 30 | 60;
  thumbnailColor: string;
  templateId?: string;
  script?: ScriptDocument;
  subtitles?: SubtitleCue[];
  subtitleStyle?: SubtitleStyle;
  scenes: SceneItem[];
  clips: TimelineClip[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  description: string;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  fps: 24 | 30 | 60;
  thumbnailColor: string;
  sceneCount: number;
  totalDurationSec: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectHistoryEntry {
  snapshotId: string;
  savedAt: string;
  name: string;
  sceneCount: number;
}

export interface BrandKit {
  brandName: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  logoAssetId?: string;
  watermarkOpacity: number;
}

export interface WorkspaceSettings {
  defaultAspectRatio: AspectRatio;
  defaultFps: 24 | 30 | 60;
  defaultExportResolution: '720p' | '1080p' | '4k';
  defaultExportQuality: 'draft' | 'standard' | 'high';
  autosaveEnabled: boolean;
  brandKit: BrandKit;
}

export interface SystemHealth {
  status: 'ok' | 'degraded';
  nodeVersion: string;
  platform: string;
  totalRamGb: number;
  freeRamGb: number;
  storageWritable: boolean;
  ffmpegAvailable: boolean;
  ffmpegSource: string;
  ffmpegFilters: {
    drawtext: boolean;
    subtitles: boolean;
  };
  geminiConfigured: boolean;
}

export interface ExportRequest {
  resolution: '360p' | '480p' | '720p' | '1080p' | '4k';
  aspectRatio?: AspectRatio;
  customWidth?: number;
  customHeight?: number;
  fps: 24 | 30 | 60;
  quality: 'draft' | 'standard' | 'high';
  audioBitrate: '128k' | '192k' | '320k';
  burnSubtitles: boolean;
}

export interface ExportJobStatus {
  jobId: string;
  projectId: string;
  status: 'queued' | 'rendering' | 'completed' | 'failed';
  progress: number;
  message: string;
  outputFileName?: string;
  mp4Url?: string;
  srtUrl?: string;
  error?: string;
  createdAt: string;
}
