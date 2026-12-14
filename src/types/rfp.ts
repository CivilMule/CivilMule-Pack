export interface RfpContext {
  projectTitle: string;
  clientAgency: string;
  rfpNumber: string;
  dueDate: string;
  scopeSummary: string;
  keyRequirements: string;
  firmName: string;
  localOffice: string;
  firmStrengths: string;
}

export type FontPairingId = 'editorial-sans' | 'executive-serif' | 'technical-modern';

export interface DocumentTheme {
  primaryColor: string;
  accentColor: string;
  fontPairing: FontPairingId;
  showRunningHeader: boolean;
  showRunningFooter: boolean;
  headerText: string;
  footerText: string;
}

export type BlockPadding = 'none' | 'compact' | 'normal' | 'spacious';
export type BlockTint = 'none' | 'slate' | 'navy-tint' | 'accent-tint' | 'warm-paper';
export type BlockBorder = 'none' | 'subtle' | 'accent-top';
export type BlockAlign = 'left' | 'center' | 'right';

export interface BlockStyle {
  padding: BlockPadding;
  backgroundTint: BlockTint;
  border: BlockBorder;
  textAlign: BlockAlign;
}

export type ContentBlockType =
  | 'rich-text'
  | 'image'
  | 'section-header'
  | 'key-metrics'
  | 'data-table'
  | 'team-member';

export interface RichTextBlockData {
  html: string;
  sectionRole?: string;
}

export interface ImageBlockData {
  src: string;
  caption: string;
  widthPct: 50 | 75 | 100;
  alignment: 'left' | 'center' | 'right';
  heightMode?: 'auto' | 'medium' | 'compact';
}

export interface SectionHeaderBlockData {
  sectionNumber: string;
  title: string;
  subtitle: string;
  variant: 'banner' | 'minimal' | 'cover-hero';
}

export interface KeyMetricItem {
  id: string;
  value: string;
  label: string;
}

export interface KeyMetricsBlockData {
  heading: string;
  items: KeyMetricItem[];
}

export interface DataTableBlockData {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface TeamMemberBlockData {
  photoSrc: string;
  name: string;
  credentials: string;
  role: string;
  bioHtml: string;
}

export type ContentBlock =
  | { id: string; type: 'rich-text'; style: BlockStyle; data: RichTextBlockData }
  | { id: string; type: 'image'; style: BlockStyle; data: ImageBlockData }
  | { id: string; type: 'section-header'; style: BlockStyle; data: SectionHeaderBlockData }
  | { id: string; type: 'key-metrics'; style: BlockStyle; data: KeyMetricsBlockData }
  | { id: string; type: 'data-table'; style: BlockStyle; data: DataTableBlockData }
  | { id: string; type: 'team-member'; style: BlockStyle; data: TeamMemberBlockData };

export type LayoutType =
  | '1-col'
  | '2-col-50-50'
  | '2-col-30-70'
  | '2-col-70-30'
  | '3-col'
  | 'page-break';

export type ColumnSpacing = 'tight' | 'normal' | 'wide';

export interface ColumnSlot {
  id: string;
  blocks: ContentBlock[];
}

export interface LayoutRow {
  id: string;
  layoutType: LayoutType;
  columnSpacing: ColumnSpacing;
  columns: ColumnSlot[];
}

export interface RfpDocument {
  version: 2;
  rfpContext: RfpContext;
  theme: DocumentTheme;
  rows: LayoutRow[];
  updatedAt: string;
}

export interface DocumentPage {
  pageIndex: number;
  pageNumber: number;
  rows: LayoutRow[];
}

export type AiTone = 'Concise' | 'Detailed Technical' | 'Executive Summary';
export type AiActionMode = 'generate' | 'shorter' | 'more-technical';

export interface AiBrainDumpRequest {
  brainDump: string;
  tone: AiTone;
  sectionRole: string;
  actionMode: AiActionMode;
  existingText?: string;
  rfpContext: RfpContext;
}

export interface DragPayload {
  kind: 'new-layout' | 'new-block' | 'move-row' | 'move-block';
  layoutType?: LayoutType;
  blockType?: ContentBlockType;
  sourceRowId?: string;
  sourceColIndex?: number;
  blockId?: string;
}
