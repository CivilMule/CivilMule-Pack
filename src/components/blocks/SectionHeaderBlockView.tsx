import React from 'react';
import type { DocumentTheme, SectionHeaderBlockData } from '../../types/rfp';

interface SectionHeaderBlockViewProps {
  data: SectionHeaderBlockData;
  theme: DocumentTheme;
  printPreview: boolean;
  onUpdateData: (patch: Partial<SectionHeaderBlockData>) => void;
}

export const SectionHeaderBlockView: React.FC<SectionHeaderBlockViewProps> = ({
  data,
  theme,
  printPreview,
  onUpdateData,
}) => {
  if (data.variant === 'cover-hero') {
    return (
      <div
        style={{ backgroundColor: theme.primaryColor }}
        className="text-white px-7 py-5 rounded-sm relative overflow-hidden"
      >
        <div
          style={{ backgroundColor: theme.accentColor }}
          className="h-1.5 w-20 mb-3"
        />
        {printPreview ? (
          <>
            <div className="text-[8.5pt] font-mono-tabular uppercase tracking-widest text-white/80 mb-1.5">
              {data.sectionNumber}
            </div>
            <h1 className="text-[21pt] font-bold leading-tight text-white mb-2">
              {data.title}
            </h1>
            <p className="text-[10.5pt] text-white/90 font-medium">{data.subtitle}</p>
          </>
        ) : (
          <div className="space-y-2">
            <input
              type="text"
              value={data.sectionNumber}
              onChange={(e) => onUpdateData({ sectionNumber: e.target.value })}
              className="w-full bg-transparent text-[9pt] font-mono-tabular uppercase tracking-widest text-white/80 focus:outline-none focus:bg-white/10 rounded px-1"
            />
            <textarea
              rows={2}
              value={data.title}
              onChange={(e) => onUpdateData({ title: e.target.value })}
              className="w-full bg-transparent text-[22pt] font-bold leading-tight text-white resize-none focus:outline-none focus:bg-white/10 rounded px-1"
            />
            <input
              type="text"
              value={data.subtitle}
              onChange={(e) => onUpdateData({ subtitle: e.target.value })}
              className="w-full bg-transparent text-[11pt] text-white/90 font-medium focus:outline-none focus:bg-white/10 rounded px-1"
            />
          </div>
        )}
      </div>
    );
  }

  if (data.variant === 'minimal') {
    return (
      <div className="pb-2 border-b border-slate-300">
        {printPreview ? (
          <>
            <div
              style={{ color: theme.accentColor }}
              className="text-[8.5pt] font-mono-tabular font-semibold uppercase tracking-widest mb-1"
            >
              {data.sectionNumber}
            </div>
            <h2
              style={{ color: theme.primaryColor }}
              className="text-[16pt] font-bold leading-tight"
            >
              {data.title}
            </h2>
            {data.subtitle && (
              <p className="text-[9.5pt] text-slate-600 mt-0.5">{data.subtitle}</p>
            )}
          </>
        ) : (
          <div className="space-y-1">
            <input
              type="text"
              value={data.sectionNumber}
              onChange={(e) => onUpdateData({ sectionNumber: e.target.value })}
              style={{ color: theme.accentColor }}
              className="w-full bg-transparent text-[8.5pt] font-mono-tabular font-semibold uppercase tracking-widest focus:outline-none"
            />
            <input
              type="text"
              value={data.title}
              onChange={(e) => onUpdateData({ title: e.target.value })}
              style={{ color: theme.primaryColor }}
              className="w-full bg-transparent text-[16pt] font-bold leading-tight focus:outline-none"
            />
            <input
              type="text"
              value={data.subtitle}
              placeholder="Optional subtitle..."
              onChange={(e) => onUpdateData({ subtitle: e.target.value })}
              className="w-full bg-transparent text-[9.5pt] text-slate-600 focus:outline-none"
            />
          </div>
        )}
      </div>
    );
  }

  // Default: 'banner'
  return (
    <div
      style={{ borderBottomColor: theme.primaryColor }}
      className="pb-3 border-b-2"
    >
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex-1 min-w-0">
          {printPreview ? (
            <>
              <div
                style={{ color: theme.accentColor }}
                className="text-[8.5pt] font-mono-tabular font-bold uppercase tracking-widest mb-1"
              >
                {data.sectionNumber}
              </div>
              <h2
                style={{ color: theme.primaryColor }}
                className="text-[17pt] font-bold leading-tight"
              >
                {data.title}
              </h2>
              {data.subtitle && (
                <p className="text-[9.5pt] text-slate-600 mt-1">{data.subtitle}</p>
              )}
            </>
          ) : (
            <div className="space-y-1">
              <input
                type="text"
                value={data.sectionNumber}
                onChange={(e) => onUpdateData({ sectionNumber: e.target.value })}
                style={{ color: theme.accentColor }}
                className="w-full bg-transparent text-[8.5pt] font-mono-tabular font-bold uppercase tracking-widest focus:outline-none focus:bg-slate-50 rounded px-1"
              />
              <input
                type="text"
                value={data.title}
                onChange={(e) => onUpdateData({ title: e.target.value })}
                style={{ color: theme.primaryColor }}
                className="w-full bg-transparent text-[17pt] font-bold leading-tight focus:outline-none focus:bg-slate-50 rounded px-1"
              />
              <input
                type="text"
                value={data.subtitle}
                placeholder="Section subtitle..."
                onChange={(e) => onUpdateData({ subtitle: e.target.value })}
                className="w-full bg-transparent text-[9.5pt] text-slate-600 focus:outline-none focus:bg-slate-50 rounded px-1"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
