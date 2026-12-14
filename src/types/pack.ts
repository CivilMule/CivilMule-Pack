export type PackWorkspaceTab = 'pipeline' | 'calendar' | 'interactions' | 'builder';

export type RfpStage =
  | 'intake'
  | 'strategy'
  | 'drafting'
  | 'qa-review'
  | 'submitted';

export interface PursuitChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface PursuitRecord {
  id: string;
  rfpNumber: string;
  projectTitle: string;
  clientAgency: string;
  dueDate: string; // YYYY-MM-DD
  estimatedFee: string;
  scoutFitScore: number; // 0-100 from SCOUT
  source: 'SCOUT' | 'Manual';
  stage: RfpStage;
  leadName: string;
  scopeSummary: string;
  keyRequirements: string;
  firmName: string;
  localOffice: string;
  firmStrengths: string;
  checklist: PursuitChecklistItem[];
  notes: string;
  updatedAt: string;
}

export interface ScoutOpportunity {
  id: string;
  rfpNumber: string;
  projectTitle: string;
  clientAgency: string;
  dueDate: string;
  estimatedFee: string;
  scoutFitScore: number;
  location: string;
  scopeSummary: string;
  keyRequirements: string;
  scoutSignals: string[];
  origin?: 'sample' | 'firestore' | 'webhook';
  sourceUrl?: string;
  scoutNotes?: string;
}

export type CalendarEventCategory =
  | 'rfp-due'
  | 'conference'
  | 'pre-bid'
  | 'networking'
  | 'milestone';

export interface CalendarEventItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  endDate?: string;
  category: CalendarEventCategory;
  location: string;
  organization: string;
  notes: string;
  linkedPursuitId?: string;
  derivedFromPursuit?: boolean;
}

export type MeetingFormat =
  | 'In-Person Briefing'
  | 'Site Walk'
  | 'Virtual Call'
  | 'Conference Catch-up'
  | 'RFP Debrief';

export interface ClientInteraction {
  id: string;
  clientAgency: string;
  linkedPursuitId?: string;
  date: string; // YYYY-MM-DD
  format: MeetingFormat;
  attendees: string;
  summary: string;
  painPoints: string;
  actionItems: string;
  nextTouchpointDate?: string;
}

export interface ClientInsightReport {
  clientAgency: string;
  generatedAt: string;
  decisionDrivers: string[];
  risksToAddress: string[];
  nextMeetingTalkingPoints: string[];
  winThemes: string[];
}
