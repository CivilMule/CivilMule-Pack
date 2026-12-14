import React, { useEffect, useMemo, useState } from 'react';
import { TopBar } from './TopBar';
import { LeftToolbox } from './LeftToolbox';
import { CenterCanvas } from './CenterCanvas';
import { RightPropertiesPanel } from './RightPropertiesPanel';
import { RfpContextDrawer } from './RfpContextDrawer';
import { AiBrainDumpDrawer } from './AiBrainDumpDrawer';
import { createStarterDocument } from '../data/starterDocument';
import type {
  BlockStyle,
  ColumnSpacing,
  ContentBlockType,
  DocumentTheme,
  LayoutType,
  RfpContext,
  RfpDocument,
} from '../types/rfp';
import {
  createDefaultBlock,
  createLayoutRow,
  deleteBlock,
  deleteRow,
  duplicateBlock,
  duplicateRow,
  findBlockById,
  insertBlockInColumn,
  insertRowAt,
  moveBlock,
  moveRow,
  paginateRows,
  sanitizeRichHtml,
  stepMoveBlock,
  stepMoveRow,
  syncCoverWithContext,
  updateBlockById,
  validateAndNormalizeDocument,
} from '../utils/documentOps';

interface PackageBuilderWorkspaceProps {
  pursuitId: string;
  initialDoc: RfpDocument;
  onSaveDoc: (pursuitId: string, doc: RfpDocument) => void;
  onBackToPack: () => void;
}

