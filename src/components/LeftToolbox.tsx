import React from 'react';
import {
  AlignLeft,
  BarChart3,
  Heading,
  Image as ImageIcon,
  Plus,
  Scissors,
  Table2,
  UserCheck,
} from 'lucide-react';
import type { ContentBlockType, DragPayload, LayoutType } from '../types/rfp';

interface LeftToolboxProps {
  onAddLayout: (layoutType: LayoutType) => void;
  onAddBlock: (blockType: ContentBlockType) => void;
  hasActiveTargetColumn: boolean;
}

const LAYOUT_ITEMS: Array<{
  type: LayoutType;
  label: string;
  sublabel: string;
  cols: number[];
}> = [
  { type: '1-col', label: '1-Column Full Width', sublabel: '100%', cols: [100] },
  { type: '2-col-50-50', label: '2-Column Equal', sublabel: '50 / 50', cols: [50, 50] },
  { type: '2-col-30-70', label: '2-Column Sidebar Left', sublabel: '30 / 70', cols: [30, 70] },
  { type: '2-col-70-30', label: '2-Column Sidebar Right', sublabel: '70 / 30', cols: [70, 30] },
  { type: '3-col', label: '3-Column Grid', sublabel: '33 / 33 / 33', cols: [33, 33, 33] },
];

const BLOCK_ITEMS: Array<{
  type: ContentBlockType;
  label: string;
  desc: string;
  icon: React.ReactNode;
}> = [
  {
    type: 'rich-text',
    label: 'Rich Text Block',
    desc: 'Headings, lists & AI Brain Dump',
    icon: <AlignLeft className="w-4 h-4 text-[#1D6FA5]" />,
  },
  {
    type: 'image',
    label: 'Image Block',
    desc: 'Upload, caption & width controls',
    icon: <ImageIcon className="w-4 h-4 text-[#1D6FA5]" />,
  },
  {
    type: 'section-header',
    label: 'Section Header',
    desc: 'Numbered engineering divider',
    icon: <Heading className="w-4 h-4 text-[#1D6FA5]" />,
  },
  {
    type: 'key-metrics',
    label: 'Key Metrics Box',
    desc: 'Stats, budgets & certifications',
    icon: <BarChart3 className="w-4 h-4 text-[#1D6FA5]" />,
  },
  {
    type: 'data-table',
    label: 'Data Table',
    desc: 'Schedules, team matrix or fees',
    icon: <Table2 className="w-4 h-4 text-[#1D6FA5]" />,
  },
  {
    type: 'team-member',
    label: 'Team Member Card',
    desc: 'Photo, P.E. license, role & bio',
    icon: <UserCheck className="w-4 h-4 text-[#1D6FA5]" />,
  },
];

function startDrag(e: React.DragEvent, payload: DragPayload) {
  e.dataTransfer.setData('application/x-rfp-dnd', JSON.stringify(payload));
  e.dataTransfer.effectAllowed = 'copy';
}

export const LeftToolbox: React.FC<LeftToolboxProps> = ({
  onAddLayout,
  onAddBlock,
  hasActiveTargetColumn,
}) => {
  return (
    <aside
      className="no-print w-64 bg-white border-r border-slate-200 flex flex-col shrink-0 overflow-y-auto"
      aria-label="Document Toolbox"
    >
      {/* Layout Containers */}
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Layout Containers
          </h2>
        </div>
        <p className="text-[11px] text-slate-400 mb-3">
          Drag onto page or click to append a row
        </p>

        <div className="space-y-1.5">
          {LAYOUT_ITEMS.map((item) => (
            <button
              key={item.type}
              type="button"
              draggable
              onDragStart={(e) =>
                startDrag(e, { kind: 'new-layout', layoutType: item.type })
              }
              onClick={() => onAddLayout(item.type)}
              className="w-full text-left p-2 rounded border border-slate-200 hover:border-[#1D6FA5] hover:bg-slate-50 transition-colors cursor-grab active:cursor-grabbing group"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-800 group-hover:text-[#0F2744]">
                  {item.label}
                </span>
                <span className="text-[10px] font-mono-tabular text-slate-400">
                  {item.sublabel}
                </span>
              </div>
              <div className="flex gap-1 h-2.5">
                {item.cols.map((pct, idx) => (
                  <div
                    key={idx}
                    style={{ width: `${pct}%` }}
                    className="bg-slate-200 group-hover:bg-[#1D6FA5]/25 rounded-[2px] border border-slate-300/70"
                  />
                ))}
              </div>
            </button>
          ))}

          {/* Page Break Divider */}
          <button
            type="button"
            draggable
            onDragStart={(e) =>
              startDrag(e, { kind: 'new-layout', layoutType: 'page-break' })
            }
            onClick={() => onAddLayout('page-break')}
            className="w-full flex items-center justify-between p-2 rounded border border-dashed border-slate-300 hover:border-[#1D6FA5] hover:bg-slate-50 transition-colors cursor-grab active:cursor-grabbing"
          >
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Scissors className="w-3.5 h-3.5 text-slate-500" />
              Page Break Divider
            </span>
            <Plus className="w-3.5 h-3.5 text-slate-400" />
          </button>
        </div>
      </div>

      {/* Content Blocks */}
      <div className="p-4 flex-1">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
          Content Blocks
        </h2>
        <p className="text-[11px] text-slate-400 mb-3">
          {hasActiveTargetColumn
            ? 'Drag into any column or click to insert into selection'
            : 'Drag into any layout column on the page'}
        </p>

        <div className="space-y-1.5">
          {BLOCK_ITEMS.map((item) => (
            <button
              key={item.type}
              type="button"
              draggable
              onDragStart={(e) =>
                startDrag(e, { kind: 'new-block', blockType: item.type })
              }
              onClick={() => onAddBlock(item.type)}
              className="w-full flex items-start gap-2.5 p-2.5 rounded border border-slate-200 hover:border-[#1D6FA5] hover:bg-slate-50 text-left transition-colors cursor-grab active:cursor-grabbing group"
            >
              <div className="mt-0.5 shrink-0">{item.icon}</div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-800 group-hover:text-[#0F2744]">
                  {item.label}
                </div>
                <div className="text-[11px] text-slate-500 leading-snug mt-0.5">
                  {item.desc}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};
