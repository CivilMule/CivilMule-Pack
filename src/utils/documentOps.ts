import type {
  BlockStyle,
  ColumnSlot,
  ContentBlock,
  ContentBlockType,
  DocumentPage,
  LayoutRow,
  LayoutType,
  RfpContext,
  RfpDocument,
} from '../types/rfp';

let idCounter = 1;
export function createId(prefix = 'id'): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

export const DEFAULT_BLOCK_STYLE: BlockStyle = {
  padding: 'compact',
  backgroundTint: 'none',
  border: 'none',
  textAlign: 'left',
};

export function sanitizeRichHtml(rawHtml: string): string {
  if (!rawHtml || typeof rawHtml !== 'string') return '<p></p>';
  // Strip script/style/iframe/object/svg tags and event handlers cleanly
  let cleaned = rawHtml
    .replace(/<(script|style|iframe|object|embed|form|input|button|textarea)[^>]*>[\s\S]*?<\/\1>/gi, '')
    .replace(/<(script|style|iframe|object|embed|form|input|button|textarea)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data:text\/html/gi, '');

  // Strip disallowed tags while keeping inner text, preserving clean formatting tags
  const allowedTags = new Set(['h1', 'h2', 'h3', 'p', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'br', 'div', 'span']);
  cleaned = cleaned.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (match, tagName: string) => {
    const lower = tagName.toLowerCase();
    if (!allowedTags.has(lower)) {
      return '';
    }
    if (match.startsWith('</')) {
      return `</${lower}>`;
    }
    if (lower === 'br') return '<br />';
    return `<${lower}>`;
  });

  const trimmed = cleaned.trim();
  return trimmed.length > 0 ? trimmed : '<p></p>';
}

export function stripHtmlToPlainText(html: string): string {
  if (!html) return '';
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|h1|h2|h3|li|div)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function getColumnWidths(layoutType: LayoutType): string[] {
  switch (layoutType) {
    case '1-col':
      return ['100%'];
    case '2-col-50-50':
      return ['50%', '50%'];
    case '2-col-30-70':
      return ['30%', '70%'];
    case '2-col-70-30':
      return ['70%', '30%'];
    case '3-col':
      return ['33.333%', '33.333%', '33.333%'];
    case 'page-break':
      return [];
  }
}

export function createDefaultBlock(type: ContentBlockType): ContentBlock {
  const id = createId('blk');
  const style: BlockStyle = { ...DEFAULT_BLOCK_STYLE };

  switch (type) {
    case 'rich-text':
      return {
        id,
        type,
        style,
        data: {
          sectionRole: 'Technical Approach',
          html: '<h3>Engineering Narrative</h3><p>Click directly on this text to edit headings, paragraphs, bold emphasis, or bulleted lists. Use <strong>AI Brain Dump</strong> in the toolbar or properties panel to turn quick field notes into formal RFP prose.</p><ul><li>Hydrologic &amp; hydraulic modeling quality control</li><li>Seamless agency permitting and utility coordination</li></ul>',
        },
      };
    case 'image':
      return {
        id,
        type,
        style,
        data: {
          src: '',
          caption: 'Figure: Proposed site corridor and civil infrastructure improvements.',
          widthPct: 100,
          alignment: 'center',
        },
      };
    case 'section-header':
      return {
        id,
        type,
        style: { ...style, padding: 'none' },
        data: {
          sectionNumber: '03',
          title: 'Project Methodology & Quality Assurance',
          subtitle: 'Delivering zero-change-order PS&E packages on municipal schedule',
          variant: 'banner',
        },
      };
    case 'key-metrics':
      return {
        id,
        type,
        style: { ...style, backgroundTint: 'slate', border: 'accent-top', padding: 'normal' },
        data: {
          heading: 'Project Delivery Highlights',
          items: [
            { id: createId('m'), value: '99.4%', label: 'On-Time PS&E Submittal Rate' },
            { id: createId('m'), value: '0', label: 'Design-Error Change Orders' },
            { id: createId('m'), value: '15%', label: 'Certified DBE Participation' },
          ],
        },
      };
    case 'data-table':
      return {
        id,
        type,
        style,
        data: {
          title: 'Phase Delivery Schedule & Milestones',
          headers: ['Milestone Phase', 'Key Deliverables', 'Target Week'],
          rows: [
            ['Phase 1: Field Survey & H&H', 'Topographic survey, HEC-RAS 2D base model', 'Weeks 1–4'],
            ['Phase 2: 30% / 60% PS&E', 'Culvert sizing, utility conflict matrix, plans', 'Weeks 5–12'],
            ['Phase 3: 90% / Final Bid Docs', 'Stamped plans, engineer estimate, spec book', 'Weeks 13–20'],
          ],
        },
      };
    case 'team-member':
      return {
        id,
        type,
        style: { ...style, backgroundTint: 'slate', border: 'subtle', padding: 'normal' },
        data: {
          photoSrc: '',
          name: 'Elena Vance, P.E., CFM',
          credentials: 'OR PE #89412 · Certified Floodplain Manager',
          role: 'Lead Hydraulic & Drainage Engineer',
          bioHtml:
            '<p>Ms. Vance brings 16 years of municipal stormwater design and box culvert rehabilitation experience across Pacific Northwest watersheds, specializing in HEC-RAS 2D unsteady flow modeling and fish-passage compliance.</p>',
        },
      };
  }
}

