import heroCulvertImg from '../assets/images/stormwater_culvert_hero_1796822182827.jpg';
import principalEngineerImg from '../assets/images/principal_engineer_headshot_1796822182308.jpg';
import type { RfpContext, RfpDocument } from '../types/rfp';

export const DEFAULT_RFP_CONTEXT: RfpContext = {
  projectTitle: 'Municipal Stormwater Drainage & Culvert Rehabilitation',
  clientAgency: 'City of Portland Public Works',
  rfpNumber: 'RFP-2026-PW-0418',
  dueDate: '2026-05-14',
  scopeSummary:
    'Comprehensive hydrologic & hydraulic (H&H) modeling, 30/60/90% PS&E design, TxDOT/ODOT hydraulic standards compliance, environmental permitting, and construction-phase support for three failing corrugated metal culvert crossings.',
  keyRequirements:
    'HEC-RAS 2D unsteady flow modeling; 30/60/90% and Final PS&E submittals; TxDOT & Municipal Drainage Criteria Manual compliance; 15% certified DBE participation goal; Licensed P.E. stamping and utility conflict resolution.',
  firmName: 'Cascade Civil & Hydraulic Partners, LLP',
  localOffice: 'Portland, OR · 1240 NW Hoyt Street, Suite 400',
  firmStrengths:
    '28+ years of municipal drainage and box culvert rehabilitation experience, zero design-initiated change orders across 42 public works contracts, and an in-house topographic & SUE utility survey team.',
};

