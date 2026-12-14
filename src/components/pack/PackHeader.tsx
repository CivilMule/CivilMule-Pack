import React from 'react';
import { Compass, Menu } from 'lucide-react';
import type { PackWorkspaceTab, PursuitRecord } from '../../types/pack';

interface PackHeaderProps {
  activeTab: PackWorkspaceTab;
  activePursuit: PursuitRecord | null;
  onOpenMobileNav: () => void;
  onOpenScoutImport: () => void;
}

const TAB_TITLES: Record<PackWorkspaceTab, { title: string; subtitle: string }> = {
  pipeline: {
    title: 'Pursuit Pipeline',
    subtitle: 'Track SCOUT opportunities, stage progress, and submittal deliverables',
  },
  calendar: {
    title: 'Calendar & Events',
    subtitle: 'RFP submission deadlines, pre-bid walks, and industry conferences',
  },
  interactions: {
    title: 'Client Interactions',
    subtitle: 'Agency meeting logs and synthesized strategy insights for future pursuits',
  },
  builder: {
    title: 'Package Builder',
    subtitle: 'US Letter proposal layout editor',
  },
};

export const PackHeader: React.FC<PackHeaderProps> = ({
  activeTab,
  activePursuit,
  onOpenMobileNav,
  onOpenScoutImport,
}) => {
  const meta = TAB_TITLES[activeTab];

  return (
    <header className="no-print h-16 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-4 shrink-0 z-20">
      {/* Left: Mobile Sidebar Trigger & Contextual Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="md:hidden p-2 rounded-lg border border-slate-200 text-[#0F2137] hover:bg-slate-50 shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#4A5568] whitespace-nowrap">
            <span className="font-semibold text-[#0F2137]">PACK</span>
            <span className="text-slate-300">/</span>
            <span className="font-medium truncate">{meta.title}</span>
            {activePursuit && (
              <>
                <span className="hidden lg:inline text-slate-300">·</span>
                <span className="hidden lg:inline font-mono-tabular text-[11px] text-slate-500 truncate max-w-[260px]">
                  {activePursuit.rfpNumber}
                </span>
              </>
            )}
          </div>
          <p className="text-xs text-slate-500 truncate mt-0.5 hidden sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Mobile / Quick SCOUT Intake Trigger */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenScoutImport}
          className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Compass className="w-3.5 h-3.5" />
          SCOUT
        </button>
      </div>
    </header>
  );
};
