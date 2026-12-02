import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Info, Sparkles, Film, Save, Clapperboard } from 'lucide-react';
import type { SceneItem, VideoProject } from '../../../shared/types';

interface ModuleReadinessViewProps {
  mode: 'ai-video' | 'ai-image';
  project: VideoProject | null;
  onUpdateScene: (sceneId: string, updates: Partial<SceneItem>) => void;
  onBackToStudio: () => void;
  onOpenSettings: () => void;
}

export const ModuleReadinessView: React.FC<ModuleReadinessViewProps> = ({
  mode,
  project,
  onUpdateScene,
  onBackToStudio,
  onOpenSettings,
}) => {
  const scenes = project?.scenes ?? [];
  const [selectedSceneId, setSelectedSceneId] = useState<string>(scenes[0]?.id ?? '');
  const selectedScene = useMemo(
    () => scenes.find((scene) => scene.id === selectedSceneId) ?? scenes[0] ?? null,
    [scenes, selectedSceneId]
  );

  const [videoMethod, setVideoMethod] = useState<'text' | 'image'>('text');
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('Cinematic');
  const [aspectRatio, setAspectRatio] = useState<VideoProject['aspectRatio']>(project?.aspectRatio ?? '16:9');
  const [duration, setDuration] = useState('5s');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!scenes.length) {
      setSelectedSceneId('');
      return;
    }
    if (!scenes.some((scene) => scene.id === selectedSceneId)) {
      setSelectedSceneId(scenes[0].id);
    }
  }, [scenes, selectedSceneId]);

  useEffect(() => {
    if (selectedScene) {
      setPrompt(selectedScene.visualInstructions?.trim() || selectedScene.visualDescription || '');
      setDuration(`${selectedScene.durationSec}s`);
      setNotice('');
    } else {
      setPrompt('');
      setDuration('5s');
    }
  }, [selectedScene?.id]);

  const savePromptToScene = () => {
    if (!selectedScene) return;
    onUpdateScene(selectedScene.id, { visualInstructions: prompt.trim() });
    setNotice(`Visual instructions saved to "${selectedScene.title}".`);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8 space-y-6 max-w-5xl w-full mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            {mode === 'ai-video' ? 'AI Video Workspace — Scene by Scene' : 'AI Image Generator'}
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            {mode === 'ai-video'
              ? 'Prepare visual instructions for each storyboard scene and attach generated footage when a verified free provider is available.'
              : 'Prepare image-generation settings. Image generation remains unavailable until a provider and free allowance are verified.'}
          </p>
        </div>
        <button onClick={onBackToStudio} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#151b2b] border border-[#242d44] text-xs font-medium text-slate-200 self-start">
          Return to Studio <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {mode === 'ai-video' && (
        <section className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-4">
          <div className="flex items-center gap-2 text-white font-semibold text-sm">
            <Clapperboard className="w-4 h-4 text-blue-400" />
            Storyboard scenes
          </div>
          {!project ? (
            <div className="rounded-lg border border-dashed border-[#34405a] p-4 text-sm text-slate-300">
              No project is currently open. Return to Studio, open or create a project, and build a storyboard before preparing scene footage.
            </div>
          ) : scenes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#34405a] p-4 text-sm text-slate-300">
              This project has no storyboard scenes yet. Open AI Script in the Studio, generate a script, and choose “Apply to Timeline” to create scenes.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-slate-400 text-xs mb-1">Choose storyboard scene</label>
                <select value={selectedScene?.id ?? ''} onChange={(event) => setSelectedSceneId(event.target.value)} className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-sm text-white">
                  {scenes.map((scene, index) => (
                    <option key={scene.id} value={scene.id}>Scene {index + 1}: {scene.title}</option>
                  ))}
                </select>
              </div>
              {selectedScene && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-[#090c13] border border-[#202a40] p-3">
                    <div className="text-slate-500 mb-1">Scene narration</div>
                    <p className="text-slate-200 whitespace-pre-wrap">{selectedScene.narration || 'No narration has been added to this scene.'}</p>
                  </div>
                  <div className="rounded-lg bg-[#090c13] border border-[#202a40] p-3">
                    <div className="text-slate-500 mb-1">Storyboard visual description</div>
                    <p className="text-slate-200 whitespace-pre-wrap">{selectedScene.visualDescription || 'No visual description has been added.'}</p>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs text-amber-200">
        <Info className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
        <div className="space-y-1">
          <div className="font-semibold">Video generation is not enabled yet</div>
          <p className="text-amber-200/80 leading-relaxed">
            {mode === 'ai-video'
              ? 'We have not verified a video provider with a usable free allowance for this account. Generation requests are therefore disabled: this workspace will not send paid requests or create charges. You can prepare and save scene prompts now, then attach MP4 footage through the Studio media library.'
              : 'Image generation is not connected. You can continue preparing visuals in the Studio media library without triggering a paid provider request.'}
          </p>
          <button onClick={onOpenSettings} className="text-blue-300 underline font-medium pt-1">Check System & Provider Readiness in Settings</button>
        </div>
      </div>

      <div className="rounded-xl bg-[#0e121c] border border-[#1e2536] p-5 space-y-4 text-xs">
        {mode === 'ai-video' && (
          <div className="flex gap-1.5 p-1 rounded-lg bg-[#090c13] border border-[#1a2030] w-fit">
            <button type="button" onClick={() => setVideoMethod('text')} className={`px-3 py-1.5 rounded-md font-medium ${videoMethod === 'text' ? 'bg-blue-600/25 text-white' : 'text-slate-400'}`}>Text-to-Video</button>
            <button type="button" onClick={() => setVideoMethod('image')} className={`px-3 py-1.5 rounded-md font-medium ${videoMethod === 'image' ? 'bg-blue-600/25 text-white' : 'text-slate-400'}`}>Image-to-Video</button>
          </div>
        )}

        <div>
          <label className="block text-slate-300 font-medium mb-1">
            {mode === 'ai-video' && videoMethod === 'image' ? 'Motion & Camera Description' : 'Visual Prompt / Scene Instructions'}
          </label>
          <textarea rows={4} value={prompt} onChange={(event) => { setPrompt(event.target.value); setNotice(''); }} placeholder="Describe the subject, action, camera movement, lighting, environment and atmosphere..." className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-sm text-white outline-none resize-y" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-slate-400 mb-1">Visual Style</label>
            <select value={style} onChange={(event) => setStyle(event.target.value)} className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white">
              <option>Cinematic</option><option>Realistic</option><option>Documentary</option><option>Commercial</option><option>Animated</option>
            </select>
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Aspect Ratio</label>
            <select value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value as VideoProject['aspectRatio'])} className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white">
              <option value="16:9">16:9 Landscape</option><option value="9:16">9:16 Portrait</option><option value="1:1">1:1 Square</option>
            </select>
          </div>
          {mode === 'ai-video' && (
            <div>
              <label className="block text-slate-400 mb-1">Scene Duration</label>
              <select value={duration} onChange={(event) => setDuration(event.target.value)} className="w-full bg-[#090c13] border border-[#242c42] rounded-lg px-3 py-2 text-white">
                <option value="5s">5 seconds</option><option value="8s">8 seconds</option><option value="10s">10 seconds</option>
                {selectedScene && !['5s', '8s', '10s'].includes(duration) && <option value={duration}>{duration} (current scene)</option>}
              </select>
            </div>
          )}
        </div>

        {mode === 'ai-video' && selectedScene && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <button type="button" onClick={savePromptToScene} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-200 font-medium hover:bg-blue-600/30">
              <Save className="w-3.5 h-3.5" /> Save instructions to this scene
            </button>
            <span className="text-slate-500">{selectedScene.mediaUrl ? 'Visual media is already attached to this scene.' : 'No video or image attached yet.'}</span>
          </div>
        )}
        {notice && <p role="status" className="text-emerald-300">{notice}</p>}

        <div className="pt-2 border-t border-[#20283a] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span className="text-slate-500">{mode === 'ai-video' ? 'Generation stays disabled until free access is verified.' : 'No image-generation request will be sent from this screen.'}</span>
          <button type="button" disabled title="No verified free video-generation allowance is currently available." className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#192032] text-slate-400 font-medium cursor-not-allowed">
            <Film className="w-3.5 h-3.5" /> Generation unavailable
          </button>
        </div>
      </div>
    </div>
  );
};
