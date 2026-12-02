import type {
  AspectRatio,
  ExportJobStatus,
  ExportRequest,
  MediaAsset,
  MediaCategory,
  ProjectHistoryEntry,
  ProjectSummary,
  ScriptDocument,
  SubtitleCue,
  SystemHealth,
  VideoProject,
  WorkspaceSettings,
} from '../../shared/types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const isForm = options?.body instanceof FormData;
  const res = await fetch(url, {
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // System & Settings
  getSystemHealth: () => request<SystemHealth>('/api/system/health'),
  getSettings: () => request<{ settings: WorkspaceSettings }>('/api/settings'),
  saveSettings: (patch: Partial<WorkspaceSettings>) =>
    request<{ settings: WorkspaceSettings }>('/api/settings', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),

  // Projects
  listProjects: () => request<{ projects: ProjectSummary[] }>('/api/projects'),
  getProject: (id: string) => request<{ project: VideoProject }>(`/api/projects/${id}`),
  createProject: (payload: {
    name: string;
    description?: string;
    aspectRatio: AspectRatio;
    width?: number;
    height?: number;
    fps?: 24 | 30 | 60;
    templateId?: string;
    starterScenes?: Array<{
      title: string;
      visualDescription: string;
      narration: string;
      durationSec: number;
    }>;
  }) =>
    request<{ project: VideoProject }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  saveProject: (id: string, project: VideoProject, snapshot = true) =>
    request<{ project: VideoProject }>(`/api/projects/${id}?snapshot=${snapshot}`, {
      method: 'PUT',
      body: JSON.stringify(project),
    }),
  renameProject: (id: string, name: string) =>
    request<{ project: VideoProject }>(`/api/projects/${id}/rename`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    }),
  duplicateProject: (id: string) =>
    request<{ project: VideoProject }>(`/api/projects/${id}/duplicate`, {
      method: 'POST',
    }),
  deleteProject: (id: string) =>
    request<{ deleted: boolean }>(`/api/projects/${id}`, {
      method: 'DELETE',
    }),
  listHistory: (id: string) =>
    request<{ history: ProjectHistoryEntry[] }>(`/api/projects/${id}/history`),
  restoreHistory: (id: string, snapshotId: string) =>
    request<{ project: VideoProject }>(`/api/projects/${id}/history/${snapshotId}/restore`, {
      method: 'POST',
    }),

  // Media Library
  listMedia: () => request<{ assets: MediaAsset[] }>('/api/media'),
  uploadMedia: (file: File, category: MediaCategory = 'upload') => {
    const form = new FormData();
    form.append('file', file);
    form.append('category', category);
    return request<{ asset: MediaAsset }>('/api/media/upload', {
      method: 'POST',
      body: form,
    });
  },
  deleteMedia: (id: string) =>
    request<{ deleted: boolean }>(`/api/media/${id}`, {
      method: 'DELETE',
    }),

  // AI Scriptwriter & Storyboard
  generateScript: (payload: {
    topic: string;
    targetAudience: string;
    targetDurationSec: number;
    tone: string;
    language: string;
    format: string;
    platform: string;
  }) =>
    request<{ script: ScriptDocument }>('/api/ai/script', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  regenerateScriptSection: (payload: {
    script: ScriptDocument;
    section: 'title' | 'openingHook' | 'completeNarration' | 'closingCta' | 'scene';
    sceneNumber?: number;
    instruction?: string;
  }) =>
    request<{ updatedText?: string; updatedScene?: ScriptDocument['scenes'][number] }>(
      '/api/ai/script/regenerate-section',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),

  // AI Voice Studio & Transcription
  generateVoiceover: (payload: {
    text: string;
    voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
    accent: string;
    emotion: string;
    speed: number;
    language: string;
    label?: string;
  }) =>
    request<{ asset: MediaAsset }>('/api/ai/voice', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  transcribeMedia: (payload: { mediaAssetId: string; language?: string }) =>
    request<{ cues: SubtitleCue[] }>('/api/ai/transcribe', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Video Export
  startExport: (projectId: string, payload: ExportRequest) =>
    request<{ job: ExportJobStatus }>(`/api/export/${projectId}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getExportJob: (jobId: string) =>
    request<{ job: ExportJobStatus }>(`/api/export/jobs/${jobId}`),
};
