import fs from 'node:fs/promises';
import { v4 as uuidv4 } from 'uuid';
import { ENV, assertSafeId, resolveConfinedPath } from './config.ts';
import type {
  AspectRatio,
  ProjectHistoryEntry,
  ProjectSummary,
  SceneItem,
  SubtitleCue,
  TimelineClip,
  VideoProject,
} from '../shared/types.ts';

async function atomicWriteJson(targetPath: string, data: unknown): Promise<void> {
  const tempPath = `${targetPath}.${uuidv4()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tempPath, targetPath);
}

export function dimensionsFromAspect(
  aspectRatio: AspectRatio,
  customW?: number,
  customH?: number
): { width: number; height: number } {
  switch (aspectRatio) {
    case '9:16':
      return { width: 1080, height: 1920 };
    case '1:1':
      return { width: 1080, height: 1080 };
    case 'custom':
      return {
        width: Math.max(320, Math.min(3840, customW || 1920)),
        height: Math.max(320, Math.min(3840, customH || 1080)),
      };
    case '16:9':
    default:
      return { width: 1920, height: 1080 };
  }
}

function summarize(project: VideoProject): ProjectSummary {
  const totalDurationSec = project.scenes.reduce((sum, s) => sum + s.durationSec, 0);
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    aspectRatio: project.aspectRatio,
    width: project.width,
    height: project.height,
    fps: project.fps,
    thumbnailColor: project.thumbnailColor,
    sceneCount: project.scenes.length,
    totalDurationSec,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

const THUMB_PALETTE = [
  'from-blue-900/50 via-slate-900 to-violet-900/40',
  'from-indigo-900/50 via-slate-900 to-cyan-900/40',
  'from-slate-800/70 via-slate-900 to-blue-900/50',
  'from-violet-900/50 via-slate-900 to-indigo-900/40',
];

export async function listProjects(): Promise<ProjectSummary[]> {
  const files = await fs.readdir(ENV.PROJECTS_DIR);
  const summaries: ProjectSummary[] = [];

  for (const file of files) {
    if (!file.endsWith('.json')) continue;
    try {
      const filePath = resolveConfinedPath(ENV.PROJECTS_DIR, file);
      const raw = await fs.readFile(filePath, 'utf-8');
      const project = JSON.parse(raw) as VideoProject;
      summaries.push(summarize(project));
    } catch {
      // Skip malformed files cleanly
    }
  }

  return summaries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getProject(id: string): Promise<VideoProject | null> {
  assertSafeId(id);
  const filePath = resolveConfinedPath(ENV.PROJECTS_DIR, `${id}.json`);
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(raw) as VideoProject;
  } catch {
    return null;
  }
}

export async function createProject(input: {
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
}): Promise<VideoProject> {
  const id = `proj_${uuidv4().slice(0, 12)}`;
  const now = new Date().toISOString();
  const dims = dimensionsFromAspect(input.aspectRatio, input.width, input.height);
  const color = THUMB_PALETTE[Math.floor(Math.random() * THUMB_PALETTE.length)];

  const rawScenes = input.starterScenes?.length
    ? input.starterScenes
    : [
        {
          title: 'Opening Hook',
          visualDescription: 'Bold title card over dark studio backdrop',
          narration: 'Welcome to your new video project.',
          durationSec: 5,
        },
      ];

  let cursor = 0;
  const scenes: SceneItem[] = [];
  const clips: TimelineClip[] = [];
  const subtitles: SubtitleCue[] = [];

  rawScenes.forEach((s, index) => {
    const sceneId = `sc_${uuidv4().slice(0, 8)}`;
    scenes.push({
      id: sceneId,
      order: index + 1,
      title: s.title,
      visualDescription: s.visualDescription,
      narration: s.narration,
      durationSec: s.durationSec,
      transition: index === 0 ? 'fade' : 'crossfade',
      fitMode: 'contain',
      volume: 1,
      speed: 1,
      overlayColor: '#ffffff',
      overlaySize: 42,
      overlayPosition: 'center',
    });

    clips.push({
      id: `clip_${sceneId}`,
      trackType: 'video',
      title: s.title,
      startSec: cursor,
      durationSec: s.durationSec,
      sceneId,
      color: '#3b82f6',
    });

    if (s.narration.trim()) {
      subtitles.push({
        id: `sub_${sceneId}`,
        startSec: cursor,
        endSec: cursor + s.durationSec,
        text: s.narration.trim(),
      });
    }

    cursor += s.durationSec;
  });

  const project: VideoProject = {
    id,
    name: input.name.trim(),
    description: (input.description || '').trim(),
    aspectRatio: input.aspectRatio,
    width: dims.width,
    height: dims.height,
    fps: input.fps || 30,
    thumbnailColor: color,
    templateId: input.templateId,
    subtitles,
    subtitleStyle: {
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 28,
      textColor: '#ffffff',
      bgColor: '#090b10',
      position: 'bottom',
      highlightActiveWord: true,
    },
    scenes,
    clips,
    createdAt: now,
    updatedAt: now,
  };

  await atomicWriteJson(resolveConfinedPath(ENV.PROJECTS_DIR, `${id}.json`), project);
  await saveHistorySnapshot(project);
  return project;
}

async function saveHistorySnapshot(project: VideoProject): Promise<void> {
  assertSafeId(project.id);
  const histDir = resolveConfinedPath(ENV.HISTORY_DIR, project.id);
  await fs.mkdir(histDir, { recursive: true });
  const snapshotId = `snap_${Date.now()}`;
  await atomicWriteJson(resolveConfinedPath(histDir, `${snapshotId}.json`), project);

  const entries = (await fs.readdir(histDir)).filter((f) => f.endsWith('.json')).sort();
  if (entries.length > 15) {
    const toDelete = entries.slice(0, entries.length - 15);
    await Promise.all(
      toDelete.map((f) => fs.unlink(resolveConfinedPath(histDir, f)).catch(() => undefined))
    );
  }
}

export async function saveProject(
  id: string,
  payload: Partial<VideoProject>,
  createSnapshot = true
): Promise<VideoProject | null> {
  const existing = await getProject(id);
  if (!existing) return null;

  const updated: VideoProject = {
    ...existing,
    ...payload,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };

  await atomicWriteJson(resolveConfinedPath(ENV.PROJECTS_DIR, `${id}.json`), updated);
  if (createSnapshot) {
    await saveHistorySnapshot(updated);
  }
  return updated;
}

export async function renameProject(id: string, name: string): Promise<VideoProject | null> {
  return saveProject(id, { name: name.trim() }, false);
}

export async function duplicateProject(id: string): Promise<VideoProject | null> {
  const existing = await getProject(id);
  if (!existing) return null;

  const newId = `proj_${uuidv4().slice(0, 12)}`;
  const now = new Date().toISOString();
  const clone: VideoProject = {
    ...existing,
    id: newId,
    name: `${existing.name} (Copy)`,
    createdAt: now,
    updatedAt: now,
  };

  await atomicWriteJson(resolveConfinedPath(ENV.PROJECTS_DIR, `${newId}.json`), clone);
  await saveHistorySnapshot(clone);
  return clone;
}

export async function deleteProject(id: string): Promise<boolean> {
  assertSafeId(id);
  const filePath = resolveConfinedPath(ENV.PROJECTS_DIR, `${id}.json`);
  try {
    await fs.unlink(filePath);
    const histDir = resolveConfinedPath(ENV.HISTORY_DIR, id);
    await fs.rm(histDir, { recursive: true, force: true });
    return true;
  } catch {
    return false;
  }
}

export async function listHistory(id: string): Promise<ProjectHistoryEntry[]> {
  assertSafeId(id);
  const histDir = resolveConfinedPath(ENV.HISTORY_DIR, id);
  try {
    const files = (await fs.readdir(histDir)).filter((f) => f.endsWith('.json')).sort().reverse();
    const list: ProjectHistoryEntry[] = [];
    for (const file of files) {
      const raw = await fs.readFile(resolveConfinedPath(histDir, file), 'utf-8');
      const snap = JSON.parse(raw) as VideoProject;
      list.push({
        snapshotId: file.replace('.json', ''),
        savedAt: snap.updatedAt,
        name: snap.name,
        sceneCount: snap.scenes.length,
      });
    }
    return list;
  } catch {
    return [];
  }
}

export async function restoreHistory(id: string, snapshotId: string): Promise<VideoProject | null> {
  assertSafeId(id);
  assertSafeId(snapshotId);
  const snapPath = resolveConfinedPath(ENV.HISTORY_DIR, id, `${snapshotId}.json`);
  try {
    const raw = await fs.readFile(snapPath, 'utf-8');
    const snap = JSON.parse(raw) as VideoProject;
    return saveProject(id, { ...snap, updatedAt: new Date().toISOString() }, true);
  } catch {
    return null;
  }
}