export function createLayoutRow(layoutType: LayoutType): LayoutRow {
  const columnWidths = getColumnWidths(layoutType);
  const columns: ColumnSlot[] = columnWidths.map(() => ({
    id: createId('col'),
    blocks: [],
  }));

  return {
    id: createId('row'),
    layoutType,
    columnSpacing: 'normal',
    columns,
  };
}

export function paginateRows(rows: LayoutRow[]): DocumentPage[] {
  const pages: DocumentPage[] = [];
  let currentRows: LayoutRow[] = [];

  for (const row of rows) {
    if (row.layoutType === 'page-break') {
      pages.push({
        pageIndex: pages.length,
        pageNumber: pages.length + 1,
        rows: currentRows,
      });
      currentRows = [];
    } else {
      currentRows.push(row);
    }
  }

  // Always include final page (or single page if document has only page-break or is empty)
  pages.push({
    pageIndex: pages.length,
    pageNumber: pages.length + 1,
    rows: currentRows,
  });

  return pages;
}

export function insertRowAt(
  rows: LayoutRow[],
  newRow: LayoutRow,
  targetIndex?: number
): LayoutRow[] {
  const next = [...rows];
  if (targetIndex === undefined || targetIndex < 0 || targetIndex > next.length) {
    next.push(newRow);
  } else {
    next.splice(targetIndex, 0, newRow);
  }
  return next;
}

export function moveRow(
  rows: LayoutRow[],
  sourceRowId: string,
  targetIndex: number
): LayoutRow[] {
  const currentIdx = rows.findIndex((r) => r.id === sourceRowId);
  if (currentIdx === -1) return rows;
  const clampedTarget = Math.max(0, Math.min(targetIndex, rows.length));
  if (currentIdx === clampedTarget || currentIdx + 1 === clampedTarget) {
    // Allow moving accurately by removing first then adjusting index
  }
  const next = [...rows];
  const [moved] = next.splice(currentIdx, 1);
  const adjustedIdx = currentIdx < clampedTarget ? clampedTarget - 1 : clampedTarget;
  next.splice(Math.max(0, Math.min(adjustedIdx, next.length)), 0, moved);
  return next;
}

export function stepMoveRow(
  rows: LayoutRow[],
  rowId: string,
  direction: 'up' | 'down'
): LayoutRow[] {
  const idx = rows.findIndex((r) => r.id === rowId);
  if (idx === -1) return rows;
  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= rows.length) return rows;
  const next = [...rows];
  const [item] = next.splice(idx, 1);
  next.splice(targetIdx, 0, item);
  return next;
}

function cloneBlockWithNewId(block: ContentBlock): ContentBlock {
  const clonedData = structuredClone(block.data);
  if (block.type === 'key-metrics') {
    (clonedData as any).items = (clonedData as any).items.map((item: any) => ({
      ...item,
      id: createId('m'),
    }));
  }
  return {
    ...block,
    id: createId('blk'),
    style: { ...block.style },
    data: clonedData,
  } as ContentBlock;
}

