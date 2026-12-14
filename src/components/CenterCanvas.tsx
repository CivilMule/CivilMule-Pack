import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Columns,
  Copy,
  GripVertical,
  LayoutList,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  BlockStyle,
  ColumnSpacing,
  ContentBlock,
  ContentBlockType,
  DocumentPage,
  DocumentTheme,
  DragPayload,
  LayoutRow,
  LayoutType,
  RfpContext,
} from '../types/rfp';
import { getColumnWidths } from '../utils/documentOps';
import { RichTextBlockView } from './blocks/RichTextBlockView';
import { ImageBlockView } from './blocks/ImageBlockView';
import { SectionHeaderBlockView } from './blocks/SectionHeaderBlockView';
import { KeyMetricsBlockView } from './blocks/KeyMetricsBlockView';
import { DataTableBlockView } from './blocks/DataTableBlockView';
import { TeamMemberBlockView } from './blocks/TeamMemberBlockView';

interface CenterCanvasProps {
  pages: DocumentPage[];
  rows: LayoutRow[];
  rfpContext: RfpContext;
  theme: DocumentTheme;
  selectedBlockId: string | null;
  activeColumn: { rowId: string; colIndex: number } | null;
  printPreview: boolean;
  onSelectBlock: (blockId: string | null, rowId?: string, colIndex?: number) => void;
  onSelectColumn: (rowId: string, colIndex: number) => void;
  onDropNewLayout: (layoutType: LayoutType, targetRowIndex: number) => void;
  onMoveRow: (sourceRowId: string, targetRowIndex: number) => void;
  onStepMoveRow: (rowId: string, dir: 'up' | 'down') => void;
  onDuplicateRow: (rowId: string) => void;
  onDeleteRow: (rowId: string) => void;
  onUpdateRowSpacing: (rowId: string, spacing: ColumnSpacing) => void;
  onDropNewBlock: (
    blockType: ContentBlockType,
    targetRowId: string,
    targetColIndex: number,
    targetBlockIndex?: number
  ) => void;
  onMoveBlock: (
    sourceRowId: string,
    sourceColIndex: number,
    blockId: string,
    targetRowId: string,
    targetColIndex: number,
    targetBlockIndex?: number
  ) => void;
  onStepMoveBlock: (
    rowId: string,
    colIndex: number,
    blockId: string,
    dir: 'up' | 'down'
  ) => void;
  onDuplicateBlock: (rowId: string, colIndex: number, blockId: string) => void;
  onDeleteBlock: (rowId: string, colIndex: number, blockId: string) => void;
  onUpdateBlockData: (blockId: string, dataPatch: Record<string, unknown>) => void;
  onOpenAiBrainDump: (blockId: string) => void;
}

function getBlockStyleClasses(style: BlockStyle): string {
  const padMap: Record<BlockStyle['padding'], string> = {
    none: 'p-0',
    compact: 'p-2.5',
    normal: 'p-4',
    spacious: 'p-6',
  };
  const tintMap: Record<BlockStyle['backgroundTint'], string> = {
    none: 'bg-transparent',
    slate: 'bg-slate-50',
    'navy-tint': 'bg-[#0F2744]/[0.04]',
    'accent-tint': 'bg-[#1D6FA5]/[0.06]',
    'warm-paper': 'bg-[#FAF8F5]',
  };
  const borderMap: Record<BlockStyle['border'], string> = {
    none: '',
    subtle: 'border border-slate-200 rounded-sm',
    'accent-top': 'border-t-2 border-t-[#1D6FA5] border-x border-b border-slate-200/80 rounded-b-sm',
  };
  const alignMap: Record<BlockStyle['textAlign'], string> = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
  };
  return `${padMap[style.padding]} ${tintMap[style.backgroundTint]} ${borderMap[style.border]} ${alignMap[style.textAlign]}`;
}

function getSpacingGapClass(spacing: ColumnSpacing): string {
  if (spacing === 'tight') return 'gap-2.5';
  if (spacing === 'wide') return 'gap-6';
  return 'gap-4';
}

function parseDragPayload(e: React.DragEvent): DragPayload | null {
  try {
    const raw = e.dataTransfer.getData('application/x-rfp-dnd');
    if (!raw) return null;
    return JSON.parse(raw) as DragPayload;
  } catch {
    return null;
  }
}

