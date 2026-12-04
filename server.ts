import fs from 'node:fs';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { z, ZodError } from 'zod';
import { ENV, ROOT_DIR, ensureDataDirectories, resolveConfinedPath } from './server/config.ts';
import {
  createProject,
  deleteProject,
  duplicateProject,
  getProject,
  listHistory,
  listProjects,
  renameProject,
  restoreHistory,
  saveProject,
} from './server/projectStore.ts';
import {
  deleteMedia,
  getMediaById,
  inferMediaKind,
  listMedia,
  registerUploadedMedia,
} from './server/mediaService.ts';
import {
  generateAiScript,
  generateVoiceoverAudio,
  regenerateScriptSection,
  transcribeMediaToSubtitles,
} from './server/aiService.ts';
import { buildSrtContent, getExportJob, startExportJob } from './server/exportService.ts';
import { getSettings, saveSettings } from './server/settingsStore.ts';
import { getSystemHealth } from './server/systemCheck.ts';
import type { MediaCategory } from './shared/types.ts';

async function startServer() {
  await ensureDataDirectories();

  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const upload = multer({
    dest: ENV.UPLOADS_DIR,
    limits: { fileSize: 250 * 1024 * 1024 },
  });

  // --- SYSTEM HEALTH & SETTINGS ---
  app.get('/api/system/health', async (_req, res, next) => {
    try {
      const health = await getSystemHealth();
      res.json(health);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/settings', async (_req, res, next) => {
    try {
      const settings = await getSettings();
      res.json({ settings });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/settings', async (req, res, next) => {
    try {
      const settings = await saveSettings(req.body);
      res.json({ settings });
    } catch (err) {
      next(err);
    }
  });

  // --- PROJECTS ---
  const createProjectSchema = z.object({
    name: z.string().min(1, 'Project name is required').max(120),
    description: z.string().max(500).optional(),
    aspectRatio: z.enum(['16:9', '9:16', '1:1', 'custom']).default('16:9'),
    width: z.number().int().min(320).max(3840).optional(),
    height: z.number().int().min(320).max(3840).optional(),
    fps: z.union([z.literal(24), z.literal(30), z.literal(60)]).optional(),
    templateId: z.string().max(80).optional(),
    starterScenes: z
      .array(
        z.object({
          title: z.string().min(1).max(120),
          visualDescription: z.string().max(500),
          narration: z.string().max(2000),
          durationSec: z.number().min(1).max(300),
        })
      )
      .optional(),
  });

  app.get('/api/projects', async (_req, res, next) => {
    try {
      const projects = await listProjects();
      res.json({ projects });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/projects', async (req, res, next) => {
    try {
      const parsed = createProjectSchema.parse(req.body);
      const project = await createProject(parsed);
      res.status(201).json({ project });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/projects/:id', async (req, res, next) => {
    try {
      const project = await getProject(req.params.id);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      res.json({ project });
    } catch (err) {
      next(err);
    }
  });

  app.put('/api/projects/:id', async (req, res, next) => {
    try {
      const createSnapshot = req.query.snapshot !== 'false';
      const project = await saveProject(req.params.id, req.body, createSnapshot);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      res.json({ project });
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/projects/:id/rename', async (req, res, next) => {
    try {
      const { name } = z.object({ name: z.string().min(1).max(120) }).parse(req.body);
      const project = await renameProject(req.params.id, name);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      res.json({ project });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/projects/:id/duplicate', async (req, res, next) => {
    try {
      const project = await duplicateProject(req.params.id);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      res.status(201).json({ project });
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/projects/:id', async (req, res, next) => {
    try {
      const deleted = await deleteProject(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Project not found' });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/projects/:id/history', async (req, res, next) => {
    try {
      const history = await listHistory(req.params.id);
      res.json({ history });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/projects/:id/history/:snapshotId/restore', async (req, res, next) => {
    try {
      const project = await restoreHistory(req.params.id, req.params.snapshotId);
      if (!project) return res.status(404).json({ error: 'Snapshot not found' });
      res.json({ project });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/projects/:id/subtitles.srt', async (req, res, next) => {
    try {
      const project = await getProject(req.params.id);
      if (!project) return res.status(404).json({ error: 'Project not found' });
      const srt = buildSrtContent(project);
      res.setHeader('Content-Type', 'application/x-subrip; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${project.id}.srt"`);
      res.send(srt);
    } catch (err) {
      next(err);
    }
  });

  // --- MEDIA LIBRARY ---
  app.get('/api/media', async (_req, res, next) => {
    try {
      const assets = await listMedia();
      res.json({ assets });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/media/upload', upload.single('file'), async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No media file received' });
      }
      const kind = inferMediaKind(req.file.mimetype, req.file.originalname);
      if (!kind) {
        await fsPromises.unlink(req.file.path).catch(() => undefined);
        return res.status(400).json({
          error: 'Unsupported format. Allowed: MP4, WebM, MOV, PNG, JPG, WEBP, MP3, WAV, M4A, OGG.',
        });
      }
      const categoryRaw = typeof req.body?.category === 'string' ? req.body.category : 'upload';
      const allowedCategories: MediaCategory[] = ['upload', 'voiceover', 'music', 'logo', 'generated'];
      const category = allowedCategories.includes(categoryRaw as MediaCategory)
        ? (categoryRaw as MediaCategory)
        : 'upload';
      const asset = await registerUploadedMedia(req.file, kind, category);
      res.status(201).json({ asset });
    } catch (err) {
      if (req.file) {
        await fsPromises.unlink(req.file.path).catch(() => undefined);
      }
      next(err);
    }
  });

  app.get('/api/media/file/:id', async (req, res, next) => {
    try {
      const found = await getMediaById(req.params.id);
      if (!found) return res.status(404).json({ error: 'Media file not found' });
      res.type(found.asset.mimeType);
      res.sendFile(found.filePath);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/media/:id', async (req, res, next) => {
    try {
      const deleted = await deleteMedia(req.params.id);
      if (!deleted) return res.status(404).json({ error: 'Media asset not found' });
      res.json({ deleted: true });
    } catch (err) {
      next(err);
    }
  });

  // --- AI STUDIO ROUTES (GEMINI SERVER-SIDE) ---
  const scriptInputSchema = z.object({
    topic: z.string().min(2, 'Please enter a video topic').max(400),
    targetAudience: z.string().min(1).max(200).default('General audience'),
    targetDurationSec: z.number().min(10).max(600).default(45),
    tone: z.string().min(1).max(80).default('Clear & engaging'),
    language: z.string().min(1).max(60).default('English'),
    format: z.string().min(1).max(80).default('Explainer'),
    platform: z.string().min(1).max(80).default('YouTube'),
  });

  app.post('/api/ai/script', async (req, res, next) => {
    try {
      const input = scriptInputSchema.parse(req.body);
      const script = await generateAiScript(input);
      res.json({ script });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/ai/script/regenerate-section', async (req, res, next) => {
    try {
      const schema = z.object({
        script: z.any(),
        section: z.enum(['title', 'openingHook', 'completeNarration', 'closingCta', 'scene']),
        sceneNumber: z.number().int().optional(),
        instruction: z.string().max(300).optional(),
      });
      const parsed = schema.parse(req.body);
      const result = await regenerateScriptSection(parsed);
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/ai/voice', async (req, res, next) => {
    try {
      const schema = z.object({
        text: z.string().min(2, 'Enter narration text').max(3000),
        voiceName: z.enum(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']).default('Kore'),
        accent: z.string().min(1).max(80).default('American English'),
        emotion: z.string().min(1).max(80).default('Warm & clear'),
        speed: z.number().min(0.6).max(1.5).default(1),
        language: z.string().min(1).max(60).default('English'),
        label: z.string().max(60).optional(),
      });
      const parsed = schema.parse(req.body);
      const result = await generateVoiceoverAudio(parsed);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/ai/transcribe', async (req, res, next) => {
    try {
      const schema = z.object({
        mediaAssetId: z.string().min(1),
        language: z.string().max(60).optional(),
      });
      const parsed = schema.parse(req.body);
      const cues = await transcribeMediaToSubtitles(parsed);
      res.json({ cues });
    } catch (err) {
      next(err);
    }
  });

  // --- VIDEO EXPORT (FFMPEG) ---
  const exportSchema = z.object({
    resolution: z.enum(['360p', '480p', '720p', '1080p', '4k']).default('1080p'),
    aspectRatio: z.enum(['16:9', '9:16', '1:1', 'custom']).optional(),
    customWidth: z.number().int().min(320).max(3840).optional(),
    customHeight: z.number().int().min(320).max(3840).optional(),
    fps: z.union([z.literal(24), z.literal(30), z.literal(60)]).default(30),
    quality: z.enum(['draft', 'standard', 'high']).default('standard'),
    audioBitrate: z.enum(['128k', '192k', '320k']).default('192k'),
    burnSubtitles: z.boolean().default(true),
  });

  app.post('/api/export/:projectId', async (req, res, next) => {
    try {
      const parsed = exportSchema.parse(req.body);
      const job = await startExportJob(req.params.projectId, parsed);
      res.status(202).json({ job });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/export/jobs/:jobId', (req, res) => {
    const job = getExportJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: 'Export job not found' });
    res.json({ job });
  });

  app.get('/api/export/files/:filename', (req, res) => {
    const filename = path.basename(req.params.filename);
    if (!/^exp_[a-zA-Z0-9_-]+\.(mp4|srt)$/.test(filename)) {
      return res.status(400).json({ error: 'Invalid export filename' });
    }
    const target = resolveConfinedPath(ENV.EXPORTS_DIR, filename);
    if (!fs.existsSync(target)) {
      return res.status(404).json({ error: 'Export file not found' });
    }
    res.download(target, filename);
  });

  // --- VITE / STATIC SPA ---
  if (ENV.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.resolve(distDir, 'index.html'));
      });
    }
  }

  // Error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      return res.status(400).json({
        error: 'Validation failed',
        details: err.issues.map((i) => i.message),
      });
    }

    let statusCode = 500;
    let message = err instanceof Error ? err.message : 'Internal server error';

    if (message.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(message) as {
          error?: { code?: number; message?: string; status?: string };
        };
        if (parsed?.error?.message) {
          message = parsed.error.message;
        }
        if (typeof parsed?.error?.code === 'number' && parsed.error.code >= 400 && parsed.error.code < 600) {
          statusCode = parsed.error.code;
        }
      } catch {
        // Keep original message if not valid JSON
      }
    }

    res.status(statusCode).json({ error: message });
  });

  app.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`[FELIXO123 AI VIDEO STUDIO] Running at http://0.0.0.0:${ENV.PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