export function duplicateRow(rows: LayoutRow[], rowId: string): LayoutRow[] {
  const idx = rows.findIndex((r) => r.id === rowId);
  if (idx === -1) return rows;
  const source = rows[idx];
  const copy: LayoutRow = {
    ...source,
    id: createId('row'),
    columns: source.columns.map((col) => ({
      id: createId('col'),
      blocks: col.blocks.map(cloneBlockWithNewId),
    })),
  };
  const next = [...rows];
  next.splice(idx + 1, 0, copy);
  return next;
}

export function deleteRow(rows: LayoutRow[], rowId: string): LayoutRow[] {
  return rows.filter((r) => r.id !== rowId);
}

export function insertBlockInColumn(
  rows: LayoutRow[],
  rowId: string,
  colIndex: number,
  block: ContentBlock,
  targetBlockIndex?: number
): LayoutRow[] {
  return rows.map((row) => {
    if (row.id !== rowId) return row;
    const cols = row.columns.map((col, idx) => {
      if (idx !== colIndex) return col;
      const blocks = [...col.blocks];
      if (
        targetBlockIndex === undefined ||
        targetBlockIndex < 0 ||
        targetBlockIndex > blocks.length
      ) {
        blocks.push(block);
      } else {
        blocks.splice(targetBlockIndex, 0, block);
      }
      return { ...col, blocks };
    });
    return { ...row, columns: cols };
  });
}

export function moveBlock(
  rows: LayoutRow[],
  sourceRowId: string,
  sourceColIndex: number,
  blockId: string,
  targetRowId: string,
  targetColIndex: number,
  targetBlockIndex?: number
): LayoutRow[] {
  let extracted: ContentBlock | null = null;

  const afterRemove = rows.map((row) => {
    if (row.id !== sourceRowId) return row;
    const cols = row.columns.map((col, idx) => {
      if (idx !== sourceColIndex) return col;
      const found = col.blocks.find((b) => b.id === blockId);
      if (found) extracted = found;
      return {
        ...col,
        blocks: col.blocks.filter((b) => b.id !== blockId),
      };
    });
    return { ...row, columns: cols };
  });

  if (!extracted) return rows;

  // Adjust index if moving within the same column downwards
  let adjustedTargetIndex = targetBlockIndex;
  if (
    sourceRowId === targetRowId &&
    sourceColIndex === targetColIndex &&
    targetBlockIndex !== undefined
  ) {
    const sourceRow = rows.find((r) => r.id === sourceRowId);
    const sourceCol = sourceRow?.columns[sourceColIndex];
    const origIdx = sourceCol?.blocks.findIndex((b) => b.id === blockId) ?? -1;
    if (origIdx !== -1 && origIdx < targetBlockIndex) {
      adjustedTargetIndex = Math.max(0, targetBlockIndex - 1);
    }
  }

  return insertBlockInColumn(
    afterRemove,
    targetRowId,
    targetColIndex,
    extracted,
    adjustedTargetIndex
  );
}

export function stepMoveBlock(
  rows: LayoutRow[],
  rowId: string,
  colIndex: number,
  blockId: string,
  direction: 'up' | 'down'
): LayoutRow[] {
  return rows.map((row) => {
    if (row.id !== rowId) return row;
    const cols = row.columns.map((col, idx) => {
      if (idx !== colIndex) return col;
      const bIdx = col.blocks.findIndex((b) => b.id === blockId);
      if (bIdx === -1) return col;
      const targetIdx = direction === 'up' ? bIdx - 1 : bIdx + 1;
      if (targetIdx < 0 || targetIdx >= col.blocks.length) return col;
      const nextBlocks = [...col.blocks];
      const [moved] = nextBlocks.splice(bIdx, 1);
      nextBlocks.splice(targetIdx, 0, moved);
      return { ...col, blocks: nextBlocks };
    });
    return { ...row, columns: cols };
  });
}

export function duplicateBlock(
  rows: LayoutRow[],
  rowId: string,
  colIndex: number,
  blockId: string
): LayoutRow[] {
  return rows.map((row) => {
    if (row.id !== rowId) return row;
    const cols = row.columns.map((col, idx) => {
      if (idx !== colIndex) return col;
      const bIdx = col.blocks.findIndex((b) => b.id === blockId);
      if (bIdx === -1) return col;
      const copy = cloneBlockWithNewId(col.blocks[bIdx]);
      const nextBlocks = [...col.blocks];
      nextBlocks.splice(bIdx + 1, 0, copy);
      return { ...col, blocks: nextBlocks };
    });
    return { ...row, columns: cols };
  });
}

