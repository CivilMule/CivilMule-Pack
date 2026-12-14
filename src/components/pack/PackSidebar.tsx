import React from 'react';
import {
  ArrowRight,
  CalendarDays,
  Compass,
  FileText,
  Layers,
  MessageSquareText,
  Plus,
  X,
} from 'lucide-react';
import type { PackWorkspaceTab, PursuitRecord } from '../../types/pack';
import { assetUrl } from '../../utils/appPaths';

interface PackSidebarProps {
  activeTab: PackWorkspaceTab;
  pursuitCount: number;
  upcomingCount: number;
  interactionCount: number;
  activePursuit: PursuitRecord | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTab: (tab: PackWorkspaceTab) => void;
  onOpenScoutImport: () => void;
  onOpenManualPursuit: () => void;
  onOpenBuilderForPursuit: (pursuitId: string) => void;
}

export const PackSidebar: React.FC<PackSidebarProps> = ({
  activeTab,
  pursuitCount,
  upcomingCount,
  interactionCount,
  activePursuit,
  mobileOpen,
  onCloseMobile,
  onSelectTab,
  onOpenScoutImport,
  onOpenManualPursuit,
  onOpenBuilderForPursuit,
}) => {
  const navItems: Array<{
    id: PackWorkspaceTab;
    label: string;
    count?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'pipeline',
      label: 'Pursuit Pipeline',
      count: pursuitCount,
      icon: <Layers className="w-4 h-4" />,
    },
    {
      id: 'calendar',
      label: 'Calendar & Events',
      count: upcomingCount,
      icon: <CalendarDays className="w-4 h-4" />,
    },
    {
      id: 'interactions',
      label: 'Client Interactions',
      count: interactionCount,
      icon: <MessageSquareText className="w-4 h-4" />,
    },
    {
      id: 'builder',
      label: 'Package Builder',
      icon: <FileText className="w-4 h-4" />,
    },
  ];

  const handleNavClick = (tab: PackWorkspaceTab) => {
    onSelectTab(tab);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside
      aria-label="CivilMule PACK Navigation"
      className="w-64 h-full bg-[#0F2137] text-white border-r border-[#1E293B] flex flex-col shrink-0 select-none"
    >
      {/* Brand Lockup */}
      <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-white p-0.5 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src={assetUrl('assets/aistudio/Gemini_Generated_Image_t3e9nvt3e9nvt3e9_bd09d701.jpeg')}
              alt="CivilMule Logo"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="font-extrabold text-sm tracking-tight leading-none whitespace-nowrap">
              CIVIL<span className="text-[#FF6200]">MULE</span>
            </div>
            <div className="text-[11px] font-mono-tabular font-semibold tracking-widest text-slate-300 uppercase mt-1 leading-none">
              PACK Suite
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="md:hidden p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary SCOUT Intake CTA */}
      <div className="p-4 pb-2 space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenScoutImport();
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white transition-colors whitespace-nowrap"
        >
          <Compass className="w-4 h-4 shrink-0" />
          Import from SCOUT
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onOpenManualPursuit();
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          New Manual RFP
        </button>
      </div>

      {/* Main Module Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1" aria-label="PACK Modules">
        <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Workspace
        </div>
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`w-full px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white/12 text-white border border-white/15'
                  : 'text-slate-300 hover:text-white hover:bg-white/[0.06] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className={active ? 'text-[#FF6200]' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.count === 'number' && (
                <span
                  className={`text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-md ${
                    active ? 'bg-[#FF6200] text-white font-bold' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Pursuit Quick-Jump Card */}
      {activePursuit && (
        <div className="p-3 border-t border-white/10 shrink-0">
          <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular text-slate-300">
              <span className="truncate">{activePursuit.rfpNumber}</span>
              <span className="text-[#F59E0B] shrink-0">Due {activePursuit.dueDate}</span>
            </div>
            <div className="text-xs font-bold text-white leading-snug line-clamp-2">
              {activePursuit.projectTitle}
            </div>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenBuilderForPursuit(activePursuit.id);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-[11px] font-bold rounded-lg bg-white text-[#0F2137] hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              Open Package Builder
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <div className="no-print hidden md:flex h-full shrink-0">{sidebarContent}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="no-print md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#0F2137]/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full flex">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
