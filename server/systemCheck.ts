import os from 'node:os';
import fs from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { ENV } from './config.ts';
import { isGeminiConfigured } from './geminiClient.ts';
import type { SystemHealth } from '../shared/types.ts';

const execFileAsync = promisify(execFile);

export async function getSystemHealth(): Promise<SystemHealth> {
  let storageWritable = false;
  try {
    await fs.access(ENV.DATA_DIR);
    storageWritable = true;
  } catch {
    storageWritable = false;
  }

  let ffmpegAvailable = false;
  let ffmpegSource = 'Not detected';
  let drawtext = false;
  let subtitles = false;

  try {
    await execFileAsync('ffmpeg', ['-version'], { timeout: 3000 });
    ffmpegAvailable = true;
    ffmpegSource = 'System FFmpeg';
    const { stdout } = await execFileAsync('ffmpeg', ['-filters'], { timeout: 3000 });
    drawtext = /\bdrawtext\b/.test(stdout);
    subtitles = /\bsubtitles\b/.test(stdout);
  } catch {
    ffmpegAvailable = false;
  }

  const bytesToGb = (b: number) => Math.round((b / 1024 ** 3) * 10) / 10;

  return {
    status: storageWritable ? 'ok' : 'degraded',
    nodeVersion: process.version,
    platform: `${os.platform()} (${os.arch()})`,
    totalRamGb: bytesToGb(os.totalmem()),
    freeRamGb: bytesToGb(os.freemem()),
    storageWritable,
    ffmpegAvailable,
    ffmpegSource,
    ffmpegFilters: { drawtext, subtitles },
    geminiConfigured: isGeminiConfigured(),
  };
}