export const PackageBuilderWorkspace: React.FC<PackageBuilderWorkspaceProps> = ({
  pursuitId,
  initialDoc,
  onSaveDoc,
  onBackToPack,
}) => {
  const [doc, setDoc] = useState<RfpDocument>(initialDoc);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [activeColumn, setActiveColumn] = useState<{
    rowId: string;
    colIndex: number;
  } | null>(null);
  const [printPreview, setPrintPreview] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);
  const [aiTargetBlockId, setAiTargetBlockId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    onSaveDoc(pursuitId, doc);
  }, [pursuitId, doc]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const pages = useMemo(() => paginateRows(doc.rows), [doc.rows]);

  const selectedLocation = useMemo(
    () => findBlockById(doc.rows, selectedBlockId),
    [doc.rows, selectedBlockId]
  );

  const aiTargetLocation = useMemo(
    () => findBlockById(doc.rows, aiTargetBlockId),
    [doc.rows, aiTargetBlockId]
  );

  const updateRows = (updater: (rows: RfpDocument['rows']) => RfpDocument['rows']) => {
    setDoc((prev) => ({
      ...prev,
      rows: updater(prev.rows),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleContextChange = (nextContext: RfpContext) => {
    setDoc((prev) => ({
      ...prev,
      rfpContext: nextContext,
      rows: syncCoverWithContext(prev.rows, prev.rfpContext, nextContext),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleUpdateTheme = (patch: Partial<DocumentTheme>) => {
    setDoc((prev) => ({
      ...prev,
      theme: { ...prev.theme, ...patch },
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleAddLayoutFromToolbox = (layoutType: LayoutType, targetIndex?: number) => {
    const newRow = createLayoutRow(layoutType);
    updateRows((rows) => insertRowAt(rows, newRow, targetIndex));
    if (newRow.columns.length > 0) {
      setActiveColumn({ rowId: newRow.id, colIndex: 0 });
    }
    setSelectedBlockId(null);
  };

  const handleAddBlockFromToolbox = (blockType: ContentBlockType) => {
    const newBlock = createDefaultBlock(blockType);
    setDoc((prev) => {
      let targetRowId = activeColumn?.rowId;
      let targetColIndex = activeColumn?.colIndex ?? 0;
      let workingRows = prev.rows;

      const targetRowExists = workingRows.some(
        (r) => r.id === targetRowId && r.columns.length > targetColIndex
      );

      if (!targetRowExists) {
        const firstContentRow = workingRows.find((r) => r.columns.length > 0);
        if (firstContentRow) {
          targetRowId = firstContentRow.id;
          targetColIndex = 0;
        } else {
          const fresh = createLayoutRow('1-col');
          workingRows = insertRowAt(workingRows, fresh);
          targetRowId = fresh.id;
          targetColIndex = 0;
        }
      }

      const nextRows = insertBlockInColumn(
        workingRows,
        targetRowId!,
        targetColIndex,
        newBlock
      );
      return {
        ...prev,
        rows: nextRows,
        updatedAt: new Date().toISOString(),
      };
    });
    setSelectedBlockId(newBlock.id);
  };

  const handleDropNewBlock = (
    blockType: ContentBlockType,
    targetRowId: string,
    targetColIndex: number,
    targetBlockIndex?: number
  ) => {
    const newBlock = createDefaultBlock(blockType);
    updateRows((rows) =>
      insertBlockInColumn(rows, targetRowId, targetColIndex, newBlock, targetBlockIndex)
    );
    setSelectedBlockId(newBlock.id);
    setActiveColumn({ rowId: targetRowId, colIndex: targetColIndex });
  };

  const handleUpdateBlockStyle = (blockId: string, patch: Partial<BlockStyle>) => {
    updateRows((rows) =>
      updateBlockById(rows, blockId, (blk) => ({
        ...blk,
        style: { ...blk.style, ...patch },
      }))
    );
  };

  const handleUpdateBlockData = (
    blockId: string,
    dataPatch: Record<string, unknown>
  ) => {
    updateRows((rows) =>
      updateBlockById(rows, blockId, (blk) => ({
        ...blk,
        data: { ...(blk.data as unknown as Record<string, unknown>), ...dataPatch },
      }) as unknown as typeof blk)
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = (doc.rfpContext.rfpNumber || 'rfp-package')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-');
    link.download = `${slug}-proposal.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setToastMessage('RFP package JSON exported.');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const starter = createStarterDocument();
      const validated = validateAndNormalizeDocument(parsed, starter);
      if (!validated) {
        setToastMessage('Invalid RFP package JSON format.');
        return;
      }
      setDoc(validated);
      setSelectedBlockId(null);
      setActiveColumn(null);
      setToastMessage('RFP package JSON loaded.');
    } catch {
      setToastMessage('Could not read JSON file.');
    }
  };

  const handleResetSample = () => {
    const starter = createStarterDocument();
    setDoc(starter);
    setSelectedBlockId(null);
    setActiveColumn(null);
    setPrintPreview(false);
    setToastMessage('Workspace reset to sample Municipal Stormwater RFP.');
  };

  const handleExportPdf = () => {
    setSelectedBlockId(null);
    window.setTimeout(() => {
      window.print();
    }, 60);
  };

  const aiTargetExistingHtml = useMemo(() => {
    const blk = aiTargetLocation?.block;
    if (!blk) return '';
    if (blk.type === 'rich-text') return blk.data.html;
    if (blk.type === 'team-member') return blk.data.bioHtml;
    return '';
  }, [aiTargetLocation]);

  const aiTargetLabel = useMemo(() => {
    const blk = aiTargetLocation?.block;
    if (!blk) return 'Content Block';
    if (blk.type === 'team-member') return `Team Bio (${blk.data.name})`;
    if (blk.type === 'rich-text') {
      return blk.data.sectionRole
        ? `Rich Text (${blk.data.sectionRole})`
        : 'Rich Text Block';
    }
    return 'Content Block';
  }, [aiTargetLocation]);

  const aiTargetRole = useMemo(() => {
    const blk = aiTargetLocation?.block;
    if (!blk) return 'Technical Approach';
    if (blk.type === 'team-member') return 'Key Personnel Bio';
    if (blk.type === 'rich-text') return blk.data.sectionRole || 'Technical Approach';
    return 'Technical Approach';
  }, [aiTargetLocation]);

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-slate-100 text-slate-900 print-canvas-reset">
      <TopBar
        rfpContext={doc.rfpContext}
        pageCount={pages.length}
        printPreview={printPreview}
        onTogglePrintPreview={() => {
          setPrintPreview((prev) => !prev);
          setSelectedBlockId(null);
        }}
        onOpenContextModal={() => setContextOpen(true)}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onResetSample={handleResetSample}
        onExportPdf={handleExportPdf}
        onBackToPack={onBackToPack}
      />

      <div className="flex-1 min-h-0 flex overflow-hidden print-canvas-reset">
        {!printPreview && (
          <LeftToolbox
            onAddLayout={(layoutType) => handleAddLayoutFromToolbox(layoutType)}
            onAddBlock={handleAddBlockFromToolbox}
            hasActiveTargetColumn={Boolean(activeColumn)}
          />
        )}

        <CenterCanvas
          pages={pages}
          rows={doc.rows}
          rfpContext={doc.rfpContext}
          theme={doc.theme}
          selectedBlockId={selectedBlockId}
          activeColumn={activeColumn}
          printPreview={printPreview}
          onSelectBlock={(blockId, rowId, colIndex) => {
            setSelectedBlockId(blockId);
            if (rowId && colIndex !== undefined) {
              setActiveColumn({ rowId, colIndex });
            }
          }}
          onSelectColumn={(rowId, colIndex) => {
            setActiveColumn({ rowId, colIndex });
            setSelectedBlockId(null);
          }}
          onDropNewLayout={(layoutType, targetRowIndex) =>
            handleAddLayoutFromToolbox(layoutType, targetRowIndex)
          }
          onMoveRow={(sourceRowId, targetRowIndex) =>
            updateRows((rows) => moveRow(rows, sourceRowId, targetRowIndex))
          }
          onStepMoveRow={(rowId, dir) =>
            updateRows((rows) => stepMoveRow(rows, rowId, dir))
          }
          onDuplicateRow={(rowId) =>
            updateRows((rows) => duplicateRow(rows, rowId))
          }
          onDeleteRow={(rowId) => {
            updateRows((rows) => deleteRow(rows, rowId));
            if (activeColumn?.rowId === rowId) setActiveColumn(null);
          }}
          onUpdateRowSpacing={(rowId, spacing: ColumnSpacing) =>
            updateRows((rows) =>
              rows.map((r) =>
                r.id === rowId ? { ...r, columnSpacing: spacing } : r
              )
            )
          }
          onDropNewBlock={handleDropNewBlock}
          onMoveBlock={(sRow, sCol, bId, tRow, tCol, tIdx) => {
            updateRows((rows) =>
              moveBlock(rows, sRow, sCol, bId, tRow, tCol, tIdx)
            );
            setSelectedBlockId(bId);
            setActiveColumn({ rowId: tRow, colIndex: tCol });
          }}
          onStepMoveBlock={(rowId, colIndex, blockId, dir) =>
            updateRows((rows) => stepMoveBlock(rows, rowId, colIndex, blockId, dir))
          }
          onDuplicateBlock={(rowId, colIndex, blockId) =>
            updateRows((rows) => duplicateBlock(rows, rowId, colIndex, blockId))
          }
          onDeleteBlock={(rowId, colIndex, blockId) => {
            updateRows((rows) => deleteBlock(rows, rowId, colIndex, blockId));
            if (selectedBlockId === blockId) setSelectedBlockId(null);
          }}
          onUpdateBlockData={handleUpdateBlockData}
          onOpenAiBrainDump={(blockId) => setAiTargetBlockId(blockId)}
        />

        {!printPreview && (
          <RightPropertiesPanel
            selectedBlock={selectedLocation?.block ?? null}
            theme={doc.theme}
            onUpdateBlockStyle={handleUpdateBlockStyle}
            onUpdateBlockData={handleUpdateBlockData}
            onUpdateTheme={handleUpdateTheme}
            onOpenAiBrainDump={(blockId) => setAiTargetBlockId(blockId)}
          />
        )}
      </div>

      <RfpContextDrawer
        open={contextOpen}
        context={doc.rfpContext}
        onChange={handleContextChange}
        onClose={() => setContextOpen(false)}
      />

      <AiBrainDumpDrawer
        open={Boolean(aiTargetBlockId && aiTargetLocation)}
        targetLabel={aiTargetLabel}
        initialRole={aiTargetRole}
        existingHtml={aiTargetExistingHtml}
        rfpContext={doc.rfpContext}
        onClose={() => setAiTargetBlockId(null)}
        onInsertReplace={(html) => {
          if (!aiTargetLocation) return;
          const clean = sanitizeRichHtml(html);
          if (aiTargetLocation.block.type === 'rich-text') {
            handleUpdateBlockData(aiTargetLocation.block.id, { html: clean });
          } else if (aiTargetLocation.block.type === 'team-member') {
            handleUpdateBlockData(aiTargetLocation.block.id, { bioHtml: clean });
          }
        }}
        onAppend={(html) => {
          if (!aiTargetLocation) return;
          const clean = sanitizeRichHtml(html);
          if (aiTargetLocation.block.type === 'rich-text') {
            handleUpdateBlockData(aiTargetLocation.block.id, {
              html: `${aiTargetLocation.block.data.html}${clean}`,
            });
          } else if (aiTargetLocation.block.type === 'team-member') {
            handleUpdateBlockData(aiTargetLocation.block.id, {
              bioHtml: `${aiTargetLocation.block.data.bioHtml}${clean}`,
            });
          }
        }}
      />

      {toastMessage && (
        <div className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded bg-[#0F2744] text-white text-xs font-medium shadow-lg">
          {toastMessage}
        </div>
      )}
    </div>
  );
};