export const CenterCanvas: React.FC<CenterCanvasProps> = ({
  pages,
  rows,
  rfpContext,
  theme,
  selectedBlockId,
  activeColumn,
  printPreview,
  onSelectBlock,
  onSelectColumn,
  onDropNewLayout,
  onMoveRow,
  onStepMoveRow,
  onDuplicateRow,
  onDeleteRow,
  onUpdateRowSpacing,
  onDropNewBlock,
  onMoveBlock,
  onStepMoveBlock,
  onDuplicateBlock,
  onDeleteBlock,
  onUpdateBlockData,
  onOpenAiBrainDump,
}) => {
  const [zoom, setZoom] = useState<'85' | '95' | '100'>('95');
  const [previewMode, setPreviewMode] = useState<'scroll' | 'flip'>('scroll');
  const [flipPageIdx, setFlipPageIdx] = useState(0);
  const [activeDropKey, setActiveDropKey] = useState<string | null>(null);

  const safeFlipIdx = Math.min(flipPageIdx, Math.max(0, pages.length - 1));

  // Map each row ID to its flat index in `rows` for exact insertion/reordering
  const rowIndexMap = new Map<string, number>();
  rows.forEach((r, i) => rowIndexMap.set(r.id, i));

  // Find page break rows positioned between pages so users can remove or reorder them
  const pageBreakRows = rows.filter((r) => r.layoutType === 'page-break');

  const fontClass = `rfp-font-${theme.fontPairing}`;
  const zoomScale =
    printPreview ? 1 : zoom === '85' ? 0.85 : zoom === '95' ? 0.94 : 1;

  const visiblePages =
    printPreview && previewMode === 'flip'
      ? [pages[safeFlipIdx]].filter(Boolean)
      : pages;

  const handleRowDropZone = (e: React.DragEvent, targetRowIndex: number) => {
    const payload = parseDragPayload(e);
    if (!payload) return;
    if (payload.kind === 'new-layout' && payload.layoutType) {
      e.preventDefault();
      e.stopPropagation();
      setActiveDropKey(null);
      onDropNewLayout(payload.layoutType, targetRowIndex);
    } else if (payload.kind === 'move-row' && payload.sourceRowId) {
      e.preventDefault();
      e.stopPropagation();
      setActiveDropKey(null);
      onMoveRow(payload.sourceRowId, targetRowIndex);
    }
  };

  const handleColumnDrop = (
    e: React.DragEvent,
    targetRowId: string,
    targetColIndex: number,
    targetBlockIndex?: number
  ) => {
    const payload = parseDragPayload(e);
    if (!payload) return;
    if (payload.kind === 'new-block' && payload.blockType) {
      e.preventDefault();
      e.stopPropagation();
      setActiveDropKey(null);
      onDropNewBlock(payload.blockType, targetRowId, targetColIndex, targetBlockIndex);
    } else if (
      payload.kind === 'move-block' &&
      payload.sourceRowId &&
      payload.sourceColIndex !== undefined &&
      payload.blockId
    ) {
      e.preventDefault();
      e.stopPropagation();
      setActiveDropKey(null);
      onMoveBlock(
        payload.sourceRowId,
        payload.sourceColIndex,
        payload.blockId,
        targetRowId,
        targetColIndex,
        targetBlockIndex
      );
    }
  };

  const renderBlockContent = (block: ContentBlock) => {
    const isSelected = !printPreview && selectedBlockId === block.id;
    switch (block.type) {
      case 'rich-text':
        return (
          <RichTextBlockView
            blockId={block.id}
            data={block.data}
            selected={isSelected}
            printPreview={printPreview}
            onUpdateData={(patch) => onUpdateBlockData(block.id, patch)}
            onOpenAiBrainDump={() => onOpenAiBrainDump(block.id)}
          />
        );
      case 'image':
        return (
          <ImageBlockView
            data={block.data}
            selected={isSelected}
            printPreview={printPreview}
            onUpdateData={(patch) => onUpdateBlockData(block.id, patch)}
          />
        );
      case 'section-header':
        return (
          <SectionHeaderBlockView
            data={block.data}
            theme={theme}
            printPreview={printPreview}
            onUpdateData={(patch) => onUpdateBlockData(block.id, patch)}
          />
        );
      case 'key-metrics':
        return (
          <KeyMetricsBlockView
            data={block.data}
            theme={theme}
            selected={isSelected}
            printPreview={printPreview}
            onUpdateData={(patch) => onUpdateBlockData(block.id, patch)}
          />
        );
      case 'data-table':
        return (
          <DataTableBlockView
            data={block.data}
            theme={theme}
            selected={isSelected}
            printPreview={printPreview}
            onUpdateData={(patch) => onUpdateBlockData(block.id, patch)}
          />
        );
      case 'team-member':
        return (
          <TeamMemberBlockView
            blockId={block.id}
            data={block.data}
            theme={theme}
            selected={isSelected}
            printPreview={printPreview}
            onUpdateData={(patch) => onUpdateBlockData(block.id, patch)}
            onOpenAiBrainDump={() => onOpenAiBrainDump(block.id)}
          />
        );
    }
  };

  return (
    <main
      className="flex-1 overflow-y-auto overflow-x-auto bg-slate-200/80 print-canvas-reset flex flex-col items-center"
      onClick={() => {
        if (!printPreview) onSelectBlock(null);
      }}
    >
      {/* Canvas Utility Bar */}
      <div
        className="no-print sticky top-0 z-20 w-full bg-slate-100/95 backdrop-blur-sm border-b border-slate-200 px-5 py-2 flex items-center justify-between gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="font-semibold text-slate-800">
            {printPreview ? 'Print Preview (US Letter 8.5" × 11")' : 'WYSIWYG Page Canvas'}
          </span>
          <span className="text-slate-300">|</span>
          <span className="font-mono-tabular text-slate-500">
            {pages.length} {pages.length === 1 ? 'Page' : 'Pages'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {printPreview ? (
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded border border-slate-300 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() => setPreviewMode('scroll')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium ${
                    previewMode === 'scroll'
                      ? 'bg-[#0F2744] text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <LayoutList className="w-3.5 h-3.5" />
                  All Pages
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('flip')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium ${
                    previewMode === 'flip'
                      ? 'bg-[#0F2744] text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Flip Pages
                </button>
              </div>

              {previewMode === 'flip' && (
                <div className="inline-flex items-center gap-1 bg-white border border-slate-300 rounded px-1.5 py-0.5">
                  <button
                    type="button"
                    aria-label="Previous Page"
                    disabled={safeFlipIdx === 0}
                    onClick={() => setFlipPageIdx((p) => Math.max(0, p - 1))}
                    className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-35"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-mono-tabular px-2 text-slate-700">
                    Page {safeFlipIdx + 1} / {pages.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next Page"
                    disabled={safeFlipIdx >= pages.length - 1}
                    onClick={() =>
                      setFlipPageIdx((p) => Math.min(pages.length - 1, p + 1))
                    }
                    className="p-1 text-slate-600 hover:text-slate-900 disabled:opacity-35"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1 bg-white border border-slate-300 rounded p-0.5">
              {(['85', '95', '100'] as const).map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => setZoom(pct)}
                  className={`px-2 py-0.5 text-[11px] font-mono-tabular font-medium rounded ${
                    zoom === pct
                      ? 'bg-[#0F2744] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pages Container */}
      <div
        className={`py-8 px-4 print-canvas-reset flex flex-col items-center gap-8 ${fontClass}`}
        style={
          {
            '--rfp-primary': theme.primaryColor,
            '--rfp-accent': theme.accentColor,
          } as React.CSSProperties
        }
      >
        {visiblePages.map((page, visibleIdx) => {
          const firstRowIndexOfPage =
            page.rows.length > 0
              ? rowIndexMap.get(page.rows[0].id) ?? 0
              : rows.length;
          const lastRowIndexOfPage =
            page.rows.length > 0
              ? (rowIndexMap.get(page.rows[page.rows.length - 1].id) ?? 0) + 1
              : firstRowIndexOfPage;

          const breakAfterThisPage = pageBreakRows[page.pageIndex];

          const headerDisplay =
            theme.headerText.trim() || rfpContext.projectTitle;
          const footerDisplay =
            theme.footerText.trim() ||
            `${rfpContext.firmName}${rfpContext.localOffice ? ` · ${rfpContext.localOffice}` : ''}`;

          return (
            <React.Fragment key={page.pageNumber}>
              <div
                style={
                  zoomScale !== 1 && !printPreview
                    ? {
                        zoom: zoomScale,
                      }
                    : undefined
                }
                className="relative"
              >
                {/* Page Indicator Badge above sheet (editor only) */}
                {!printPreview && (
                  <div className="no-print flex items-center justify-between text-[11px] text-slate-500 font-mono-tabular mb-1.5 px-1">
                    <span>
                      Page {page.pageNumber} of {pages.length} · US Letter (8.5&quot; × 11&quot;)
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDropNewLayout('1-col', lastRowIndexOfPage);
                      }}
                      className="inline-flex items-center gap-1 text-[#1D6FA5] hover:text-[#0F2744] font-sans font-semibold"
                    >
                      <Plus className="w-3 h-3" />
                      Add Row to Page {page.pageNumber}
                    </button>
                  </div>
                )}

                {/* US LETTER PAGE SHEET */}
                <section
                  aria-label={`Document Page ${page.pageNumber}`}
                  className="rfp-letter-page shadow-md border border-slate-300/80 flex flex-col justify-between px-[0.65in] py-[0.55in]"
                >
                  {/* Running Header (shown on pages 2+ for clean cover, or when enabled) */}
                  <div className="h-6 flex items-center justify-between border-b border-slate-200/80 pb-1.5 mb-3 shrink-0">
                    {theme.showRunningHeader && page.pageNumber > 1 ? (
                      <>
                        <span className="text-[8pt] font-semibold text-slate-500 truncate max-w-[70%]">
                          {headerDisplay}
                        </span>
                        <span className="text-[8pt] font-mono-tabular text-slate-400">
                          {rfpContext.rfpNumber}
                        </span>
                      </>
                    ) : (
                      <span className="text-[7.5pt] font-mono-tabular uppercase tracking-widest text-slate-400">
                        {page.pageNumber === 1 ? rfpContext.rfpNumber : ''}
                      </span>
                    )}
                  </div>

                  {/* Page Margin Body */}
                  <div
                    className={`flex-1 flex flex-col gap-3 ${
                      !printPreview
                        ? 'outline-1 outline-dashed outline-slate-200/80 outline-offset-4'
                        : ''
                    }`}
                  >
                    {/* Top Row Drop Zone */}
                    {!printPreview && (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setActiveDropKey(`row-top-${page.pageNumber}`);
                        }}
                        onDragLeave={() => setActiveDropKey(null)}
                        onDrop={(e) => handleRowDropZone(e, firstRowIndexOfPage)}
                        className={`no-print h-2 rounded transition-all ${
                          activeDropKey === `row-top-${page.pageNumber}`
                            ? 'h-5 bg-[#1D6FA5]/20 border border-dashed border-[#1D6FA5]'
                            : ''
                        }`}
                      />
                    )}

                    {page.rows.length === 0 && !printPreview && (
                      <div
                        onDragOver={(e) => {
                          e.preventDefault();
                          setActiveDropKey(`empty-page-${page.pageNumber}`);
                        }}
                        onDragLeave={() => setActiveDropKey(null)}
                        onDrop={(e) => handleRowDropZone(e, firstRowIndexOfPage)}
                        className={`no-print flex-1 min-h-[160px] rounded border-2 border-dashed flex flex-col items-center justify-center p-6 text-center transition-colors ${
                          activeDropKey === `empty-page-${page.pageNumber}`
                            ? 'border-[#1D6FA5] bg-[#1D6FA5]/5'
                            : 'border-slate-300 bg-slate-50/70'
                        }`}
                      >
                        <p className="text-xs font-semibold text-slate-600 mb-2">
                          Empty Page {page.pageNumber} — Drag a Layout Container here
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDropNewLayout('1-col', firstRowIndexOfPage);
                          }}
                          className="px-3 py-1.5 text-xs font-semibold rounded bg-[#0F2744] text-white hover:bg-[#173a64]"
                        >
                          + Insert 1-Column Row
                        </button>
                      </div>
                    )}

                    {page.rows.map((row) => {
                      const flatRowIndex = rowIndexMap.get(row.id) ?? 0;
                      const colWidths = getColumnWidths(row.layoutType);
                      const gapClass = getSpacingGapClass(row.columnSpacing);

                      return (
                        <React.Fragment key={row.id}>
                          <div
                            className={`group/row relative ${
                              !printPreview
                                ? 'rounded-sm hover:ring-1 hover:ring-slate-300 transition-shadow'
                                : ''
                            }`}
                          >
                            {/* Row Quick-Action Toolbar (Hover / Editor only) */}
                            {!printPreview && (
                              <div
                                className="no-print opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 transition-opacity absolute -top-3.5 right-1 z-20 flex items-center gap-0.5 bg-white border border-slate-300 rounded px-1 py-0.5 shadow-sm"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <span
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.setData(
                                      'application/x-rfp-dnd',
                                      JSON.stringify({
                                        kind: 'move-row',
                                        sourceRowId: row.id,
                                      } satisfies DragPayload)
                                    );
                                    e.dataTransfer.effectAllowed = 'move';
                                  }}
                                  className="p-0.5 text-slate-400 hover:text-slate-700 cursor-grab"
                                  title="Drag to reorder row"
                                >
                                  <GripVertical className="w-3.5 h-3.5" />
                                </span>

                                <button
                                  type="button"
                                  aria-label="Move row up"
                                  onClick={() => onStepMoveRow(row.id, 'up')}
                                  className="p-0.5 text-slate-500 hover:text-slate-900"
                                  title="Move row up"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Move row down"
                                  onClick={() => onStepMoveRow(row.id, 'down')}
                                  className="p-0.5 text-slate-500 hover:text-slate-900"
                                  title="Move row down"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>

                                {row.columns.length > 1 && (
                                  <button
                                    type="button"
                                    aria-label="Cycle column spacing"
                                    onClick={() => {
                                      const next: ColumnSpacing =
                                        row.columnSpacing === 'tight'
                                          ? 'normal'
                                          : row.columnSpacing === 'normal'
                                            ? 'wide'
                                            : 'tight';
                                      onUpdateRowSpacing(row.id, next);
                                    }}
                                    className="inline-flex items-center gap-0.5 px-1 py-0.5 text-[10px] font-medium text-slate-600 hover:text-slate-900"
                                    title={`Column spacing: ${row.columnSpacing}`}
                                  >
                                    <Columns className="w-3 h-3" />
                                    {row.columnSpacing}
                                  </button>
                                )}

                                <button
                                  type="button"
                                  aria-label="Duplicate row"
                                  onClick={() => onDuplicateRow(row.id)}
                                  className="p-0.5 text-slate-500 hover:text-slate-900"
                                  title="Duplicate row"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  aria-label="Delete row"
                                  onClick={() => onDeleteRow(row.id)}
                                  className="p-0.5 text-slate-500 hover:text-red-600"
                                  title="Delete row"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}

                            {/* Multi-Column Flex/Grid Row */}
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: colWidths.join(' '),
                              }}
                              className={`${gapClass} items-stretch`}
                            >
                              {row.columns.map((col, colIndex) => {
                                const isActiveCol =
                                  !printPreview &&
                                  activeColumn?.rowId === row.id &&
                                  activeColumn?.colIndex === colIndex;

                                const colDropKey = `col-${row.id}-${colIndex}`;

                                return (
                                  <div
                                    key={col.id}
                                    onClick={(e) => {
                                      if (!printPreview) {
                                        e.stopPropagation();
                                        onSelectColumn(row.id, colIndex);
                                      }
                                    }}
                                    onDragOver={(e) => {
                                      if (printPreview) return;
                                      if (e.dataTransfer.types.includes('application/x-rfp-dnd')) {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setActiveDropKey(colDropKey);
                                      }
                                    }}
                                    onDragLeave={() => {
                                      if (activeDropKey === colDropKey) {
                                        setActiveDropKey(null);
                                      }
                                    }}
                                    onDrop={(e) => {
                                      if (!printPreview) {
                                        handleColumnDrop(e, row.id, colIndex);
                                      }
                                    }}
                                    className={`min-w-0 flex flex-col gap-2.5 transition-colors ${
                                      !printPreview
                                        ? isActiveCol
                                          ? 'ring-1 ring-[#1D6FA5]/60 rounded-sm'
                                          : ''
                                        : ''
                                    } ${
                                      activeDropKey === colDropKey
                                        ? 'bg-[#1D6FA5]/10 ring-2 ring-dashed ring-[#1D6FA5] rounded-sm'
                                        : ''
                                    }`}
                                  >
                                    {/* Empty Column Drop Zone */}
                                    {col.blocks.length === 0 && !printPreview && (
                                      <div className="no-print min-h-[76px] border border-dashed border-slate-300 rounded-sm bg-slate-50/70 flex flex-col items-center justify-center p-3 text-center">
                                        <span className="text-[11px] font-medium text-slate-500">
                                          Drop content block here
                                        </span>
                                        <span className="text-[10px] text-slate-400 mt-0.5">
                                          or click column then pick from Toolbox
                                        </span>
                                      </div>
                                    )}

                                    {col.blocks.map((block, blockIdx) => {
                                      const isBlockSelected =
                                        !printPreview && selectedBlockId === block.id;

                                      return (
                                        <div
                                          key={block.id}
                                          onClick={(e) => {
                                            if (!printPreview) {
                                              e.stopPropagation();
                                              onSelectBlock(block.id, row.id, colIndex);
                                            }
                                          }}
                                          onDragOver={(e) => {
                                            if (printPreview) return;
                                            if (
                                              e.dataTransfer.types.includes(
                                                'application/x-rfp-dnd'
                                              )
                                            ) {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              setActiveDropKey(`blk-${block.id}`);
                                            }
                                          }}
                                          onDrop={(e) => {
                                            if (!printPreview) {
                                              handleColumnDrop(
                                                e,
                                                row.id,
                                                colIndex,
                                                blockIdx
                                              );
                                            }
                                          }}
                                          className={`group/blk relative ${getBlockStyleClasses(
                                            block.style
                                          )} ${
                                            !printPreview
                                              ? isBlockSelected
                                                ? 'ring-2 ring-[#1D6FA5] rounded-sm'
                                                : 'hover:ring-1 hover:ring-slate-300 rounded-sm'
                                              : ''
                                          } ${
                                            activeDropKey === `blk-${block.id}`
                                              ? 'border-t-2 border-t-[#1D6FA5]'
                                              : ''
                                          }`}
                                        >
                                          {/* Block Quick Toolbar */}
                                          {!printPreview && (
                                            <div
                                              className={`no-print ${
                                                isBlockSelected
                                                  ? 'opacity-100'
                                                  : 'opacity-0 group-hover/blk:opacity-100'
                                              } transition-opacity absolute -top-3 left-1 z-20 flex items-center gap-0.5 bg-[#0F2744] text-white rounded px-1 py-0.5 shadow-sm`}
                                              onClick={(e) => e.stopPropagation()}
                                            >
                                              <span
                                                draggable
                                                onDragStart={(e) => {
                                                  e.dataTransfer.setData(
                                                    'application/x-rfp-dnd',
                                                    JSON.stringify({
                                                      kind: 'move-block',
                                                      sourceRowId: row.id,
                                                      sourceColIndex: colIndex,
                                                      blockId: block.id,
                                                    } satisfies DragPayload)
                                                  );
                                                  e.dataTransfer.effectAllowed = 'move';
                                                }}
                                                className="p-0.5 text-white/80 hover:text-white cursor-grab"
                                                title="Drag block to another column or row"
                                              >
                                                <GripVertical className="w-3 h-3" />
                                              </span>
                                              <button
                                                type="button"
                                                aria-label="Move block up"
                                                onClick={() =>
                                                  onStepMoveBlock(
                                                    row.id,
                                                    colIndex,
                                                    block.id,
                                                    'up'
                                                  )
                                                }
                                                className="p-0.5 text-white/80 hover:text-white"
                                                title="Move block up"
                                              >
                                                <ArrowUp className="w-3 h-3" />
                                              </button>
                                              <button
                                                type="button"
                                                aria-label="Move block down"
                                                onClick={() =>
                                                  onStepMoveBlock(
                                                    row.id,
                                                    colIndex,
                                                    block.id,
                                                    'down'
                                                  )
                                                }
                                                className="p-0.5 text-white/80 hover:text-white"
                                                title="Move block down"
                                              >
                                                <ArrowDown className="w-3 h-3" />
                                              </button>
                                              {(block.type === 'rich-text' ||
                                                block.type === 'team-member') && (
                                                <button
                                                  type="button"
                                                  aria-label="AI Brain Dump"
                                                  onClick={() =>
                                                    onOpenAiBrainDump(block.id)
                                                  }
                                                  className="inline-flex items-center gap-0.5 px-1 py-0.5 text-[10px] font-semibold bg-[#1D6FA5] hover:bg-[#165985] rounded text-white"
                                                  title="AI Brain Dump"
                                                >
                                                  <Sparkles className="w-2.5 h-2.5" />
                                                  AI
                                                </button>
                                              )}
                                              <button
                                                type="button"
                                                aria-label="Duplicate block"
                                                onClick={() =>
                                                  onDuplicateBlock(
                                                    row.id,
                                                    colIndex,
                                                    block.id
                                                  )
                                                }
                                                className="p-0.5 text-white/80 hover:text-white"
                                                title="Duplicate block"
                                              >
                                                <Copy className="w-3 h-3" />
                                              </button>
                                              <button
                                                type="button"
                                                aria-label="Delete block"
                                                onClick={() =>
                                                  onDeleteBlock(
                                                    row.id,
                                                    colIndex,
                                                    block.id
                                                  )
                                                }
                                                className="p-0.5 text-white/80 hover:text-red-300"
                                                title="Delete block"
                                              >
                                                <Trash2 className="w-3 h-3" />
                                              </button>
                                            </div>
                                          )}

                                          {renderBlockContent(block)}
                                        </div>
                                      );
                                    })}
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Inter-Row Drop Zone */}
                          {!printPreview && (
                            <div
                              onDragOver={(e) => {
                                e.preventDefault();
                                setActiveDropKey(`row-after-${row.id}`);
                              }}
                              onDragLeave={() => setActiveDropKey(null)}
                              onDrop={(e) => handleRowDropZone(e, flatRowIndex + 1)}
                              className={`no-print h-2 rounded transition-all ${
                                activeDropKey === `row-after-${row.id}`
                                  ? 'h-5 bg-[#1D6FA5]/20 border border-dashed border-[#1D6FA5]'
                                  : ''
                              }`}
                            />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Running Footer */}
                  <div className="h-6 flex items-center justify-between border-t border-slate-200/80 pt-1.5 mt-3 shrink-0">
                    {theme.showRunningFooter ? (
                      <>
                        <span className="text-[8pt] text-slate-500 truncate max-w-[75%]">
                          {footerDisplay}
                        </span>
                        <span className="text-[8pt] font-mono-tabular font-medium text-slate-500">
                          Page {page.pageNumber} of {pages.length}
                        </span>
                      </>
                    ) : (
                      <span />
                    )}
                  </div>
                </section>
              </div>

              {/* Manual Page Break Ribbon between sheets (Editor Mode Only) */}
              {!printPreview &&
                breakAfterThisPage &&
                visibleIdx < visiblePages.length - 1 && (
                  <div className="no-print w-full max-w-[8.5in] flex items-center gap-3 px-2">
                    <div className="flex-1 border-t border-dashed border-slate-400" />
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-white border border-slate-300 text-[11px] font-medium text-slate-600 shadow-xs">
                      <Scissors className="w-3.5 h-3.5 text-[#1D6FA5]" />
                      <span>Manual Page Break</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteRow(breakAfterThisPage.id);
                        }}
                        className="text-red-600 hover:underline font-semibold ml-1"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="flex-1 border-t border-dashed border-slate-400" />
                  </div>
                )}
            </React.Fragment>
          );
        })}

        {/* Bottom Append Drop Zone in Editor */}
        {!printPreview && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setActiveDropKey('row-end');
            }}
            onDragLeave={() => setActiveDropKey(null)}
            onDrop={(e) => handleRowDropZone(e, rows.length)}
            className={`no-print w-full max-w-[8.5in] py-3 border-2 border-dashed rounded text-center text-xs transition-colors ${
              activeDropKey === 'row-end'
                ? 'border-[#1D6FA5] bg-[#1D6FA5]/10 text-[#0F2744] font-semibold'
                : 'border-slate-300/80 text-slate-500 bg-white/50'
            }`}
          >
            Drag any Layout Container here to append a new section or page break
          </div>
        )}
      </div>
    </main>
  );
};