export function createStarterDocument(): RfpDocument {
  return {
    version: 2,
    rfpContext: { ...DEFAULT_RFP_CONTEXT },
    theme: {
      primaryColor: '#0F2744',
      accentColor: '#1D6FA5',
      fontPairing: 'editorial-sans',
      showRunningHeader: true,
      showRunningFooter: true,
      headerText: '',
      footerText: '',
    },
    updatedAt: new Date().toISOString(),
    rows: [
      // ==================== PAGE 1: COVER PAGE ====================
      {
        id: 'row-cover-hero',
        layoutType: '1-col',
        columnSpacing: 'normal',
        columns: [
          {
            id: 'col-cover-hero',
            blocks: [
              {
                id: 'blk-cover-banner',
                type: 'section-header',
                style: {
                  padding: 'none',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'left',
                },
                data: {
                  sectionNumber: 'TECHNICAL PROPOSAL · RFP RESPONSE PACKAGE',
                  title: DEFAULT_RFP_CONTEXT.projectTitle,
                  subtitle: `Prepared for ${DEFAULT_RFP_CONTEXT.clientAgency} · ${DEFAULT_RFP_CONTEXT.rfpNumber}`,
                  variant: 'cover-hero',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'row-cover-image',
        layoutType: '1-col',
        columnSpacing: 'normal',
        columns: [
          {
            id: 'col-cover-image',
            blocks: [
              {
                id: 'blk-cover-photo',
                type: 'image',
                style: {
                  padding: 'none',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'center',
                },
                data: {
                  src: heroCulvertImg,
                  caption:
                    'Representative precast concrete box culvert & vegetated stormwater outfall channel engineered by Cascade Civil & Hydraulic Partners.',
                  widthPct: 100,
                  alignment: 'center',
                  heightMode: 'medium',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'row-cover-meta',
        layoutType: '2-col-70-30',
        columnSpacing: 'normal',
        columns: [
          {
            id: 'col-cover-letter',
            blocks: [
              {
                id: 'blk-cover-intro',
                type: 'rich-text',
                style: {
                  padding: 'compact',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'left',
                },
                data: {
                  sectionRole: 'Transmittal Letter',
                  html: '<h2>Letter of Transmittal</h2><p>Cascade Civil &amp; Hydraulic Partners, LLP is pleased to submit our qualifications and technical approach for the <strong>Municipal Stormwater Drainage &amp; Culvert Rehabilitation</strong> program for the <strong>City of Portland Public Works</strong>.</p><p>Our local engineering and survey team brings proven HEC-RAS 2D floodplain modeling, accelerated 30/60/90% PS&amp;E delivery, and strict adherence to municipal hydraulic standards with full 15% DBE partner integration.</p>',
                },
              },
            ],
          },
          {
            id: 'col-cover-metrics',
            blocks: [
              {
                id: 'blk-cover-stats',
                type: 'key-metrics',
                style: {
                  padding: 'normal',
                  backgroundTint: 'slate',
                  border: 'accent-top',
                  textAlign: 'left',
                },
                data: {
                  heading: 'Submittal Profile',
                  items: [
                    { id: 'm-cov-1', value: 'May 14, 2026', label: 'RFP Submission Deadline' },
                    { id: 'm-cov-2', value: '15.0%', label: 'Committed DBE Participation' },
                    { id: 'm-cov-3', value: 'Portland, OR', label: 'Primary Delivery Office' },
                  ],
                },
              },
            ],
          },
        ],
      },

      // ==================== PAGE BREAK -> PAGE 2 ====================
      {
        id: 'row-break-1',
        layoutType: 'page-break',
        columnSpacing: 'normal',
        columns: [],
      },

      // ==================== PAGE 2: EXECUTIVE SUMMARY ====================
      {
        id: 'row-exec-header',
        layoutType: '1-col',
        columnSpacing: 'normal',
        columns: [
          {
            id: 'col-exec-header',
            blocks: [
              {
                id: 'blk-exec-banner',
                type: 'section-header',
                style: {
                  padding: 'none',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'left',
                },
                data: {
                  sectionNumber: 'SECTION 01',
                  title: 'Executive Summary',
                  subtitle: 'Understanding critical drainage risks, permitting constraints, and lifecycle cost certainty',
                  variant: 'banner',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'row-exec-body',
        layoutType: '2-col-70-30',
        columnSpacing: 'wide',
        columns: [
          {
            id: 'col-exec-narrative',
            blocks: [
              {
                id: 'blk-exec-text',
                type: 'rich-text',
                style: {
                  padding: 'compact',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'left',
                },
                data: {
                  sectionRole: 'Executive Summary',
                  html: '<h2>Protecting Municipal Infrastructure Under Peak Storm Events</h2><p>Aging corrugated metal culverts along high-traffic urban corridors create compounding hydraulic bottlenecks, roadway settlement risks, and downstream scour. Our team approaches this rehabilitation program with an integrated field-to-PS&amp;E workflow engineered to eliminate surprises during construction.</p><h3>Why Our Local Team Delivers Value</h3><ul><li><strong>Rapid Field Mobilization:</strong> In-house SUE Level B/A utility locating and LiDAR topographic survey within 10 business days of Notice to Proceed.</li><li><strong>Defensible H&amp;H Modeling:</strong> Coupled 1D/2D HEC-RAS simulations validating 100-year storm capacity and zero-rise floodplain compliance.</li><li><strong>Constructability-First PS&amp;E:</strong> Phased bypass pumping and trenchless/precast staging plans minimizing arterial lane closures.</li></ul>',
                },
              },
            ],
          },
          {
            id: 'col-exec-callout',
            blocks: [
              {
                id: 'blk-exec-metrics',
                type: 'key-metrics',
                style: {
                  padding: 'normal',
                  backgroundTint: 'navy-tint',
                  border: 'accent-top',
                  textAlign: 'left',
                },
                data: {
                  heading: 'Proven Track Record',
                  items: [
                    { id: 'm-ex-1', value: '42', label: 'Municipal Culvert Replacements' },
                    { id: 'm-ex-2', value: '$0', label: 'Design-Error Change Orders' },
                    { id: 'm-ex-3', value: '28+ Yrs', label: 'Public Works Drainage Focus' },
                  ],
                },
              },
            ],
          },
        ],
      },
      {
        id: 'row-exec-compliance',
        layoutType: '1-col',
        columnSpacing: 'normal',
        columns: [
          {
            id: 'col-exec-compliance',
            blocks: [
              {
                id: 'blk-exec-table',
                type: 'data-table',
                style: {
                  padding: 'compact',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'left',
                },
                data: {
                  title: 'Alignment with City of Portland Public Works Core Requirements',
                  headers: ['RFP Requirement', 'Our Technical Solution', 'Verification Standard'],
                  rows: [
                    [
                      'H&H Modeling & Scour Analysis',
                      'HEC-RAS 2D unsteady flow & FHWA HEC-18 scour checks',
                      'PE-Stamped Hydraulic Report',
                    ],
                    [
                      '30 / 60 / 90% PS&E Submittals',
                      'Civil 3D corridor surfaces & staged traffic control plans',
                      'Independent QA/QC Redline Audit',
                    ],
                    [
                      'DBE Participation Goal (15%)',
                      'Dedicated geotechnical & environmental subconsultant scopes',
                      'Signed Letters of Intent Included',
                    ],
                  ],
                },
              },
            ],
          },
        ],
      },

      // ==================== PAGE BREAK -> PAGE 3 ====================
      {
        id: 'row-break-2',
        layoutType: 'page-break',
        columnSpacing: 'normal',
        columns: [],
      },

      // ==================== PAGE 3: PROJECT APPROACH & TEAM ====================
      {
        id: 'row-approach-header',
        layoutType: '1-col',
        columnSpacing: 'normal',
        columns: [
          {
            id: 'col-approach-header',
            blocks: [
              {
                id: 'blk-approach-banner',
                type: 'section-header',
                style: {
                  padding: 'none',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'left',
                },
                data: {
                  sectionNumber: 'SECTION 02',
                  title: 'Project Approach & Key Personnel',
                  subtitle: 'Structured 30/60/90% engineering workflow backed by senior licensed leadership',
                  variant: 'banner',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'row-approach-split',
        layoutType: '2-col-50-50',
        columnSpacing: 'wide',
        columns: [
          {
            id: 'col-approach-left',
            blocks: [
              {
                id: 'blk-approach-narrative',
                type: 'rich-text',
                style: {
                  padding: 'compact',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'left',
                },
                data: {
                  sectionRole: 'Project Approach',
                  html: '<h2>Phased PS&amp;E Execution</h2><p>Our work plan sequences field data collection ahead of preliminary structural sizing so utility relocations and environmental permitting never stall final bid readiness.</p><h3>Phase 1: Survey, Geotech &amp; H&amp;H</h3><p>Combine drone photogrammetry, bathymetric channel cross-sections, and boring logs into a single federated Civil 3D base model.</p><h3>Phase 2: 30/60/90% PS&amp;E &amp; QA/QC</h3><p>Hold structured over-the-shoulder review workshops with City staff at each milestone, verifying TxDOT/ODOT hydraulic headwall details and bypass pumping specs.</p>',
                },
              },
            ],
          },
          {
            id: 'col-approach-right',
            blocks: [
              {
                id: 'blk-team-principal',
                type: 'team-member',
                style: {
                  padding: 'normal',
                  backgroundTint: 'slate',
                  border: 'subtle',
                  textAlign: 'left',
                },
                data: {
                  photoSrc: principalEngineerImg,
                  name: 'Marcus Sterling, P.E., CFM',
                  credentials: 'OR PE #74108 · WA PE #49201 · TxDOT Precertified',
                  role: 'Principal-in-Charge & Lead Hydraulic Engineer',
                  bioHtml:
                    '<p>Mr. Sterling has led 30+ municipal box culvert and stormwater conveyance rehabilitations totaling over $140M in constructed value. He personally directs senior QA/QC reviews at 30%, 60%, and 90% PS&amp;E milestones.</p>',
                },
              },
            ],
          },
        ],
      },
      {
        id: 'row-approach-schedule',
        layoutType: '1-col',
        columnSpacing: 'normal',
        columns: [
          {
            id: 'col-approach-schedule',
            blocks: [
              {
                id: 'blk-schedule-table',
                type: 'data-table',
                style: {
                  padding: 'compact',
                  backgroundTint: 'none',
                  border: 'none',
                  textAlign: 'left',
                },
                data: {
                  title: 'Baseline 20-Week Design & Permitting Schedule',
                  headers: ['Task Package', 'Primary Deliverable', 'Timeline', 'Lead Role'],
                  rows: [
                    ['Task 1: Kickoff & Survey', 'Topographic & SUE Utility Map', 'Weeks 1–3', 'Survey Lead'],
                    ['Task 2: H&H Modeling', 'Draft & Final HEC-RAS 2D Memo', 'Weeks 3–7', 'Marcus Sterling, P.E.'],
                    ['Task 3: 30% & 60% PS&E', 'Culvert Geometry & Utility Plans', 'Weeks 8–14', 'Project Manager'],
                    ['Task 4: 90% & Bid Package', 'Stamped PS&E & Engineer Estimate', 'Weeks 15–20', 'QA/QC Principal'],
                  ],
                },
              },
            ],
          },
        ],
      },
    ],
  };
}
