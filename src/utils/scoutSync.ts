import type { ScoutOpportunity } from '../types/pack';

export const PACK_APP_ID = '4f1bdc3e-4d09-4c8c-b120-cfcc221e50ce';

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

export function parseTargetBidQuarterToIsoDate(
  targetBidQuarter: unknown,
  fallback = '2027-01-30'
): string {
  const raw = clampString(targetBidQuarter, 40);
  if (!raw) return fallback;

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }

  // Matches "Q1 2027", "Q4-2026", "2027 Q1", "2027-Q2"
  const qFirst = raw.match(/Q([1-4])\s*[-/]?\s*(20\d{2})/i);
  const yFirst = raw.match(/(20\d{2})\s*[-/]?\s*Q([1-4])/i);

  const quarter = qFirst
    ? Number(qFirst[1])
    : yFirst
      ? Number(yFirst[2])
      : null;
  const year = qFirst
    ? Number(qFirst[2])
    : yFirst
      ? Number(yFirst[1])
      : null;

  if (quarter && year) {
    const monthEndDay: Record<number, string> = {
      1: '03-15',
      2: '06-15',
      3: '09-15',
      4: '12-15',
    };
    return `${year}-${monthEndDay[quarter] || '01-30'}`;
  }

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return fallback;
}

export function formatEstimatedMillionsToFee(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    if (value >= 1) {
      const formatted = Number.isInteger(value) ? value.toFixed(0) : value.toFixed(2).replace(/\.?0+$/, '');
      return `$${formatted}M`;
    }
    return `$${Math.round(value * 1000).toLocaleString('en-US')}K`;
  }
  const str = clampString(value, 40);
  if (!str) return 'TBD';
  const asNum = Number(str);
  if (Number.isFinite(asNum) && asNum > 0) {
    return formatEstimatedMillionsToFee(asNum);
  }
  return str;
}

export function mapScoutPackPursuitToOpportunity(
  docId: string,
  raw: Record<string, unknown>,
  origin: 'firestore' | 'webhook' = 'firestore'
): ScoutOpportunity | null {
  if (!raw || typeof raw !== 'object') return null;

  const title = clampString(raw.title ?? raw.projectTitle, 240);
  if (!title) return null;

  const projectId = clampString(raw.projectId ?? raw.rfpNumber, 80) || docId;
  const agencyOwner =
    clampString(raw.agencyOwner ?? raw.clientAgency, 180) || 'Public Agency';
  const stateCode = clampString(raw.stateCode, 10);
  const stateName = clampString(raw.stateName, 80);
  const market = clampString(raw.market, 100);
  const stage = clampString(raw.stage, 80);
  const pursuitStage = clampString(raw.pursuitStage, 80);
  const targetBidQuarter = clampString(raw.targetBidQuarter, 40);
  const fundingSource = clampString(raw.fundingSource, 120);
  const fundingStatus = clampString(raw.fundingStatus, 80);
  const incumbentEngineer = clampString(raw.incumbentEngineer, 120);
  const summary = clampString(raw.summary ?? raw.scopeSummary, 1600);
  const scoutBrief = clampString(raw.scoutBrief, 2400);
  const sourceOrigin = clampString(raw.sourceOrigin, 120);
  const sourceUrl = clampString(raw.sourceUrl, 500);
  const playbookAgencyId = clampString(raw.playbookAgencyId, 120);
  const notes = clampString(raw.notes, 1600);
  const explicitDueDate = clampString(raw.dueDate, 40);

  const locationParts = [stateName, stateCode ? `(${stateCode})` : ''].filter(Boolean);
  const location =
    locationParts.join(' ') ||
    clampString(raw.location, 100) ||
    'Regional';

  const combinedScope = [summary, scoutBrief]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 3200) || 'Imported from CivilMule SCOUT.';

  const reqParts: string[] = [];
  if (market) reqParts.push(`Market: ${market}`);
  if (fundingSource) {
    reqParts.push(
      `Funding: ${fundingSource}${fundingStatus ? ` (${fundingStatus})` : ''}`
    );
  }
  if (incumbentEngineer) reqParts.push(`Incumbent: ${incumbentEngineer}`);
  if (targetBidQuarter) reqParts.push(`Target Bid: ${targetBidQuarter}`);
  if (playbookAgencyId) reqParts.push(`Playbook ID: ${playbookAgencyId}`);

  const signals: string[] = [];
  if (market) signals.push(`Market: ${market}`);
  if (stage || pursuitStage) {
    signals.push(`SCOUT Stage: ${pursuitStage || stage}`);
  }
  if (fundingSource) {
    signals.push(
      `Funding: ${fundingSource}${fundingStatus ? ` — ${fundingStatus}` : ''}`
    );
  }
  if (incumbentEngineer) signals.push(`Incumbent: ${incumbentEngineer}`);
  if (targetBidQuarter) signals.push(`Target Quarter: ${targetBidQuarter}`);
  if (sourceOrigin) signals.push(`Source: ${sourceOrigin}`);
  if (signals.length === 0) {
    signals.push(
      origin === 'webhook' ? 'Received via Scout Webhook' : 'Synced from Scout packPursuits'
    );
  }

  const rawScore = Number(raw.scoutFitScore);
  const scoutFitScore =
    Number.isFinite(rawScore) && rawScore > 0
      ? Math.min(100, Math.max(1, Math.round(rawScore)))
      : 90;

  return {
    id: `${origin}-${docId}`,
    rfpNumber: projectId,
    projectTitle: title,
    clientAgency: agencyOwner,
    dueDate: explicitDueDate
      ? parseTargetBidQuarterToIsoDate(explicitDueDate)
      : parseTargetBidQuarterToIsoDate(targetBidQuarter),
    estimatedFee:
      raw.estimatedValueMillions !== undefined && raw.estimatedValueMillions !== null
        ? formatEstimatedMillionsToFee(raw.estimatedValueMillions)
        : clampString(raw.estimatedFee, 40) || 'TBD',
    scoutFitScore,
    location,
    scopeSummary: combinedScope,
    keyRequirements:
      clampString(raw.keyRequirements, 800) ||
      reqParts.join(' · ') ||
      'Standard public agency engineering RFP requirements.',
    scoutSignals: signals,
    origin,
    sourceUrl: sourceUrl || undefined,
    scoutNotes: notes || undefined,
  };
}

export function extractScoutWebhookPayload(
  body: unknown
): { ok: true; opp: ScoutOpportunity; raw: Record<string, unknown> } | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const envelope = body as Record<string, unknown>;
  const targetAppId = clampString(envelope.targetAppId, 80);
  if (targetAppId && targetAppId !== PACK_APP_ID) {
    return {
      ok: false,
      error: `targetAppId "${targetAppId}" does not match CivilMule PACK (${PACK_APP_ID}).`,
    };
  }

  const pursuitCandidate =
    envelope.pursuit && typeof envelope.pursuit === 'object'
      ? (envelope.pursuit as Record<string, unknown>)
      : envelope;

  const docId =
    clampString(pursuitCandidate.projectId ?? pursuitCandidate.id, 80) ||
    `wh-${Date.now().toString(36)}`;

  const opp = mapScoutPackPursuitToOpportunity(docId, pursuitCandidate, 'webhook');
  if (!opp) {
    return {
      ok: false,
      error: 'Pursuit payload must include a non-empty "title" (or "projectTitle").',
    };
  }

  return { ok: true, opp, raw: pursuitCandidate };
}
