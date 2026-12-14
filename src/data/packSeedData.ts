import type {
  CalendarEventItem,
  ClientInteraction,
  PursuitRecord,
  ScoutOpportunity,
} from '../types/pack';

export const INITIAL_PURSUITS: PursuitRecord[] = [
  {
    id: 'pursuit-portland-culvert',
    rfpNumber: 'RFP-2026-PW-0418',
    projectTitle: 'Municipal Stormwater Drainage & Culvert Rehabilitation',
    clientAgency: 'City of Portland Public Works',
    dueDate: '2026-12-18',
    estimatedFee: '$485,000',
    scoutFitScore: 94,
    source: 'SCOUT',
    stage: 'drafting',
    leadName: 'Marcus Sterling, P.E., CFM',
    scopeSummary:
      'Comprehensive hydrologic & hydraulic (H&H) modeling, 30/60/90% PS&E design, TxDOT/ODOT hydraulic standards compliance, environmental permitting, and construction-phase support for three failing corrugated metal culvert crossings.',
    keyRequirements:
      'HEC-RAS 2D unsteady flow modeling; 30/60/90% and Final PS&E submittals; Municipal Drainage Criteria Manual compliance; 15% certified DBE participation goal; Licensed P.E. stamping.',
    firmName: 'Cascade Civil & Hydraulic Partners, LLP',
    localOffice: 'Portland, OR · 1240 NW Hoyt Street, Suite 400',
    firmStrengths:
      '28+ years of municipal drainage and box culvert rehabilitation experience, zero design-initiated change orders across 42 public works contracts, and an in-house topographic & SUE utility survey team.',
    checklist: [
      { id: 'chk-1', label: 'Go/No-Go sign-off & SCOUT context verified', done: true },
      { id: 'chk-2', label: 'Confirm 15% DBE subconsultant Letters of Intent', done: true },
      { id: 'chk-3', label: 'Complete Executive Summary & H&H Approach pages', done: true },
      { id: 'chk-4', label: 'Principal P.E. Red-Team QA/QC review', done: false },
      { id: 'chk-5', label: 'Export final print-ready PDF package', done: false },
    ],
    notes:
      'SCOUT flagged City CIP budget approval in November. Emphasize in-house SUE utility locating and zero-rise HEC-RAS 2D validation.',
    updatedAt: '2026-12-08T16:40:00Z',
  },
  {
    id: 'pursuit-cws-trunk',
    rfpNumber: 'RFP-2026-CWS-112',
    projectTitle: 'Tualatin Basin Sanitary Sewer Trunk Expansion',
    clientAgency: 'Clean Water Services',
    dueDate: '2026-12-29',
    estimatedFee: '$720,000',
    scoutFitScore: 89,
    source: 'SCOUT',
    stage: 'strategy',
    leadName: 'Elena Vance, P.E., CFM',
    scopeSummary:
      'Preliminary engineering report, trenchless microtunneling alignment alternatives, geotechnical investigation, and 60% PS&E for 4,200 LF of 36-inch sanitary trunk relief.',
    keyRequirements:
      'Trenchless crossing experience under wetland buffers; odor control modeling; 12% COBID/DBE goal; bi-weekly agency workshop facilitation.',
    firmName: 'Cascade Civil & Hydraulic Partners, LLP',
    localOffice: 'Portland, OR · 1240 NW Hoyt Street, Suite 400',
    firmStrengths:
      'Proven microtunneling corridor design in soft alluvial soils and long-standing CWS design standards familiarity.',
    checklist: [
      { id: 'chk-21', label: 'Go/No-Go sign-off & SCOUT context verified', done: true },
      { id: 'chk-22', label: 'Confirm geotechnical subconsultant teaming', done: true },
      { id: 'chk-23', label: 'Draft trenchless alignment matrix in PACK', done: false },
      { id: 'chk-24', label: 'Principal P.E. Red-Team QA/QC review', done: false },
    ],
    notes:
      'Pre-proposal site walk scheduled Dec 14. Need updated wetland permitting resume.',
    updatedAt: '2026-12-07T11:15:00Z',
  },
  {
    id: 'pursuit-pbot-bridge',
    rfpNumber: 'RFP-2027-PBOT-004',
    projectTitle: 'Willamette Arterial Bridge Seismic & Drainage Retrofit',
    clientAgency: 'Portland Bureau of Transportation',
    dueDate: '2027-01-14',
    estimatedFee: '$1,150,000',
    scoutFitScore: 86,
    source: 'SCOUT',
    stage: 'intake',
    leadName: 'Marcus Sterling, P.E., CFM',
    scopeSummary:
      'Bridge deck scupper rehabilitation, stormwater treatment vaults, seismic shear key retrofit, and staged arterial traffic control PS&E.',
    keyRequirements:
      'AASHTO LRFD seismic retrofit proficiency; zero full weekend closures; ODOT/PBOT standard specifications.',
    firmName: 'Cascade Civil & Hydraulic Partners, LLP',
    localOffice: 'Portland, OR · 1240 NW Hoyt Street, Suite 400',
    firmStrengths:
      'Integrated structural-hydraulic bridge retrofit team with local PBOT traffic staging approvals.',
    checklist: [
      { id: 'chk-31', label: 'Complete internal Go/No-Go review', done: false },
      { id: 'chk-32', label: 'Assign Structural Subconsultant lead', done: false },
    ],
    notes: 'Incoming from SCOUT procurement feed — high fee value pursuit.',
    updatedAt: '2026-12-09T08:00:00Z',
  },
];

