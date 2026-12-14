import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PACK_APP_ID,
  extractScoutWebhookPayload,
  formatEstimatedMillionsToFee,
  mapScoutPackPursuitToOpportunity,
  parseTargetBidQuarterToIsoDate,
} from './scoutSync';

test('scoutSync mapping and webhook validation', async (t) => {
  await t.test('parses targetBidQuarter strings and ISO dates cleanly', () => {
    assert.equal(parseTargetBidQuarterToIsoDate('Q1 2027'), '2027-03-15');
    assert.equal(parseTargetBidQuarterToIsoDate('2027-Q3'), '2027-09-15');
    assert.equal(parseTargetBidQuarterToIsoDate('2026-12-28'), '2026-12-28');
    assert.equal(parseTargetBidQuarterToIsoDate(undefined), '2027-01-30');
  });

  await t.test('formats estimatedValueMillions cleanly', () => {
    assert.equal(formatEstimatedMillionsToFee(2.5), '$2.5M');
    assert.equal(formatEstimatedMillionsToFee(12), '$12M');
    assert.equal(formatEstimatedMillionsToFee(0.45), '$450K');
    assert.equal(formatEstimatedMillionsToFee(undefined), 'TBD');
  });

  await t.test('maps full Scout packPursuits document schema to ScoutOpportunity', () => {
    const opp = mapScoutPackPursuitToOpportunity('doc-99', {
      projectId: 'PROJ-WA-2027-08',
      title: 'Duwamish Basin Flood Pump Station Replacement',
      agencyOwner: 'King County Flood Control District',
      stateCode: 'WA',
      stateName: 'Washington',
      market: 'Stormwater & Flood Control',
      stage: 'RFP Imminent',
      pursuitStage: 'Qualified',
      estimatedValueMillions: 4.25,
      targetBidQuarter: 'Q2 2027',
      fundingSource: 'FEMA BRIC Grant',
      fundingStatus: 'Approved',
      incumbentEngineer: 'None (New Capital Program)',
      summary: 'Replace 1970s pump station with 180 cfs variable-frequency vertical turbines.',
      scoutBrief: 'Pre-RFP engineering brief expected in February; strong hydraulic alignment.',
      sourceOrigin: 'Capital Improvement Plan',
      sourceUrl: 'https://example.gov/cip/pump-station',
      playbookAgencyId: 'king-county-fcd',
      notes: 'Schedule briefing with Flood Control District chief engineer.',
      packStatus: 'queued',
      targetAppId: PACK_APP_ID,
    });

    assert.ok(opp);
    assert.equal(opp.rfpNumber, 'PROJ-WA-2027-08');
    assert.equal(opp.projectTitle, 'Duwamish Basin Flood Pump Station Replacement');
    assert.equal(opp.clientAgency, 'King County Flood Control District');
    assert.equal(opp.location, 'Washington (WA)');
    assert.equal(opp.estimatedFee, '$4.25M');
    assert.equal(opp.dueDate, '2027-06-15');
    assert.match(opp.scopeSummary, /variable-frequency vertical turbines/);
    assert.match(opp.scopeSummary, /strong hydraulic alignment/);
    assert.match(opp.keyRequirements, /FEMA BRIC Grant/);
    assert.equal(opp.sourceUrl, 'https://example.gov/cip/pump-station');
    assert.equal(opp.origin, 'firestore');
  });

  await t.test('validates Scout webhook POST /api/pursuits envelope and rejects wrong targetAppId', () => {
    const valid = extractScoutWebhookPayload({
      sourceApp: 'CIVILMULE_SCOUT',
      targetAppId: PACK_APP_ID,
      pursuit: {
        projectId: 'ODOT-2027-11',
        title: 'Columbia Blvd Stormwater Outfall Upgrade',
        agencyOwner: 'City of Portland',
        estimatedValueMillions: 1.8,
        targetBidQuarter: 'Q1 2027',
      },
    });
    assert.equal(valid.ok, true);
    if (valid.ok) {
      assert.equal(valid.opp.origin, 'webhook');
      assert.equal(valid.opp.rfpNumber, 'ODOT-2027-11');
      assert.equal(valid.opp.estimatedFee, '$1.8M');
    }

    const wrongTarget = extractScoutWebhookPayload({
      sourceApp: 'CIVILMULE_SCOUT',
      targetAppId: 'different-app-id',
      pursuit: { title: 'Test' },
    });
    assert.equal(wrongTarget.ok, false);
  });
});
