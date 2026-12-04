import fs from 'node:fs/promises';
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import { v4 as uuidv4 } from 'uuid';
import { ENV, resolveConfinedPath } from './config.ts';
import { getProject } from './projectStore.ts';
import { getMediaById } from './mediaService.ts';
import type { AspectRatio, ExportJobStatus, ExportRequest, VideoProject } from '../shared/types.ts';

const execFileAsync = promisify(execFile);
const jobs = new Map<string, ExportJobStatus>();

async function detectFfmpegCapabilities(): Promise<{ hasDrawtext: boolean; hasSubtitles: boolean }> {
  try {
    const { stdout } = await execFileAsync('ffmpeg', ['-filters'], { timeout: 5000 });
    return {
      hasDrawtext: /\bdrawtext\b/.test(stdout),
      hasSubtitles: /\bsubtitles\b/.test(stdout),
    };
  } catch {
    return { hasDrawtext: false, hasSubtitles: false };
  }
}

async function probeHasAudio(filePath: string): Promise<boolean> {
  try {
    await execFileAsync('ffmpeg', ['-i', filePath], { timeout: 5000 });
    return false;
  } catch (err: unknown) {
    const stderr = (err as { stderr?: string })?.stderr || '';
    return /Stream #\d+:\d+.*Audio:/i.test(stderr);
  }
}

function resolveTargetDimensions(
  resolution: ExportRequest['resolution'],
  aspectRatio: AspectRatio,
  project: VideoProject,
  customW?: number,
  customH?: number
): { width: number; height: number } {
  const shortSide =
    resolution === '4k' ? 2160 :
    resolution === '1080p' ? 1080 :
    resolution === '720p' ? 720 :
    resolution === '480p' ? 480 : 360;
  const makeEven = (n: number) => Math.max(320, Math.round(n / 2) * 2);

  if (aspectRatio === '9:16') {
    return { width: makeEven(shortSide), height: makeEven((shortSide * 16) / 9) };
  }
  if (aspectRatio === '1:1') {
    return { width: makeEven(shortSide), height: makeEven(shortSide) };
  }
  if (aspectRatio === 'custom') {
    return {
      width: makeEven(customW || project.width),
      height: makeEven(customH || project.height),
    };
  }
  return { width: makeEven((shortSide * 16) / 9), height: makeEven(shortSide) };
}