export const SCOUT_QUEUE: ScoutOpportunity[] = [
  {
    id: 'scout-opp-1',
    rfpNumber: 'RFP-2027-ODOT-219',
    projectTitle: 'US-26 Stormwater Detention & Fish-Passage Culvert Package',
    clientAgency: 'ODOT Region 1 Hydraulic Division',
    dueDate: '2027-01-22',
    estimatedFee: '$640,000',
    scoutFitScore: 96,
    location: 'Washington County, OR',
    scopeSummary:
      'Design of two NOAA-compliant fish-passage concrete box culverts, bioswale water quality facilities, and temporary stream diversion plans along US-26.',
    keyRequirements:
      'ODOT Hydraulic Manual compliance; NOAA/ODFW fish passage criteria; HEC-RAS 2D sediment transport; 14% DBE goal.',
    scoutSignals: [
      '96% Fit Score: Matches 3 prior fish-passage culvert awards',
      'Incumbent consultant contract expiring Jan 2027',
      'Mandatory pre-proposal briefing on Dec 21, 2026',
    ],
  },
  {
    id: 'scout-opp-2',
    rfpNumber: 'RFP-2027-BEV-087',
    projectTitle: 'Cedar Creek Pump Station & Force Main Rehabilitation',
    clientAgency: 'City of Beaverton Public Works',
    dueDate: '2027-01-29',
    estimatedFee: '$530,000',
    scoutFitScore: 91,
    location: 'Beaverton, OR',
    scopeSummary:
      'Condition assessment, pump hydraulics upgrade, SCADA instrumentation integration, and 2,800 LF ductile iron force main replacement.',
    keyRequirements:
      'Active pump station bypass sequencing; surge transient modeling; 30/60/90/100% PS&E.',
    scoutSignals: [
      '91% Fit Score: Strong alignment with Cascade hydraulic staff',
      'City council approved $4.2M CIP construction budget',
    ],
  },
  {
    id: 'scout-opp-3',
    rfpNumber: 'RFP-2027-TAC-305',
    projectTitle: 'Eastside Complete Streets & Permeable Pavement Corridor',
    clientAgency: 'City of Tacoma Environmental Services',
    dueDate: '2027-02-05',
    estimatedFee: '$890,000',
    scoutFitScore: 84,
    location: 'Tacoma, WA',
    scopeSummary:
      'Green stormwater infrastructure, porous asphalt pavement design, ADA curb ramp reconstruction, and public outreach along a 1.8-mile arterial.',
    keyRequirements:
      'Ecology Western Washington Stormwater Manual compliance; WA PE licensure; multimodal safety audit.',
    scoutSignals: [
      '84% Fit Score: WA PE license verified on key staff',
      'Grant-funded schedule requires accelerated 60% submittal',
    ],
  },
];

