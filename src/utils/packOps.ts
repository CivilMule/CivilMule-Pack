import type {
  CalendarEventItem,
  ClientInteraction,
  PursuitRecord,
  RfpStage,
  ScoutOpportunity,
} from '../types/pack';
import type { RfpDocument } from '../types/rfp';
import { syncCoverWithContext } from './documentOps';

export const RFP_STAGES: Array<{ id: RfpStage; label: string; shortLabel: string }> = [
  { id: 'intake', label: 'SCOUT Intake & Go/No-Go', shortLabel: 'Intake' },
  { id: 'strategy', label: 'Strategy & Outline', shortLabel: 'Strategy' },
  { id: 'drafting', label: 'Drafting & Layout', shortLabel: 'Drafting' },
  { id: 'qa-review', label: 'Technical QA/QC', shortLabel: 'QA/QC' },
  { id: 'submitted', label: 'Final Pack & Submit', shortLabel: 'Submitted' },
];

export function daysUntilDate(isoDate: string, referenceIso?: string): number | null {
  if (!isoDate) return null;
  const target = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const ref = referenceIso
    ? new Date(`${referenceIso}T00:00:00`)
    : new Date();
  const refMidnight = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const diffMs = target.getTime() - refMidnight.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function createPursuitFromScout(
  opp: ScoutOpportunity,
  defaultFirm?: { firmName: string; localOffice: string; firmStrengths: string }
): PursuitRecord {
  const now = new Date().toISOString();
  return {
    id: `pursuit-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    rfpNumber: opp.rfpNumber,
    projectTitle: opp.projectTitle,
    clientAgency: opp.clientAgency,
    dueDate: opp.dueDate,
    estimatedFee: opp.estimatedFee,
    scoutFitScore: opp.scoutFitScore,
    source: 'SCOUT',
    stage: 'intake',
    leadName: 'Marcus Sterling, P.E., CFM',
    scopeSummary: opp.scopeSummary,
    keyRequirements: opp.keyRequirements,
    firmName: defaultFirm?.firmName || 'Cascade Civil & Hydraulic Partners, LLP',
    localOffice:
      defaultFirm?.localOffice || 'Portland, OR · 1240 NW Hoyt Street, Suite 400',
    firmStrengths:
      defaultFirm?.firmStrengths ||
      '28+ years of municipal civil and hydraulic infrastructure delivery with zero design-initiated change orders.',
    checklist: [
      { id: `chk-${Date.now()}-1`, label: 'Complete Go/No-Go & SCOUT review', done: false },
      { id: `chk-${Date.now()}-2`, label: 'Confirm teaming & DBE goals', done: false },
      { id: `chk-${Date.now()}-3`, label: 'Draft technical package in PACK Builder', done: false },
      { id: `chk-${Date.now()}-4`, label: 'Principal P.E. QA/QC sign-off', done: false },
    ],
    notes: opp.scoutNotes
      ? `${opp.scoutNotes}\n${opp.scoutSignals.join(' · ')}`
      : opp.scoutSignals.join(' · '),
    updatedAt: now,
  };
}

export function applyPursuitContextToDocument(
  base: RfpDocument,
  pursuit: PursuitRecord
): RfpDocument {
  const nextContext = {
    projectTitle: pursuit.projectTitle,
    clientAgency: pursuit.clientAgency,
    rfpNumber: pursuit.rfpNumber,
    dueDate: pursuit.dueDate,
    scopeSummary: pursuit.scopeSummary,
    keyRequirements: pursuit.keyRequirements,
    firmName: pursuit.firmName,
    localOffice: pursuit.localOffice,
    firmStrengths: pursuit.firmStrengths,
  };

  const syncedRows = syncCoverWithContext(base.rows, base.rfpContext, nextContext).map(
    (row) => ({
      ...row,
      columns: row.columns.map((col) => ({
        ...col,
        blocks: col.blocks.map((block) => {
          if (block.id === 'blk-cover-intro' && block.type === 'rich-text') {
            return {
              ...block,
              data: {
                ...block.data,
                html: `<h2>Letter of Transmittal</h2><p>${pursuit.firmName} is pleased to submit our qualifications and technical approach for the <strong>${pursuit.projectTitle}</strong> solicitation for <strong>${pursuit.clientAgency}</strong> (${pursuit.rfpNumber}).</p><p>${pursuit.scopeSummary}</p>`,
              },
            };
          }
          if (block.id === 'blk-cover-stats' && block.type === 'key-metrics') {
            return {
              ...block,
              data: {
                ...block.data,
                items: block.data.items.map((item, idx) =>
                  idx === 0 ? { ...item, value: pursuit.dueDate } : item
                ),
              },
            };
          }
          return block;
        }),
      })),
    })
  );

  return {
    ...base,
    rfpContext: nextContext,
    rows: syncedRows,
    updatedAt: new Date().toISOString(),
  };
}

export function mergePursuitDeadlinesIntoEvents(
  pursuits: PursuitRecord[],
  customEvents: CalendarEventItem[]
): CalendarEventItem[] {
  const pursuitEvents: CalendarEventItem[] = pursuits
    .filter((p) => Boolean(p.dueDate))
    .map((p) => ({
      id: `due-${p.id}`,
      title: `RFP Due: ${p.projectTitle}`,
      date: p.dueDate,
      category: 'rfp-due',
      location: p.clientAgency,
      organization: p.rfpNumber,
      notes: `Stage: ${RFP_STAGES.find((s) => s.id === p.stage)?.label || p.stage} · Lead: ${p.leadName} · Est. Fee: ${p.estimatedFee}`,
      linkedPursuitId: p.id,
      derivedFromPursuit: true,
    }));

  return [...pursuitEvents, ...customEvents].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
}

export function getMonthGridDays(year: number, monthIndex: number): Array<{
  dateIso: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}> {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun..6=Sat
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();

  const cells: Array<{
    dateIso: string;
    dayNumber: number;
    inCurrentMonth: boolean;
  }> = [];

  const pad = (n: number) => String(n).padStart(2, '0');

  // Previous month leading cells
  for (let i = startWeekday - 1; i >= 0; i -= 1) {
    const d = prevMonthDays - i;
    const prevMonth = monthIndex === 0 ? 11 : monthIndex - 1;
    const prevYear = monthIndex === 0 ? year - 1 : year;
    cells.push({
      dateIso: `${prevYear}-${pad(prevMonth + 1)}-${pad(d)}`,
      dayNumber: d,
      inCurrentMonth: false,
    });
  }

  // Current month cells
  for (let d = 1; d <= daysInMonth; d += 1) {
    cells.push({
      dateIso: `${year}-${pad(monthIndex + 1)}-${pad(d)}`,
      dayNumber: d,
      inCurrentMonth: true,
    });
  }

  // Trailing next month cells to complete full 6x7 or 5x7 rows
  const totalNeeded = Math.ceil(cells.length / 7) * 7;
  let nextDay = 1;
  while (cells.length < totalNeeded) {
    const nextMonth = monthIndex === 11 ? 0 : monthIndex + 1;
    const nextYear = monthIndex === 11 ? year + 1 : year;
    cells.push({
      dateIso: `${nextYear}-${pad(nextMonth + 1)}-${pad(nextDay)}`,
      dayNumber: nextDay,
      inCurrentMonth: false,
    });
    nextDay += 1;
  }

  return cells;
}

export function parseEstimatedFeeDollars(feeStr: string): number {
  const numeric = Number(String(feeStr || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(numeric) ? numeric : 0;
}

export function groupInteractionsByAgency(
  interactions: ClientInteraction[]
): Map<string, ClientInteraction[]> {
  const map = new Map<string, ClientInteraction[]>();
  const sorted = [...interactions].sort((a, b) => b.date.localeCompare(a.date));
  for (const item of sorted) {
    const key = item.clientAgency.trim() || 'Unspecified Agency';
    const existing = map.get(key) || [];
    existing.push(item);
    map.set(key, existing);
  }
  return map;
}
