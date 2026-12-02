import fs from 'node:fs/promises';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import { ENV, assertSafeId, resolveConfinedPath } from './config.ts';
import type { MediaAsset, MediaCategory, MediaKind } from '../shared/types.ts';

const MEDIA_INDEX_PATH = resolveConfinedPath(ENV.DATA_DIR, 'media-index.json');

async function readIndex(): Promise<MediaAsset[]> {
  try {
    const raw = await fs.readFile(MEDIA_INDEX_PATH, 'utf-8');
    return JSON.parse(raw) as MediaAsset[];
  } catch {
    return [];
  }
}

async function writeIndex(items: MediaAsset[]): Promise<void> {
  const temp = `${MEDIA_INDEX_PATH}.${uuidv4()}.tmp`;
  await fs.writeFile(temp, JSON.stringify(items, null, 2), 'utf-8');
  await fs.rename(temp, MEDIA_INDEX_PATH);
}

export function inferMediaKind(mimeType: string, originalName: string): MediaKind | null {
  const lower = originalName.toLowerCase();
  if (mimeType.startsWith('video/') || /\.(mp4|webm|mov|mkv)$/.test(lower)) return 'video';
  if (mimeType.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(lower)) return 'image';
  if (mimeType.startsWith('audio/') || /\.(mp3|wav|m4a|ogg|aac)$/.test(lower)) return 'audio';
  return null;
}

export async function listMedia(): Promise<MediaAsset[]> {
  const items = await readIndex();
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function registerUploadedMedia(
  file: Express.Multer.File,
  kind: MediaKind,
  category: MediaCategory = 'upload'
): Promise<MediaAsset> {
  const id = `med_${uuidv4().slice(0, 12)}`;
  const ext = path.extname(file.originalname).toLowerCase() || '';
  const storedName = `${id}${ext}`;
  const targetPath = resolveConfinedPath(ENV.UPLOADS_DIR, storedName);

  await fs.rename(file.path, targetPath);

  const asset: MediaAsset = {
    id,
    originalName: file.originalname,
    storedName,
    mimeType: file.mimetype,
    kind,
    category,
    sizeBytes: file.size,
    url: `/api/media/file/${id}`,
    createdAt: new Date().toISOString(),
  };

  const index = await readIndex();
  index.push(asset);
  await writeIndex(index);
  return asset;
}

export async function registerBufferMedia(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  kind: MediaKind;
  category: MediaCategory;
}): Promise<MediaAsset> {
  const id = `med_${uuidv4().slice(0, 12)}`;
  const ext = path.extname(params.originalName).toLowerCase() || (params.kind === 'audio' ? '.wav' : '.bin');
  const storedName = `${id}${ext}`;
  const targetPath = resolveConfinedPath(ENV.UPLOADS_DIR, storedName);

  await fs.writeFile(targetPath, params.buffer);

  const asset: MediaAsset = {
    id,
    originalName: params.originalName,
    storedName,
    mimeType: params.mimeType,
    kind: params.kind,
    category: params.category,
    sizeBytes: params.buffer.byteLength,
    url: `/api/media/file/${id}`,
    createdAt: new Date().toISOString(),
  };

  const index = await readIndex();
  index.push(asset);
  await writeIndex(index);
  return asset;
}

export async function getMediaById(id: string): Promise<{ asset: MediaAsset; filePath: string } | null> {
  assertSafeId(id);
  const index = await readIndex();
  const asset = index.find((m) => m.id === id);
  if (!asset) return null;
  const filePath = resolveConfinedPath(ENV.UPLOADS_DIR, asset.storedName);
  try {
    await fs.access(filePath);
    return { asset, filePath };
  } catch {
    return null;
  }
}

export async function deleteMedia(id: string): Promise<boolean> {
  assertSafeId(id);
  const index = await readIndex();
  const target = index.find((m) => m.id === id);
  if (!target) return false;

  const remaining = index.filter((m) => m.id !== id);
  await writeIndex(remaining);
  const targetPath = resolveConfinedPath(ENV.UPLOADS_DIR, target.storedName);
  await fs.unlink(targetPath).catch(() => undefined);
  return true;
}
