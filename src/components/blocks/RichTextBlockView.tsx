import React, { useEffect, useRef } from 'react';
import { Bold, Italic, List, ListOrdered, Sparkles } from 'lucide-react';
import type { RichTextBlockData } from '../../types/rfp';
import { sanitizeRichHtml } from '../../utils/documentOps';

interface RichTextBlockViewProps {
  blockId: string;
  data: RichTextBlockData;
  selected: boolean;
  printPreview: boolean;
  onUpdateData: (patch: Partial<RichTextBlockData>) => void;
  onOpenAiBrainDump: () => void;
}

export const RichTextBlockView: React.FC<RichTextBlockViewProps> = ({
  blockId,
  data,
  selected,
  printPreview,
  onUpdateData,
  onOpenAiBrainDump,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const lastCommittedHtml = useRef<string>(data.html);

  // Sync external updates (AI Brain Dump, reset, undo/load) into contentEditable safely
  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (data.html !== lastCommittedHtml.current && el.innerHTML !== data.html) {
      el.innerHTML = sanitizeRichHtml(data.html);
      lastCommittedHtml.current = data.html;
    }
  }, [blockId, data.html]);

  useEffect(() => {
    const el = editorRef.current;
    if (el && el.innerHTML === '') {
      el.innerHTML = sanitizeRichHtml(data.html);
    }
  }, [blockId]);

  const applyCommand = (command: string, value?: string) => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, value);
    const next = sanitizeRichHtml(el.innerHTML);
    lastCommittedHtml.current = next;
    onUpdateData({ html: next });
  };

  if (printPreview) {
    return (
      <div
        className="rfp-prose"
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(data.html) }}
      />
    );
  }

  return (
    <div>
      {/* Inline WYSIWYG Formatting Toolbar (shown when selected) */}
      {selected && (
        <div
          className="no-print mb-2 p-1 rounded border border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center gap-0.5 flex-wrap">
            {(['H1', 'H2', 'H3'] as const).map((tag) => (
              <button
                key={tag}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applyCommand('formatBlock', tag);
                }}
                className="px-1.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-white hover:text-[#0F2744] rounded"
                title={`Format as Heading ${tag.slice(1)}`}
              >
                {tag}
              </button>
            ))}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                applyCommand('formatBlock', 'P');
              }}
              className="px-1.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-white hover:text-[#0F2744] rounded"
              title="Format as Paragraph"
            >
              Para
            </button>

            <span className="w-px h-4 bg-slate-200 mx-1" />

            <button
              type="button"
              aria-label="Bold"
              onMouseDown={(e) => {
                e.preventDefault();
                applyCommand('bold');
              }}
              className="p-1 text-slate-700 hover:bg-white rounded"
              title="Bold"
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Italic"
              onMouseDown={(e) => {
                e.preventDefault();
                applyCommand('italic');
              }}
              className="p-1 text-slate-700 hover:bg-white rounded"
              title="Italic"
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Bulleted List"
              onMouseDown={(e) => {
                e.preventDefault();
                applyCommand('insertUnorderedList');
              }}
              className="p-1 text-slate-700 hover:bg-white rounded"
              title="Bulleted List"
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              aria-label="Numbered List"
              onMouseDown={(e) => {
                e.preventDefault();
                applyCommand('insertOrderedList');
              }}
              className="p-1 text-slate-700 hover:bg-white rounded"
              title="Numbered List"
            >
              <ListOrdered className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenAiBrainDump}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded bg-[#1D6FA5] hover:bg-[#165985] text-white transition-colors"
          >
            <Sparkles className="w-3 h-3" />
            AI Brain Dump
          </button>
        </div>
      )}

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={(e) => {
          const next = sanitizeRichHtml(e.currentTarget.innerHTML);
          lastCommittedHtml.current = next;
          onUpdateData({ html: next });
        }}
        onBlur={(e) => {
          const next = sanitizeRichHtml(e.currentTarget.innerHTML);
          lastCommittedHtml.current = next;
          onUpdateData({ html: next });
        }}
        className="rfp-prose min-h-[28px] cursor-text"
      />
    </div>
  );
};
