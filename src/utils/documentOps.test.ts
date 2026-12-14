import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultBlock,
  createLayoutRow,
  deleteBlock,
  deleteRow,
  duplicateBlock,
  duplicateRow,
  insertBlockInColumn,
  insertRowAt,
  moveBlock,
  moveRow,
  paginateRows,
  sanitizeRichHtml,
  stepMoveBlock,
  stepMoveRow,
  stripHtmlToPlainText,
  syncCoverWithContext,
  validateAndNormalizeDocument,
} from './documentOps.ts';
import type { RfpContext, RfpDocument } from '../types/rfp.ts';

describe('documentOps pure layout and block operations', () => {
  it('creates rows with exact column counts for every layout type', () => {
    assert.equal(createLayoutRow('1-col').columns.length, 1);
    assert.equal(createLayoutRow('2-col-50-50').columns.length, 2);
    assert.equal(createLayoutRow('2-col-30-70').columns.length, 2);
    assert.equal(createLayoutRow('2-col-70-30').columns.length, 2);
    assert.equal(createLayoutRow('3-col').columns.length, 3);
    assert.equal(createLayoutRow('page-break').columns.length, 0);
  });

  it('paginates rows accurately around page-break dividers', () => {
    const r1 = createLayoutRow('1-col');
    const brk = createLayoutRow('page-break');
    const r2 = createLayoutRow('2-col-50-50');
    const r3 = createLayoutRow('3-col');

    const pages = paginateRows([r1, brk, r2, r3]);
    assert.equal(pages.length, 2);
    assert.equal(pages[0].pageNumber, 1);
    assert.equal(pages[0].rows.map((r) => r.id).join(','), r1.id);
    assert.equal(pages[1].pageNumber, 2);
    assert.equal(pages[1].rows.map((r) => r.id).join(','), `${r2.id},${r3.id}`);
  });

  it('inserts, reorders, duplicates, and deletes rows immutably', () => {
    const r1 = createLayoutRow('1-col');
    const r2 = createLayoutRow('2-col-30-70');
    const r3 = createLayoutRow('3-col');

    let rows = insertRowAt([r1, r3], r2, 1);
    assert.deepEqual(rows.map((r) => r.id), [r1.id, r2.id, r3.id]);

    rows = moveRow(rows, r3.id, 0);
    assert.deepEqual(rows.map((r) => r.id), [r3.id, r1.id, r2.id]);

    rows = stepMoveRow(rows, r1.id, 'up');
    assert.deepEqual(rows.map((r) => r.id), [r1.id, r3.id, r2.id]);

    rows = duplicateRow(rows, r1.id);
    assert.equal(rows.length, 4);
    assert.notEqual(rows[0].id, rows[1].id);

    rows = deleteRow(rows, rows[1].id);
    assert.equal(rows.length, 3);
  });

  it('inserts blocks into columns and moves blocks across rows and columns', () => {
    const rowA = createLayoutRow('2-col-50-50');
    const rowB = createLayoutRow('2-col-30-70');
    const textBlk = createDefaultBlock('rich-text');
    const imgBlk = createDefaultBlock('image');

    let rows = insertBlockInColumn([rowA, rowB], rowA.id, 0, textBlk);
    rows = insertBlockInColumn(rows, rowA.id, 0, imgBlk);
    assert.equal(rows[0].columns[0].blocks.length, 2);

    // Move imgBlk from rowA col 0 -> rowB col 1
    rows = moveBlock(rows, rowA.id, 0, imgBlk.id, rowB.id, 1, 0);
    assert.equal(rows[0].columns[0].blocks.length, 1);
    assert.equal(rows[1].columns[1].blocks.length, 1);
    assert.equal(rows[1].columns[1].blocks[0].id, imgBlk.id);

    // Duplicate & step move in same column
    rows = duplicateBlock(rows, rowB.id, 1, imgBlk.id);
    assert.equal(rows[1].columns[1].blocks.length, 2);
    const dupId = rows[1].columns[1].blocks[1].id;
    rows = stepMoveBlock(rows, rowB.id, 1, dupId, 'up');
    assert.equal(rows[1].columns[1].blocks[0].id, dupId);

    rows = deleteBlock(rows, rowB.id, 1, dupId);
    assert.equal(rows[1].columns[1].blocks.length, 1);
  });

  it('sanitizes HTML safely while preserving formatting tags', () => {
    const dirty = '<h2>Title</h2><p>Safe <strong>text</strong></p><script>alert(1)</script><img src=x onerror=alert(2)>';
    const clean = sanitizeRichHtml(dirty);
    assert.ok(clean.includes('<h2>Title</h2>'));
    assert.ok(clean.includes('<strong>text</strong>'));
    assert.ok(!clean.includes('<script'));
    assert.ok(!clean.includes('onerror'));
    assert.equal(stripHtmlToPlainText('<h2>Title</h2><p>Line 1</p>'), 'Title\nLine 1');
  });

  it('syncs cover hero banner when RFP Context changes', () => {
    const prevCtx: RfpContext = {
      projectTitle: 'Old Title',
      clientAgency: 'Old Client',
      rfpNumber: 'RFP-1',
      dueDate: '2026-01-01',
      scopeSummary: '',
      keyRequirements: '',
      firmName: 'Firm A',
      localOffice: '',
      firmStrengths: '',
    };
    const nextCtx: RfpContext = {
      ...prevCtx,
      projectTitle: 'Stormwater Rehab Phase II',
      clientAgency: 'City of Portland',
    };
    const row = createLayoutRow('1-col');
    const coverBlk = createDefaultBlock('section-header');
    if (coverBlk.type === 'section-header') {
      coverBlk.data.variant = 'cover-hero';
      coverBlk.data.title = 'Old Title';
      coverBlk.data.subtitle = 'Prepared for Old Client · RFP-1';
    }
    const rows = insertBlockInColumn([row], row.id, 0, coverBlk);
    const synced = syncCoverWithContext(rows, prevCtx, nextCtx);
    const updatedBlk = synced[0].columns[0].blocks[0];
    assert.equal(updatedBlk.type, 'section-header');
    if (updatedBlk.type === 'section-header') {
      assert.equal(updatedBlk.data.title, 'Stormwater Rehab Phase II');
      assert.equal(updatedBlk.data.subtitle, 'Prepared for City of Portland · RFP-1');
    }
  });

  it('rejects invalid imported JSON documents and accepts valid v2 documents', () => {
    const row = createLayoutRow('1-col');
    const fallback: RfpDocument = {
      version: 2,
      rfpContext: {
        projectTitle: 'Test',
        clientAgency: 'Client',
        rfpNumber: '123',
        dueDate: '2026-05-01',
        scopeSummary: '',
        keyRequirements: '',
        firmName: 'Firm',
        localOffice: '',
        firmStrengths: '',
      },
      theme: {
        primaryColor: '#0F2744',
        accentColor: '#1D6FA5',
        fontPairing: 'editorial-sans',
        showRunningHeader: true,
        showRunningFooter: true,
        headerText: '',
        footerText: '',
      },
      rows: [row],
      updatedAt: '2026-05-01T00:00:00Z',
    };

    assert.equal(validateAndNormalizeDocument({ version: 1 }, fallback), null);
    assert.equal(validateAndNormalizeDocument({ version: 2, rows: [] }, fallback), null);
    const ok = validateAndNormalizeDocument(fallback, fallback);
    assert.ok(ok !== null);
    assert.equal(ok?.rows.length, 1);
  });
});