export const INITIAL_INDUSTRY_EVENTS: CalendarEventItem[] = [
  {
    id: 'evt-apwa-symposium',
    title: 'APWA Oregon Chapter Public Works Winter Symposium',
    date: '2026-12-11',
    category: 'conference',
    location: 'Oregon Convention Center, Portland, OR',
    organization: 'APWA Oregon Chapter',
    notes: 'Booth & stormwater panel featuring City of Portland Public Works Directors.',
  },
  {
    id: 'evt-cws-sitewalk',
    title: 'Pre-Proposal Site Walk — Tualatin Basin Trunk Expansion',
    date: '2026-12-14',
    category: 'pre-bid',
    location: 'Clean Water Services Field Annex, Hillsboro, OR',
    organization: 'Clean Water Services',
    notes: 'Mandatory field walk for prime engineering leads and trenchless subconsultants.',
    linkedPursuitId: 'pursuit-cws-trunk',
  },
  {
    id: 'evt-asce-webinar',
    title: 'ASCE Urban Stormwater & HEC-RAS 2D Modeling Workshop',
    date: '2026-12-16',
    category: 'conference',
    location: 'Virtual / Pacific NW Section',
    organization: 'ASCE EWRI',
    notes: 'Technical session on 2026 FHWA culvert scour updates.',
  },
  {
    id: 'evt-redteam-portland',
    title: 'Internal Red-Team QA/QC Review — Portland Culvert RFP',
    date: '2026-12-15',
    category: 'milestone',
    location: 'Cascade HQ Conference Room B',
    organization: 'Internal Proposal Team',
    notes: 'Final P.E. stamp verification and DBE form audit prior to Dec 18 submission.',
    linkedPursuitId: 'pursuit-portland-culvert',
  },
  {
    id: 'evt-acec-forum',
    title: 'ACEC Pacific NW Municipal Procurement Outlook Forum',
    date: '2027-01-08',
    category: 'networking',
    location: 'Bell Harbor International Conference Center, Seattle, WA',
    organization: 'ACEC Washington & Oregon',
    notes: '2027 CIP briefings from Portland, Seattle, Tacoma, and ODOT capital managers.',
  },
  {
    id: 'evt-trb-annual',
    title: 'TRB 106th Annual Meeting — Hydraulics & Bridge Resilience',
    date: '2027-01-12',
    category: 'conference',
    location: 'Walter E. Washington Convention Center, Washington, D.C.',
    organization: 'Transportation Research Board',
    notes: 'National transportation & stormwater resilience conference.',
  },
];

export const INITIAL_CLIENT_INTERACTIONS: ClientInteraction[] = [
  {
    id: 'int-1',
    clientAgency: 'City of Portland Public Works',
    linkedPursuitId: 'pursuit-portland-culvert',
    date: '2026-12-03',
    format: 'In-Person Briefing',
    attendees: 'Sarah Jenkins, P.E. (Stormwater Capital Manager); Devon Cho (Senior Project Coordinator)',
    summary:
      'Reviewed upcoming winter culvert rehabilitation priorities along Johnson Creek and Tryon Creek crossings. City staff stressed frustration with past consultants underestimating private utility conflicts during 30% design.',
    painPoints:
      'Late utility relocation discoveries causing construction change orders; arterial lane closure complaints from transit riders; need clear HEC-RAS 2D zero-rise documentation for FEMA/city permitting.',
    actionItems:
      'Highlight our in-house SUE Level B/A utility team in the Executive Summary; include phased bypass pumping schedule in Project Approach.',
    nextTouchpointDate: '2026-12-11',
  },
  {
    id: 'int-2',
    clientAgency: 'City of Portland Public Works',
    linkedPursuitId: 'pursuit-portland-culvert',
    date: '2026-11-18',
    format: 'RFP Debrief',
    attendees: 'Sarah Jenkins, P.E.; Marcus Sterling, P.E. (Cascade)',
    summary:
      'Post-award debrief from Eastside Green Street Phase II pursuit. Our technical score ranked #1, but selection panel requested crisper DBE subcontractor integration tables showing exact task percentages.',
    painPoints:
      'Vague DBE commitment language; reviewers prefer concise compliance tables over dense narrative paragraphs.',
    actionItems:
      'Include a 3-column Compliance & DBE Alignment Matrix on Page 2 of all Portland proposals.',
    nextTouchpointDate: '2026-12-18',
  },
  {
    id: 'int-3',
    clientAgency: 'Clean Water Services',
    linkedPursuitId: 'pursuit-cws-trunk',
    date: '2026-12-05',
    format: 'Virtual Call',
    attendees: 'Ray Montoya, P.E. (Conveyance Program Lead); Elena Vance, P.E. (Cascade)',
    summary:
      'Discussed trenchless crossing constraints beneath Tualatin River wetland buffer zones. Ray emphasized strict noise limits and zero-settlement monitoring near existing 24-inch water mains.',
    painPoints:
      'Open-cut trenching unacceptable near riparian buffer; strict contractor instrumentation & settlement monitoring specs needed at 60% PS&E.',
    actionItems:
      'Prepare microtunneling jacking/receiving shaft footprint graphics before Dec 14 site walk.',
    nextTouchpointDate: '2026-12-14',
  },
];