function formatSrtTime(sec: number): string {
  const clamped = Math.max(0, sec);
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = Math.floor(clamped % 60);
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
  const pad = (n: number, w = 2) => String(n).padStart(w, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

export function buildSrtContent(project: VideoProject): string {
  if (project.subtitles && project.subtitles.length > 0) {
    return project.subtitles
      .map(
        (cue, i) =>
          `${i + 1}\n${formatSrtTime(cue.startSec)} --> ${formatSrtTime(cue.endSec)}\n${cue.text.trim()}\n`
      )
      .join('\n');
  }

  let cursor = 0;
  const entries: string[] = [];
  let idx = 1;
  for (const scene of project.scenes) {
    const line = (scene.narration || '').trim();
    if (line) {
      entries.push(`${idx++}\n${formatSrtTime(cursor)} --> ${formatSrtTime(cursor + scene.durationSec)}\n${line}\n`);
    }
    cursor += scene.durationSec;
  }
  return entries.join('\n');
}

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%')
    .replace(/\r?\n/g, ' ');
}

function runFfmpeg(
  args: string[],
  totalDurationSec: number,
  cwd: string | undefined,
  onProgress: (pct: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { cwd, windowsHide: true });
    let stderrTail = '';

    proc.stderr.on('data', (chunk: Buffer) => {
      const str = chunk.toString('utf-8');
      stderrTail = (stderrTail + str).slice(-3000);
      const match = /time=(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(str);
      if (match && totalDurationSec > 0) {
        const secs = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
        const pct = Math.min(98, Math.max(1, Math.round((secs / totalDurationSec) * 100)));
        onProgress(pct);
      }
    });

    proc.on('error', (err) => reject(err));
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}: ${stderrTail.slice(-500)}`));
    });
  });
}

export function getExportJob(jobId: string): ExportJobStatus | null {
  return jobs.get(jobId) || null;
}

export async function startExportJob(projectId: string, req: ExportRequest): Promise<ExportJobStatus> {
  const project = await getProject(projectId);
  if (!project) throw new Error('Project not found');
  if (project.scenes.length === 0) throw new Error('Project has no scenes to export');

  const jobId = `exp_${uuidv4().slice(0, 10)}`;
  const job: ExportJobStatus = {
    jobId,
    projectId,
    status: 'queued',
    progress: 0,
    message: 'Preparing FFmpeg render pipeline...',
    createdAt: new Date().toISOString(),
  };
  jobs.set(jobId, job);

  void executeExport(job, project, req);
  return job;
}

async function executeExport(job: ExportJobStatus, project: VideoProject, req: ExportRequest): Promise<void> {
  const workDir = resolveConfinedPath(ENV.EXPORTS_DIR, `tmp_${job.jobId}`);

  try {
    job.status = 'rendering';
    job.message = 'Inspecting media & FFmpeg capabilities...';
    await fs.mkdir(workDir, { recursive: true });

    const caps = await detectFfmpegCapabilities();
    const ratio = req.aspectRatio || project.aspectRatio;
    const { width, height } = resolveTargetDimensions(
      req.resolution,
      ratio,
      project,
      req.customWidth,
      req.customHeight
    );
    const fps = req.fps || project.fps || 30;
    const crf = req.quality === 'high' ? '18' : req.quality === 'draft' ? '28' : '22';

    const srtContent = buildSrtContent(project);
    const srtFilename = `${job.jobId}.srt`;
    if (srtContent.trim()) {
      await fs.writeFile(resolveConfinedPath(workDir, 'subtitles.srt'), srtContent, 'utf-8');
      await fs.writeFile(resolveConfinedPath(ENV.EXPORTS_DIR, srtFilename), srtContent, 'utf-8');
      job.srtUrl = `/api/export/files/${srtFilename}`;
    }

    const segmentPaths: string[] = [];
    const totalScenes = project.scenes.length;

    for (let i = 0; i < totalScenes; i++) {
      const scene = project.scenes[i];
      const dur = Math.max(1, scene.durationSec);
      const segPath = resolveConfinedPath(workDir, `seg_${String(i).padStart(3, '0')}.mp4`);

      job.message = `Rendering scene ${i + 1} of ${totalScenes}: ${scene.title}`;
      job.progress = Math.round((i / totalScenes) * 60);

      const media = scene.mediaAssetId ? await getMediaById(scene.mediaAssetId) : null;
      const speed = Math.min(2, Math.max(0.5, scene.speed || 1));
      const volume = Math.min(2, Math.max(0, scene.volume ?? 1));
      const trimStart = Math.max(0, scene.trimStartSec || 0);
      const fitCover = scene.fitMode === 'cover';

      const scaleExpr = fitCover
        ? `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`
        : `scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=#090b10`;

      const filters: string[] = [scaleExpr, `fps=${fps}`, 'setsar=1', 'format=yuv420p'];

      if (scene.fadeInSec && scene.fadeInSec > 0) {
        filters.push(`fade=t=in:st=0:d=${Math.min(dur / 2, scene.fadeInSec)}`);
      }
      if (scene.fadeOutSec && scene.fadeOutSec > 0) {
        const outStart = Math.max(0, dur - scene.fadeOutSec);
        filters.push(`fade=t=out:st=${outStart}:d=${scene.fadeOutSec}`);
      }

      const overlayDisplay = scene.overlayText?.trim() || (!media ? scene.title : '');
      if (caps.hasDrawtext && overlayDisplay) {
        const yExpr =
          scene.overlayPosition === 'top'
            ? 'h*0.1'
            : scene.overlayPosition === 'center'
            ? '(h-text_h)/2'
            : 'h*0.82';
        const fontSize = Math.round((scene.overlaySize || 42) * (height / 1080));
        const fontColor = scene.overlayColor || 'white';
        filters.push(
          `drawtext=text='${escapeDrawtext(overlayDisplay)}':fontcolor=${fontColor}:fontsize=${Math.max(
            18,
            fontSize
          )}:x=(w-text_w)/2:y=${yExpr}:box=1:boxcolor=black@0.48:boxborderw=12`
        );
      }

      const args: string[] = ['-y'];

      if (media?.asset.kind === 'video') {
        const hasAudio = await probeHasAudio(media.filePath);
        args.push('-ss', String(trimStart), '-t', String(dur * speed), '-i', media.filePath);
        if (!hasAudio) {
          args.push('-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
        }
        args.push('-vf', `setpts=PTS/${speed},${filters.join(',')}`);
        if (hasAudio) {
          args.push('-af', `atempo=${speed},volume=${volume},aresample=48000,aformat=channel_layouts=stereo`, '-map', '0:v:0', '-map', '0:a:0');
        } else {
          args.push('-map', '0:v:0', '-map', '1:a:0', '-shortest');
        }
      } else if (media?.asset.kind === 'image') {
        args.push(
          '-loop',
          '1',
          '-t',
          String(dur),
          '-i',
          media.filePath,
          '-f',
          'lavfi',
          '-t',
          String(dur),
          '-i',
          'anullsrc=channel_layout=stereo:sample_rate=48000',
          '-vf',
          filters.join(','),
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          '-shortest'
        );
      } else {
        args.push(
          '-f',
          'lavfi',
          '-t',
          String(dur),
          '-i',
          `color=c=#0d1322:s=${width}x${height}:r=${fps}`,
          '-f',
          'lavfi',
          '-t',
          String(dur),
          '-i',
          'anullsrc=channel_layout=stereo:sample_rate=48000',
          '-vf',
          filters.join(','),
          '-map',
          '0:v:0',
          '-map',
          '1:a:0',
          '-shortest'
        );
      }

      args.push(
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-crf',
        crf,
        '-c:a',
        'aac',
        '-b:a',
        req.audioBitrate,
        '-ar',
        '48000',
        '-ac',
        '2',
        segPath
      );

      await runFfmpeg(args, dur, undefined, () => undefined);
      segmentPaths.push(segPath);
    }

    job.message = 'Concatenating scenes, mixing audio & burning subtitles...';
    job.progress = 68;

    const concatListPath = resolveConfinedPath(workDir, 'concat.txt');
    const concatContent = segmentPaths
      .map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`)
      .join('\n');
    await fs.writeFile(concatListPath, concatContent, 'utf-8');

    const safeBase = project.name.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'felixo_video';
    const mp4Filename = `${job.jobId}_${safeBase}.mp4`;
    const outMp4Path = resolveConfinedPath(ENV.EXPORTS_DIR, mp4Filename);
    const totalDur = Math.max(1, project.scenes.reduce((s, sc) => s + sc.durationSec, 0));

    // Merge segments into intermediate video
    const mergedPath = resolveConfinedPath(workDir, 'merged.mp4');
    await runFfmpeg(
      ['-y', '-f', 'concat', '-safe', '0', '-i', concatListPath, '-c', 'copy', mergedPath],
      totalDur,
      undefined,
      (p) => {
        job.progress = 68 + Math.round(p * 0.1);
      }
    );

   
    const audioClips = project.clips.filter(
      (c) => (c.trackType === 'audio' || c.trackType === 'voiceover') && c.mediaAssetId
    );

    const validAudioInputs: Array<{
      filePath: string;
      startSec: number;
      durationSec: number;
      trimStartSec: number;
      volume: number;
      fadeInSec: number;
      fadeOutSec: number;
    }> = [];

    for (const ac of audioClips) {
      if (!ac.mediaAssetId) continue;

      const found = await getMediaById(ac.mediaAssetId);

      if (found) {
        validAudioInputs.push({
          filePath: found.filePath,
          startSec: ac.startSec,
          durationSec: ac.durationSec,
          trimStartSec: ac.trimStartSec ?? 0,
          volume: ac.volume ?? 0.9,
          fadeInSec: ac.fadeInSec ?? 0,
          fadeOutSec: ac.fadeOutSec ?? 0,
        });
      }
    }
   const shouldBurnSubs = Boolean(req.burnSubtitles && srtContent.trim() && caps.hasSubtitles);

    if (validAudioInputs.length === 0 && !shouldBurnSubs) {
      await fs.copyFile(mergedPath, outMp4Path);
    } else {
      const finalArgs = ['-y', '-i', 'merged.mp4'];
      const filterParts: string[] = [];

         if (shouldBurnSubs) {
        filterParts.push(`[0:v]subtitles=subtitles.srt[vout]`);
      }

      if (validAudioInputs.length > 0) {  filterParts.push('[0:a]volume=1.0[a0]');
        const mixLabels = ['[a0]'];

        validAudioInputs.forEach((aud, idx) => {
          const inputIdx = idx + 1;
          finalArgs.push('-i', aud.filePath);

          const delayMs = Math.max(0, Math.round(aud.startSec * 1000));
          const trimStart = Math.max(0, aud.trimStartSec);
          const duration = Math.max(0.05, aud.durationSec);
          const fadeIn = Math.min(duration / 2, Math.max(0, aud.fadeInSec));
          const fadeOut = Math.min(duration / 2, Math.max(0, aud.fadeOutSec));
          const volume = Math.max(0, Math.min(2, aud.volume));

          const audioFilters = [
            `atrim=start=${trimStart}:duration=${duration}`,
            'asetpts=PTS-STARTPTS',
            'aresample=48000',
            'aformat=channel_layouts=stereo',
            `volume=${volume}`,
          ];

          if (fadeIn > 0) {
            audioFilters.push(`afade=t=in:st=0:d=${fadeIn}`);
          }

          if (fadeOut > 0) {
            audioFilters.push(
              `afade=t=out:st=${Math.max(0, duration - fadeOut)}:d=${fadeOut}`
            );
          }

          audioFilters.push(`adelay=${delayMs}|${delayMs}`);

          filterParts.push(
            `[${inputIdx}:a]${audioFilters.join(',')}[a${inputIdx}]`
          );

          mixLabels.push(`[a${inputIdx}]`);
        });

        filterParts.push(
          `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:dropout_transition=2[aout]`
        );
      }

      finalArgs.push('-filter_complex', filterParts.join(';'));

      if (shouldBurnSubs) {
        finalArgs.push(
          '-map', '[vout]',
          '-c:v', 'libx264',
          '-preset', 'veryfast',
          '-crf', crf
        );
      } else {
        finalArgs.push('-map', '0:v:0', '-c:v', 'copy');
      }

      if (validAudioInputs.length > 0) {
        finalArgs.push('-map', '[aout]', '-c:a', 'aac', '-b:a', req.audioBitrate);
      } else {
        finalArgs.push('-map', '0:a:0', '-c:a', 'copy');
      }
finalArgs.push('-movflags', '+faststart', outMp4Path);

      await runFfmpeg(finalArgs, totalDur, workDir, (p) => {
        job.progress = 78 + Math.round(p * 0.2);
      });
    }

    job.status = 'completed';
    job.progress = 100;
    job.outputFileName = mp4Filename;
    job.mp4Url = `/api/export/files/${mp4Filename}`;
    job.message = 'MP4 render completed and ready to download.';
  } catch (err) {
    job.status = 'failed';
    job.error = err instanceof Error ? err.message : 'FFmpeg rendering error';
    job.message = job.error;
  } finally {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
