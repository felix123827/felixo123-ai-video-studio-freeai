import path from 'node:path';
import fs from 'node:fs/promises';
import dotenv from 'dotenv';

dotenv.config();

export const ROOT_DIR = process.cwd();

export const ENV = {
  PORT: 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATA_DIR: path.resolve(ROOT_DIR, 'data'),
  PROJECTS_DIR: path.resolve(ROOT_DIR, 'data', 'projects'),
  HISTORY_DIR: path.resolve(ROOT_DIR, 'data', 'history'),
  UPLOADS_DIR: path.resolve(ROOT_DIR, 'data', 'uploads'),
  EXPORTS_DIR: path.resolve(ROOT_DIR, 'data', 'exports'),
  SETTINGS_FILE: path.resolve(ROOT_DIR, 'data', 'settings.json'),
};

export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function assertSafeId(id: string): void {
  if (!SAFE_ID_REGEX.test(id)) {
    throw new Error('Invalid identifier');
  }
}

export function resolveConfinedPath(baseDir: string, ...segments: string[]): string {
  const resolved = path.resolve(baseDir, ...segments);
  const normalizedBase = baseDir.endsWith(path.sep) ? baseDir : `${baseDir}${path.sep}`;
  if (!resolved.startsWith(normalizedBase)) {
    throw new Error('Access denied outside allowed directory');
  }
  return resolved;
}

export async function ensureDataDirectories(): Promise<void> {
  await Promise.all([
    fs.mkdir(ENV.DATA_DIR, { recursive: true }),
    fs.mkdir(ENV.PROJECTS_DIR, { recursive: true }),
    fs.mkdir(ENV.HISTORY_DIR, { recursive: true }),
    fs.mkdir(ENV.UPLOADS_DIR, { recursive: true }),
    fs.mkdir(ENV.EXPORTS_DIR, { recursive: true }),
  ]);
}
