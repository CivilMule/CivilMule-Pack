import React, { useRef } from 'react';
import {
  ArrowLeft,
  Building2,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Printer,
  RotateCcw,
} from 'lucide-react';
import type { RfpContext } from '../types/rfp';

interface TopBarProps {
  rfpContext: RfpContext;
  pageCount: number;
  printPreview: boolean;
  onTogglePrintPreview: () => void;
  onOpenContextModal: () => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onResetSample: () => void;
  onExportPdf: () => void;
  onBackToPack?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  rfpContext,
  pageCount,
  printPreview,
  onTogglePrintPreview,
  onOpenContextModal,
  onExportJson,
  onImportJson,
  onResetSample,
  onExportPdf,
  onBackToPack,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <header className="no-print h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between gap-4 shrink-0 z-30">
      {/* Zone 1: Brand & Contextual Project Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        {onBackToPack && (
          <button
            type="button"
            onClick={onBackToPack}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold rounded bg-[#0F2137] hover:bg-[#193354] text-white transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#FF6200]" />
            PACK
          </button>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded bg-[#0F2744] text-white flex items-center justify-center">
            <FileText className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-tight text-slate-900 whitespace-nowrap">
            {onBackToPack ? 'Package Builder' : 'CivicDraft'}
          </span>
        </div>

        <span className="text-slate-300 select-none">/</span>

        <button
          type="button"
          onClick={onOpenContextModal}
          className="flex items-center gap-2 min-w-0 text-left px-2 py-1 rounded hover:bg-slate-100 transition-colors group"
          title="Edit RFP Project Context"
        >
          <Building2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1D6FA5] shrink-0" />
          <span className="text-xs font-semibold text-slate-800 truncate max-w-[260px]">
            {rfpContext.projectTitle || 'Untitled RFP Package'}
          </span>
          <span className="text-xs text-slate-400 font-mono-tabular whitespace-nowrap shrink-0 hidden md:inline">
            {rfpContext.rfpNumber} · {pageCount} {pageCount === 1 ? 'Page' : 'Pages'}
          </span>
        </button>
      </div>

      {/* Zone 2: Secondary Workspace Utilities */}
      <nav className="flex items-center gap-1.5 shrink-0" aria-label="Document actions">
        <button
          type="button"
          onClick={onOpenContextModal}
          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded border border-slate-200 transition-colors whitespace-nowrap shrink-0"
        >
          RFP Context
        </button>

        <button
          type="button"
          onClick={onExportJson}
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors whitespace-nowrap shrink-0"
          title="Save RFP package as JSON"
        >
          <Download className="w-3.5 h-3.5" />
          Save JSON
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors whitespace-nowrap shrink-0"
          title="Load RFP package JSON"
        >
          <FolderOpen className="w-3.5 h-3.5" />
          Load JSON
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportJson(file);
              e.target.value = '';
            }
          }}
        />

        <button
          type="button"
          onClick={onResetSample}
          className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors whitespace-nowrap shrink-0"
          title="Reset workspace to sample Municipal Stormwater RFP"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Sample
        </button>
      </nav>

      {/* Zone 3: Primary Preview & Export Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onTogglePrintPreview}
          aria-pressed={printPreview}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
            printPreview
              ? 'bg-[#1D6FA5]/10 text-[#0F2744] border-[#1D6FA5]'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
          }`}
        >
          {printPreview ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {printPreview ? 'Exit Preview' : 'Print Preview'}
        </button>

        <button
          type="button"
          onClick={onExportPdf}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded bg-[#0F2744] hover:bg-[#173a64] text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Printer className="w-3.5 h-3.5" />
          Export PDF
        </button>
      </div>
    </header>
  );
};
