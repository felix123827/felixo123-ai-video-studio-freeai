import React, { useCallback, useEffect, useState } from 'react';
import type {
  AspectRatio,
  MediaAsset,
  MediaCategory,
  NavSection,
  ProjectHistoryEntry,
  ProjectSummary,
  SystemHealth,
  VideoProject,
  WorkspaceSettings,
} from '../shared/types';
import { api } from './api/client';
import { useHistoryState } from './hooks/useHistoryState';
import { Sidebar } from './components/layout/Sidebar';
import { TopToolbar } from './components/layout/TopToolbar';
import { HomeView } from './components/views/HomeView';
import { ProjectsView } from './components/views/ProjectsView';
import { StudioWorkspace } from './components/views/StudioWorkspace';
import { TemplatesView } from './components/views/TemplatesView';
import { MediaLibraryView } from './components/views/MediaLibraryView';
import { VoiceStudioView } from './components/views/VoiceStudioView';
import { BrandKitView } from './components/views/BrandKitView';
import { SettingsView } from './components/views/SettingsView';
import { HelpCentreView } from './components/views/HelpCentreView';
import { ModuleReadinessView } from './components/views/ModuleReadinessView';
import { AIProvidersView } from './components/views/AIProvidersView';
import { NewProjectModal } from './components/modals/NewProjectModal';
import { ExportModal } from './components/modals/ExportModal';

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

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('home');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [systemHealth, setSystemHealth] = useState<SystemHealth | null>(null);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);
  const [historyEntries, setHistoryEntries] = useState<ProjectHistoryEntry[]>([]);

  const {
    state: activeProject,
    canUndo,
    canRedo,
    set: updateActiveProject,
    reset: resetActiveProject,
    undo,
    redo,
  } = useHistoryState<VideoProject>(50);

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  const notify = useCallback((text: string, tone: 'info' | 'error' = 'info') => {
    setToast({ text, tone });
    window.setTimeout(() => setToast(null), 4000);
  }, []);

  const refreshInitialData = useCallback(async () => {
    try {
      const [projRes, mediaRes, healthRes, settingsRes] = await Promise.all([
        api.listProjects(),
        api.listMedia(),
        api.getSystemHealth(),
        api.getSettings(),
      ]);
      setProjects(projRes.projects);
      setMediaAssets(mediaRes.assets);
      setSystemHealth(healthRes);
      setSettings(settingsRes.settings);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to connect to studio backend', 'error');
    }
  }, [notify]);

  useEffect(() => {
    void refreshInitialData();
  }, [refreshInitialData]);

  const loadHistory = useCallback(async (projectId: string) => {
    try {
      const res = await api.listHistory(projectId);
      setHistoryEntries(res.history);
    } catch {
      setHistoryEntries([]);
    }
  }, []);

  const openProject = async (id: string) => {
    try {
      const { project } = await api.getProject(id);
      resetActiveProject(project);
      setDirty(false);
      setActiveNav('create');
      await loadHistory(id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not open project', 'error');
    }
  };

  const handleSave = useCallback(
    async (createSnapshot = true) => {
      if (!activeProject) return;
      setSaving(true);
      try {
        const { project } = await api.saveProject(activeProject.id, activeProject, createSnapshot);
        resetActiveProject(project);
        setDirty(false);
        const listRes = await api.listProjects();
        setProjects(listRes.projects);
        if (createSnapshot) await loadHistory(project.id);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Save failed', 'error');
      } finally {
        setSaving(false);
      }
    },
    [activeProject, loadHistory, notify, resetActiveProject]
  );

  // 15s autosave when enabled
  useEffect(() => {
    if (!dirty || !activeProject || !settings.autosaveEnabled) return;
    const timer = window.setTimeout(() => void handleSave(false), 15000);
    return () => window.clearTimeout(timer);
  }, [dirty, activeProject, settings.autosaveEnabled, handleSave]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && activeProject) {
        e.preventDefault();
        void handleSave(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && canUndo) {
        e.preventDefault();
        undo();
        setDirty(true);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) &&
        canRedo
      ) {
        e.preventDefault();
        redo();
        setDirty(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject, canRedo, canUndo, handleSave, redo, undo]);

  const mutateProject = (updater: (prev: VideoProject) => VideoProject) => {
    updateActiveProject(updater);
    setDirty(true);
  };

  const handleAspectRatioChange = (ratio: AspectRatio) => {
    mutateProject((prev) => {
      const dims =
        ratio === '9:16'
          ? { width: 1080, height: 1920 }
          : ratio === '1:1'
          ? { width: 1080, height: 1080 }
          : { width: 1920, height: 1080 };
      return { ...prev, aspectRatio: ratio, ...dims };
    });
  };

  const attachMediaAssetToActiveProject = (asset: MediaAsset, sceneId?: string) => {
    if (!activeProject) return;
    if (asset.kind === 'audio') {
      const trackType = asset.category === 'voiceover' ? 'voiceover' : 'audio';
      mutateProject((prev) => ({
        ...prev,
        clips: [
          ...prev.clips,
          {
            id: `clip_${Date.now().toString(36)}`,
            trackType,
            title: asset.originalName,
            startSec: 0,
            durationSec: Math.max(5, prev.scenes.reduce((s, sc) => s + sc.durationSec, 0)),
            mediaAssetId: asset.id,
            mediaUrl: asset.url,
            mediaKind: 'audio',
            volume: 0.9,
            color: trackType === 'voiceover' ? '#8b5cf6' : '#10b981',
          },
        ],
      }));
    } else {
      const visualKind: 'image' | 'video' = asset.kind === 'video' ? 'video' : 'image';
      mutateProject((prev) => {
        const targetScene = prev.scenes.find((scene) => scene.id === sceneId) || prev.scenes[0];
        if (!targetScene) return prev;
        return {
          ...prev,
          scenes: prev.scenes.map((scene) =>
            scene.id === targetScene.id
              ? { ...scene, mediaAssetId: asset.id, mediaUrl: asset.url, mediaKind: visualKind, trimStartSec: 0 }
              : scene
          ),
        };
      });
    }
    setActiveNav('create');
    const destination = asset.kind === 'audio' ? 'the active project audio track' : `Scene ${activeProject.scenes.find((scene) => scene.id === sceneId)?.order || 1}`;
    notify(`Added "${asset.originalName}" to ${destination}`);
  };

  const handleSaveSettings = async (patch: Partial<WorkspaceSettings>) => {
    const res = await api.saveSettings(patch);
    setSettings(res.settings);
    notify('Settings saved');
  };

  const renderMainContent = () => {
    if (activeNav === 'home') {
      return (
        <HomeView
          projects={projects}
          systemHealth={systemHealth}
          onNewProject={() => setNewModalOpen(true)}
          onOpenProject={openProject}
          onNavigate={setActiveNav}
        />
      );
    }

    if (activeNav === 'projects') {
      return (
        <ProjectsView
          projects={projects}
          onNewProject={() => setNewModalOpen(true)}
          onOpenProject={openProject}
          onRenameProject={async (id, newName) => {
            await api.renameProject(id, newName);
            const listRes = await api.listProjects();
            setProjects(listRes.projects);
            if (activeProject?.id === id) {
              resetActiveProject({ ...activeProject, name: newName });
            }
          }}
          onDuplicateProject={async (id) => {
            await api.duplicateProject(id);
            const listRes = await api.listProjects();
            setProjects(listRes.projects);
            notify('Project duplicated');
          }}
          onDeleteProject={async (id) => {
            await api.deleteProject(id);
            const listRes = await api.listProjects();
            setProjects(listRes.projects);
            if (activeProject?.id === id) {
              resetActiveProject(null);
              setDirty(false);
            }
            notify('Project deleted');
          }}
        />
      );
    }

    if (activeNav === 'templates') {
      return (
        <TemplatesView
          onUseTemplate={async (tpl) => {
            const { project } = await api.createProject({
              name: tpl.name,
              description: tpl.description,
              aspectRatio: tpl.aspectRatio,
              templateId: tpl.id,
              starterScenes: tpl.starterScenes,
            });
            const listRes = await api.listProjects();
            setProjects(listRes.projects);
            resetActiveProject(project);
            setDirty(false);
            setActiveNav('create');
            await loadHistory(project.id);
            notify(`Created project from "${tpl.name}"`);
          }}
        />
      );
    }

    if (activeNav === 'media') {
      return (
        <MediaLibraryView
          assets={mediaAssets}
          hasActiveProject={Boolean(activeProject)}
          scenes={activeProject?.scenes || []}
          onUpload={async (file: File, category: MediaCategory) => {
            const res = await api.uploadMedia(file, category);
            setMediaAssets((prev) => [res.asset, ...prev]);
            notify(`Uploaded "${res.asset.originalName}"`);
          }}
          onDelete={async (id) => {
            await api.deleteMedia(id);
            setMediaAssets((prev) => prev.filter((a) => a.id !== id));
            notify('Media deleted');
          }}
          onAddToProject={attachMediaAssetToActiveProject}
        />
      );
    }

    if (activeNav === 'ai-voice') {
      return (
        <VoiceStudioView
          activeProject={activeProject}
          geminiConfigured={Boolean(systemHealth?.geminiConfigured)}
          onVoiceGenerated={(asset) => {
            setMediaAssets((prev) => [asset, ...prev]);
            notify('Voiceover saved to Media Library');
          }}
          onAttachToProject={attachMediaAssetToActiveProject}
        />
      );
    }

    if (activeNav === 'brand-kit') {
      return (
        <BrandKitView
          settings={settings}
          mediaAssets={mediaAssets}
          onSaveSettings={handleSaveSettings}
        />
      );
    }

    if (activeNav === 'settings') {
      return (
        <SettingsView
          settings={settings}
          systemHealth={systemHealth}
          onSaveSettings={handleSaveSettings}
          onRefreshHealth={async () => {
            const health = await api.getSystemHealth();
            setSystemHealth(health);
          }}
        />
      );
    }

    if (activeNav === 'help') {
      return <HelpCentreView />;
    }

    if (activeNav === 'ai-providers') {
      return <AIProvidersView />;
    }

    if (activeNav === 'ai-video' || activeNav === 'ai-image') {
      return (
        <ModuleReadinessView
          mode={activeNav}
          project={activeProject}
          onUpdateScene={(sceneId, updates) => {
            if (!activeProject) return;
            mutateProject((prev) => ({
              ...prev,
              scenes: prev.scenes.map((scene) =>
                scene.id === sceneId ? { ...scene, ...updates } : scene
              ),
            }));
          }}
          onBackToStudio={() => setActiveNav(activeProject ? 'create' : 'home')}
          onOpenSettings={() => setActiveNav('settings')}
        />
      );
    }

    if (activeProject) {
      return (
        <StudioWorkspace
          project={activeProject}
          mediaAssets={mediaAssets}
          historyEntries={historyEntries}
          geminiConfigured={Boolean(systemHealth?.geminiConfigured)}
          brandKit={settings.brandKit}
          onMediaUploaded={(asset) => setMediaAssets((prev) => [asset, ...prev])}
          onDeleteMedia={async (id) => {
            await api.deleteMedia(id);
            setMediaAssets((prev) => prev.filter((a) => a.id !== id));
            notify('Media deleted');
          }}
          onChangeProject={mutateProject}
          onRestoreHistory={async (snapshotId) => {
            const { project } = await api.restoreHistory(activeProject.id, snapshotId);
            resetActiveProject(project);
            setDirty(false);
            await loadHistory(project.id);
            notify('Restored snapshot');
          }}
          onNotify={notify}
        />
      );
    }

    return (
      <HomeView
        projects={projects}
        systemHealth={systemHealth}
        onNewProject={() => setNewModalOpen(true)}
        onOpenProject={openProject}
        onNavigate={setActiveNav}
      />
    );
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-[#090b10] text-slate-100 flex">
      <Sidebar
        active={activeNav}
        collapsed={sidebarCollapsed}
        hasActiveProject={Boolean(activeProject)}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onSelect={(section) => setActiveNav(section)}
        onNewProject={() => setNewModalOpen(true)}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <TopToolbar
          project={activeProject}
          dirty={dirty}
          saving={saving}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={() => {
            undo();
            setDirty(true);
          }}
          onRedo={() => {
            redo();
            setDirty(true);
          }}
          onSave={() => void handleSave(true)}
          onRename={(name) => mutateProject((p) => ({ ...p, name }))}
          onAspectRatioChange={handleAspectRatioChange}
          onPreview={() => {
            if (activeProject) setActiveNav('create');
          }}
          onExportClick={() => setExportModalOpen(true)}
          onNewProject={() => setNewModalOpen(true)}
          onOpenSettings={() => setActiveNav('settings')}
        />

        {renderMainContent()}
      </div>

      <NewProjectModal
        open={newModalOpen}
        defaultAspectRatio={settings.defaultAspectRatio}
        defaultFps={settings.defaultFps}
        onClose={() => setNewModalOpen(false)}
        onCreate={async (payload) => {
          const { project } = await api.createProject(payload);
          const listRes = await api.listProjects();
          setProjects(listRes.projects);
          resetActiveProject(project);
          setDirty(false);
          setActiveNav('create');
          await loadHistory(project.id);
          notify(`Project "${project.name}" created`);
        }}
      />

      <ExportModal
        open={exportModalOpen}
        project={activeProject}
        onClose={() => setExportModalOpen(false)}
        onBeforeExportSave={() => handleSave(false)}
      />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium shadow-xl ${
            toast.tone === 'error'
              ? 'bg-rose-950/95 border-rose-500/40 text-rose-200'
              : 'bg-[#121723]/95 border-blue-500/40 text-slate-100'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
