
import React from 'react';
import {
  Clapperboard,
  FolderKanban,
  HelpCircle,
  Home,
  ImagePlus,
  LayoutTemplate,
  Library,
  Mic,
  Network,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Settings,
  Sparkles,
} from 'lucide-react';
import type { NavSection } from '../../../shared/types';

interface SidebarProps {
  active: NavSection;
  collapsed: boolean;
  hasActiveProject: boolean;
  onToggleCollapse: () => void;
  onSelect: (section: NavSection) => void;
  onNewProject: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'create', label: 'Create New Video', icon: PlusCircle },
  { id: 'ai-video', label: 'AI Video Generator', icon: Sparkles },
  { id: 'ai-image', label: 'AI Image Generator', icon: ImagePlus },
  { id: 'ai-voice', label: 'AI Voice Studio', icon: Mic },
  { id: 'ai-providers', label: 'AI Providers', icon: Network },
  { id: 'templates', label: 'Templates', icon: LayoutTemplate },
  { id: 'media', label: 'Media Library', icon: Library },
  { id: 'brand-kit', label: 'Brand Kit', icon: Palette },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'help', label: 'Help Centre', icon: HelpCircle },
];

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  collapsed,
  hasActiveProject,
  onToggleCollapse,
  onSelect,
  onNewProject,
}) => {
  return (
    <aside
      className={`${
        collapsed ? 'w-16' : 'w-60'
      } shrink-0 bg-[#0b0e16] border-r border-[#1e2536] flex flex-col transition-all duration-200 select-none`}
    >
      <div className="h-14 px-3 flex items-center justify-between border-b border-[#1e2536]">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center shrink-0">
            <Clapperboard className="w-4 h-4 text-white" />
          </div>
          {!collapsed && (
            <div className="leading-tight truncate">
              <div className="text-xs font-bold tracking-wide text-white whitespace-nowrap">
                FELIXO123
              </div>
              <div className="text-[11px] font-medium text-slate-400 whitespace-nowrap">
                AI Video Studio
              </div>
            </div>
          )}
        </div>
        <button
          onClick={onToggleCollapse}
          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#151b2b] transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      <nav className="flex-1 py-3 px-2 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === 'create') {
                  if (hasActiveProject) {
                    onSelect('create');
                  } else {
                    onNewProject();
                  }
                } else {
                  onSelect(item.id);
                }
              }}
              title={collapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3 px-2.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors ${
                isActive
                  ? 'bg-blue-600/15 text-white border border-blue-500/35'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-[#141927] border border-transparent'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : ''}`} />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
