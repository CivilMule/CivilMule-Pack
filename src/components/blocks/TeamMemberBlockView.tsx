import React, { useEffect, useRef } from 'react';
import { Sparkles, UserPlus } from 'lucide-react';
import type { DocumentTheme, TeamMemberBlockData } from '../../types/rfp';
import { sanitizeRichHtml } from '../../utils/documentOps';

interface TeamMemberBlockViewProps {
  blockId: string;
  data: TeamMemberBlockData;
  theme: DocumentTheme;
  selected: boolean;
  printPreview: boolean;
  onUpdateData: (patch: Partial<TeamMemberBlockData>) => void;
  onOpenAiBrainDump: () => void;
}

export const TeamMemberBlockView: React.FC<TeamMemberBlockViewProps> = ({
  blockId,
  data,
  theme,
  selected,
  printPreview,
  onUpdateData,
  onOpenAiBrainDump,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const bioRef = useRef<HTMLDivElement | null>(null);
  const lastCommittedBio = useRef<string>(data.bioHtml);

  useEffect(() => {
    const el = bioRef.current;
    if (!el) return;
    if (data.bioHtml !== lastCommittedBio.current && el.innerHTML !== data.bioHtml) {
      el.innerHTML = sanitizeRichHtml(data.bioHtml);
      lastCommittedBio.current = data.bioHtml;
    }
  }, [blockId, data.bioHtml]);

  useEffect(() => {
    const el = bioRef.current;
    if (el && el.innerHTML === '') {
      el.innerHTML = sanitizeRichHtml(data.bioHtml);
    }
  }, [blockId]);

  const handlePhotoFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateData({ photoSrc: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3.5">
        {/* Headshot Slot */}
        <div className="shrink-0">
          {data.photoSrc ? (
            <div className="relative group/photo">
              <img
                src={data.photoSrc}
                alt={data.name}
                className="w-20 h-20 rounded-sm object-cover border border-slate-200"
              />
              {!printPreview && (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="no-print absolute inset-0 bg-slate-900/55 text-white text-[10px] font-semibold opacity-0 group-hover/photo:opacity-100 flex items-center justify-center rounded-sm transition-opacity"
                >
                  Change Photo
                </button>
              )}
            </div>
          ) : printPreview ? null : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const file = e.dataTransfer.files?.[0];
                if (file) handlePhotoFile(file);
              }}
              className="no-print w-20 h-20 rounded-sm border-2 border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-slate-400 hover:border-[#1D6FA5] hover:text-[#1D6FA5] transition-colors"
              title="Upload team member headshot"
            >
              <UserPlus className="w-5 h-5 mb-0.5" />
              <span className="text-[9px] font-semibold">Photo</span>
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                handlePhotoFile(file);
                e.target.value = '';
              }
            }}
          />
        </div>

        {/* Name, Credentials, Role */}
        <div className="flex-1 min-w-0">
          {printPreview ? (
            <>
              <div
                style={{ color: theme.primaryColor }}
                className="text-[11.5pt] font-bold leading-snug"
              >
                {data.name}
              </div>
              <div
                style={{ color: theme.accentColor }}
                className="text-[9pt] font-semibold"
              >
                {data.role}
              </div>
              <div className="text-[8pt] font-mono-tabular text-slate-500 mt-0.5">
                {data.credentials}
              </div>
            </>
          ) : (
            <div className="space-y-0.5">
              <input
                type="text"
                value={data.name}
                placeholder="Engineer Name, P.E."
                onChange={(e) => onUpdateData({ name: e.target.value })}
                style={{ color: theme.primaryColor }}
                className="w-full bg-transparent text-[11.5pt] font-bold leading-snug focus:outline-none focus:bg-white rounded px-0.5"
              />
              <input
                type="text"
                value={data.role}
                placeholder="Project Role"
                onChange={(e) => onUpdateData({ role: e.target.value })}
                style={{ color: theme.accentColor }}
                className="w-full bg-transparent text-[9pt] font-semibold focus:outline-none focus:bg-white rounded px-0.5"
              />
              <input
                type="text"
                value={data.credentials}
                placeholder="P.E. License / Certifications"
                onChange={(e) => onUpdateData({ credentials: e.target.value })}
                className="w-full bg-transparent text-[8pt] font-mono-tabular text-slate-500 focus:outline-none focus:bg-white rounded px-0.5"
              />
            </div>
          )}
        </div>
      </div>

      {/* Bio + AI Brain Dump */}
      {!printPreview && selected && (
        <div className="no-print flex justify-end">
          <button
            type="button"
            onClick={onOpenAiBrainDump}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded bg-[#1D6FA5] hover:bg-[#165985] text-white transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            AI Brain Dump Bio
          </button>
        </div>
      )}

      {printPreview ? (
        <div
          className="rfp-prose text-[9.5pt]"
          dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(data.bioHtml) }}
        />
      ) : (
        <div
          ref={bioRef}
          contentEditable
          suppressContentEditableWarning
          onInput={(e) => {
            const next = sanitizeRichHtml(e.currentTarget.innerHTML);
            lastCommittedBio.current = next;
            onUpdateData({ bioHtml: next });
          }}
          onBlur={(e) => {
            const next = sanitizeRichHtml(e.currentTarget.innerHTML);
            lastCommittedBio.current = next;
            onUpdateData({ bioHtml: next });
          }}
          className="rfp-prose text-[9.5pt] min-h-[24px] cursor-text"
        />
      )}
    </div>
  );
};