export function deleteBlock(
  rows: LayoutRow[],
  rowId: string,
  colIndex: number,
  blockId: string
): LayoutRow[] {
  return rows.map((row) => {
    if (row.id !== rowId) return row;
    const cols = row.columns.map((col, idx) => {
      if (idx !== colIndex) return col;
      return {
        ...col,
        blocks: col.blocks.filter((b) => b.id !== blockId),
      };
    });
    return { ...row, columns: cols };
  });
}

export function updateBlockById(
  rows: LayoutRow[],
  blockId: string,
  updater: (block: ContentBlock) => ContentBlock
): LayoutRow[] {
  return rows.map((row) => ({
    ...row,
    columns: row.columns.map((col) => ({
      ...col,
      blocks: col.blocks.map((block) => (block.id === blockId ? updater(block) : block)),
    })),
  }));
}

export function findBlockById(
  rows: LayoutRow[],
  blockId: string | null
): { rowId: string; colIndex: number; block: ContentBlock } | null {
  if (!blockId) return null;
  for (const row of rows) {
    for (let colIndex = 0; colIndex < row.columns.length; colIndex += 1) {
      const found = row.columns[colIndex].blocks.find((b) => b.id === blockId);
      if (found) {
        return { rowId: row.id, colIndex, block: found };
      }
    }
  }
  return null;
}

export function syncCoverWithContext(
  rows: LayoutRow[],
  prevContext: RfpContext,
  nextContext: RfpContext
): LayoutRow[] {
  return rows.map((row) => ({
    ...row,
    columns: row.columns.map((col) => ({
      ...col,
      blocks: col.blocks.map((block) => {
        if (block.type === 'section-header' && block.data.variant === 'cover-hero') {
          const titleMatchesPrev =
            block.data.title.trim() === prevContext.projectTitle.trim() ||
            block.data.title.trim() === '';
          const nextTitle = titleMatchesPrev ? nextContext.projectTitle : block.data.title;
          const prevSubExpected = `Prepared for ${prevContext.clientAgency} · ${prevContext.rfpNumber}`;
          const nextSub =
            block.data.subtitle.trim() === prevSubExpected
              ? `Prepared for ${nextContext.clientAgency} · ${nextContext.rfpNumber}`
              : block.data.subtitle;
          return {
            ...block,
            data: {
              ...block.data,
              title: nextTitle,
              subtitle: nextSub,
            },
          };
        }
        return block;
      }),
    })),
  }));
}

export function validateAndNormalizeDocument(
  raw: unknown,
  fallback: RfpDocument
): RfpDocument | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (candidate.version !== 2) return null;
  if (!candidate.rfpContext || typeof candidate.rfpContext !== 'object') return null;
  if (!candidate.theme || typeof candidate.theme !== 'object') return null;
  if (!Array.isArray(candidate.rows)) return null;

  const ctx = candidate.rfpContext as Partial<RfpContext>;
  const thm = candidate.theme as Partial<RfpDocument['theme']>;

  const normalizedRows: LayoutRow[] = candidate.rows
    .filter((r): r is LayoutRow => {
      if (!r || typeof r !== 'object') return false;
      const rowObj = r as Partial<LayoutRow>;
      return (
        typeof rowObj.id === 'string' &&
        typeof rowObj.layoutType === 'string' &&
        Array.isArray(rowObj.columns)
      );
    })
    .map((r) => ({
      id: r.id,
      layoutType: r.layoutType,
      columnSpacing: r.columnSpacing || 'normal',
      columns: r.columns.map((col) => ({
        id: typeof col.id === 'string' ? col.id : createId('col'),
        blocks: Array.isArray(col.blocks) ? col.blocks : [],
      })),
    }));

  if (normalizedRows.length === 0) return null;

  return {
    version: 2,
    rfpContext: {
      ...fallback.rfpContext,
      ...ctx,
    },
    theme: {
      ...fallback.theme,
      ...thm,
    },
    rows: normalizedRows,
    updatedAt:
      typeof candidate.updatedAt === 'string' ? candidate.updatedAt : new Date().toISOString(),
  };
}
