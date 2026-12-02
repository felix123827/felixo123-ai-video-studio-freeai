import React, { useState } from 'react';
import { Check, Palette } from 'lucide-react';
import type { MediaAsset, WorkspaceSettings } from '../../../shared/types';

interface BrandKitViewProps {
  settings: WorkspaceSettings;
  mediaAssets: MediaAsset[];
  onSaveSettings: (patch: Partial<WorkspaceSettings>) => Promise<void>;
}

export const BrandKitView: React.FC<BrandKitViewProps> = ({
  settings,
  mediaAssets,
  onSaveSettings,
}) => {
  const [brandName, setBrandName] = useState(settings.brandKit.brandName);
  const [primaryColor, setPrimaryColor] = useState(settings.brandKit.primaryColor);
  const [accentColor, setAccentColor] = useState(settings.brandKit.accentColor);
  const [fontFamily, setFontFamily] = useState(settings.brandKit.fontFamily);
  const [logoAssetId, setLogoAssetId] = useState(settings.brandKit.logoAssetId || '');
  const [watermarkOpacity, setWatermarkOpacity] = useState(settings.brandKit.watermarkOpacity);
  const [saving, setSaving] = useState(false);

  const imageAssets = mediaAssets.filter((m) => m.kind === 'image');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        brandKit: {
          brandName: brandName.trim() || 'FELIXO123 Studio',
          primaryColor,
          accentColor,
          fontFamily,
          logoAssetId: logoAssetId || undefined,
          watermarkOpacity,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 max-w-3xl w-full mx-auto">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Palette className="w-5 h-5 text-blue-400" />
          Brand Kit
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Configure your persistent studio brand identity, typography, and watermark logo.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-6 space-y-4 text-xs"
      >
        <div>
          <label className="block text-slate-300 font-medium mb-1">Brand Name</label>
          <input
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Primary Brand Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-12 rounded bg-transparent cursor-pointer"
              />
              <input
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="flex-1 bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 font-mono text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Accent Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="h-9 w-12 rounded bg-transparent cursor-pointer"
              />
              <input
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="flex-1 bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 font-mono text-white"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Title & Subtitle Font</label>
            <select
              value={fontFamily}
              onChange={(e) => setFontFamily(e.target.value)}
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
            >
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="DM Sans">DM Sans</option>
              <option value="JetBrains Mono">JetBrains Mono</option>
            </select>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Logo from Media Library</label>
            <select
              value={logoAssetId}
              onChange={(e) => setLogoAssetId(e.target.value)}
              className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white outline-none"
            >
              <option value="">No Logo Selected</option>
              {imageAssets.map((img) => (
                <option key={img.id} value={img.id}>
                  {img.originalName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex justify-between text-slate-300 mb-1">
            <span>Watermark Opacity</span>
            <span className="font-mono tabular-nums">{Math.round(watermarkOpacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={watermarkOpacity}
            onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
            className="w-full accent-blue-500"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Brand Kit'}
          </button>
        </div>
      </form>
    </div>
  );
};
