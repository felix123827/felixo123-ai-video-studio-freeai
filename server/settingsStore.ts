import fs from 'node:fs/promises';
import { v4 as uuidv4 } from 'uuid';
import { ENV } from './config.ts';
import type { WorkspaceSettings } from '../shared/types.ts';

const DEFAULT_SETTINGS: WorkspaceSettings = {
  defaultAspectRatio: '16:9',
  defaultFps: 30,
  defaultExportResolution: '1080p',
  defaultExportQuality: 'standard',
  autosaveEnabled: true,
  brandKit: {
    brandName: 'FELIXO123 Studio',
    primaryColor: '#3b82f6',
    accentColor: '#8b5cf6',
    fontFamily: 'Plus Jakarta Sans',
    watermarkOpacity: 0.85,
  },
};

export async function getSettings(): Promise<WorkspaceSettings> {
  try {
    const raw = await fs.readFile(ENV.SETTINGS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<WorkspaceSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      brandKit: {
        ...DEFAULT_SETTINGS.brandKit,
        ...(parsed.brandKit || {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(patch: Partial<WorkspaceSettings>): Promise<WorkspaceSettings> {
  const current = await getSettings();
  const next: WorkspaceSettings = {
    ...current,
    ...patch,
    brandKit: {
      ...current.brandKit,
      ...(patch.brandKit || {}),
    },
  };

  const temp = `${ENV.SETTINGS_FILE}.${uuidv4()}.tmp`;
  await fs.writeFile(temp, JSON.stringify(next, null, 2), 'utf-8');
  await fs.rename(temp, ENV.SETTINGS_FILE);
  return next;
}
