import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPursuitContextToDocument,
  createPursuitFromScout,
  daysUntilDate,
  getMonthGridDays,
  groupInteractionsByAgency,
  mergePursuitDeadlinesIntoEvents,
  parseEstimatedFeeDollars,
} from './packOps.ts';
import {
  createDefaultBlock,
  createLayoutRow,
  insertBlockInColumn,
} from './documentOps.ts';
import type {
  CalendarEventItem,
  ClientInteraction,
  ScoutOpportunity,
} from '../types/pack.ts';
import type { RfpDocument } from '../types/rfp.ts';

describe('packOps pure pursuit, calendar, and interaction utilities', () => {
  it('converts a SCOUT opportunity into an initialized PACK Pursuit and RfpDocument', () => {
    const opp: ScoutOpportunity = {
      id: 'scout-1',
      rfpNumber: 'RFP-2027-TEST-99',
      projectTitle: 'Columbia Basin Stormwater Culvert',
      clientAgency: 'Multnomah County Drainage',
      dueDate: '2027-01-20',
      estimatedFee: '$450,000',
      scoutFitScore: 93,
      location: 'Portland, OR',
      scopeSummary: 'Culvert replacement and HEC-RAS 2D.',
      keyRequirements: '15% DBE goal',
      scoutSignals: ['High fit'],
    };

    const pursuit = createPursuitFromScout(opp);
    assert.equal(pursuit.source, 'SCOUT');
    assert.equal(pursuit.stage, 'intake');
    assert.equal(pursuit.rfpNumber, 'RFP-2027-TEST-99');
    assert.ok(pursuit.checklist.length >= 3);

    const coverRow = createLayoutRow('1-col');
    const coverBlk = createDefaultBlock('section-header');
    if (coverBlk.type === 'section-header') {
      coverBlk.data.variant = 'cover-hero';
      coverBlk.data.title = 'Placeholder Title';
      coverBlk.data.subtitle = 'Prepared for Placeholder Client · RFP-000';
    }
    const coverIntro = createDefaultBlock('rich-text');
    coverIntro.id = 'blk-cover-intro';
    const coverStats = createDefaultBlock('key-metrics');
    coverStats.id = 'blk-cover-stats';
    let rows = insertBlockInColumn([coverRow], coverRow.id, 0, coverBlk);
    rows = insertBlockInColumn(rows, coverRow.id, 0, coverIntro);
    rows = insertBlockInColumn(rows, coverRow.id, 0, coverStats);

    const baseDoc: RfpDocument = {
      version: 2,
      rfpContext: {
        projectTitle: 'Placeholder Title',
        clientAgency: 'Placeholder Client',
        rfpNumber: 'RFP-000',
        dueDate: '2026-12-01',
        scopeSummary: '',
        keyRequirements: '',
        firmName: 'Firm',
        localOffice: '',
        firmStrengths: '',
      },
      theme: {
        primaryColor: '#0F2137',
        accentColor: '#FF6200',
        fontPairing: 'editorial-sans',
        showRunningHeader: true,
        showRunningFooter: true,
        headerText: '',
        footerText: '',
      },
      rows,
      updatedAt: '2026-12-01T00:00:00Z',
    };

    const doc = applyPursuitContextToDocument(baseDoc, pursuit);
    assert.equal(doc.rfpContext.projectTitle, 'Columbia Basin Stormwater Culvert');
    assert.equal(doc.rfpContext.clientAgency, 'Multnomah County Drainage');
    const updatedCover = doc.rows[0].columns[0].blocks[0];
    assert.equal(updatedCover.type, 'section-header');
    if (updatedCover.type === 'section-header') {
      assert.equal(updatedCover.data.title, 'Columbia Basin Stormwater Culvert');
    }
    const updatedIntro = doc.rows[0].columns[0].blocks[1];
    if (updatedIntro.type === 'rich-text') {
      assert.ok(updatedIntro.data.html.includes('Columbia Basin Stormwater Culvert'));
      assert.ok(updatedIntro.data.html.includes('Multnomah County Drainage'));
    }
    const updatedStats = doc.rows[0].columns[0].blocks[2];
    if (updatedStats.type === 'key-metrics') {
      assert.equal(updatedStats.data.items[0].value, '2027-01-20');
    }
  });

  it('merges pursuit due dates with custom events in chronological order', () => {
    const pursuit = createPursuitFromScout({
      id: 's1',
      rfpNumber: 'RFP-101',
      projectTitle: 'Bridge Retrofit',
      clientAgency: 'City of Portland',
      dueDate: '2026-12-18',
      estimatedFee: '$300,000',
      scoutFitScore: 90,
      location: 'OR',
      scopeSummary: 'Scope',
      keyRequirements: 'Reqs',
      scoutSignals: [],
    });

    const custom: CalendarEventItem[] = [
      {
        id: 'ev1',
        title: 'APWA Conference',
        date: '2026-12-11',
        category: 'conference',
        location: 'Convention Center',
        organization: 'APWA',
        notes: '',
      },
    ];

    const merged = mergePursuitDeadlinesIntoEvents([pursuit], custom);
    assert.equal(merged.length, 2);
    assert.equal(merged[0].id, 'ev1');
    assert.equal(merged[1].category, 'rfp-due');
    assert.equal(merged[1].linkedPursuitId, pursuit.id);
  });

  it('computes month grid cells aligned to full 7-day weeks and accurate day deltas', () => {
    const decCells = getMonthGridDays(2026, 11); // December 2026
    assert.equal(decCells.length % 7, 0);
    const inMonth = decCells.filter((c) => c.inCurrentMonth);
    assert.equal(inMonth.length, 31);
    assert.equal(inMonth[0].dateIso, '2026-12-01');
    assert.equal(inMonth[30].dateIso, '2026-12-31');

    assert.equal(daysUntilDate('2026-12-18', '2026-12-09'), 9);
    assert.equal(parseEstimatedFeeDollars('$1,150,000'), 1150000);
  });

  it('groups client interactions by agency sorted newest first', () => {
    const items: ClientInteraction[] = [
      {
        id: 'i1',
        clientAgency: 'City of Portland',
        date: '2026-11-01',
        format: 'Virtual Call',
        attendees: 'A',
        summary: 'Older call',
        painPoints: 'P1',
        actionItems: 'A1',
      },
      {
        id: 'i2',
        clientAgency: 'City of Portland',
        date: '2026-12-05',
        format: 'In-Person Briefing',
        attendees: 'B',
        summary: 'Recent meeting',
        painPoints: 'P2',
        actionItems: 'A2',
      },
    ];

    const grouped = groupInteractionsByAgency(items);
    const portland = grouped.get('City of Portland') || [];
    assert.equal(portland.length, 2);
    assert.equal(portland[0].id, 'i2');
  });
});
