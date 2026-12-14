import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import type { AiActionMode, AiTone, RfpContext } from '../types/rfp';
import { sanitizeRichHtml, stripHtmlToPlainText } from '../utils/documentOps';
import { apiUrl } from '../utils/appPaths';

interface AiBrainDumpDrawerProps {
  open: boolean;
  targetLabel: string;
  initialRole?: string;
  existingHtml: string;
  rfpContext: RfpContext;
  onClose: () => void;
  onInsertReplace: (html: string) => void;
  onAppend: (html: string) => void;
}

const SECTION_ROLES = [
  'Technical Approach',
  'Executive Summary',
  'Firm Qualifications',
  'Safety & QA/QC Plan',
  'Project Schedule & Management',
  'Key Personnel Bio',
];

export const AiBrainDumpDrawer: React.FC<AiBrainDumpDrawerProps> = ({
  open,
  targetLabel,
  initialRole,
  existingHtml,
  rfpContext,
  onClose,
  onInsertReplace,
  onAppend,
}) => {
  const [brainDump, setBrainDump] = useState('');
  const [tone, setTone] = useState<AiTone>('Detailed Technical');
  const [sectionRole, setSectionRole] = useState(initialRole || 'Technical Approach');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedHtml, setGeneratedHtml] = useState<string | null>(null);

  if (!open) return null;

  const runGeneration = async (actionMode: AiActionMode) => {
    const trimmed = brainDump.trim();
    const existingPlain = stripHtmlToPlainText(existingHtml);

    if (!trimmed && actionMode === 'generate' && !existingPlain) {
      setError('Enter rough notes, bullet points, or technical shorthand first.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(apiUrl('/api/ai-brain-dump'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brainDump: trimmed,
          tone,
          sectionRole,
          actionMode,
          existingText:
            actionMode === 'generate'
              ? generatedHtml
                ? stripHtmlToPlainText(generatedHtml)
                : existingPlain
              : stripHtmlToPlainText(generatedHtml || existingHtml),
          rfpContext,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status})`);
      }

      const clean = sanitizeRichHtml(data.html || '');
      setGeneratedHtml(clean);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Unable to reach AI generation service.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-brain-dump-title"
    >
      <div className="w-full max-w-lg bg-white h-full border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-[#1D6FA5]/10 text-[#1D6FA5] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 id="ai-brain-dump-title" className="text-sm font-bold text-slate-900">
                AI Brain Dump Assistant
              </h2>
              <p className="text-[11px] text-slate-500">
                Editing: {targetLabel}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Brain Dump"
            className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Active RFP Context Notice */}
          <div className="p-3 rounded border border-slate-200 bg-slate-50 text-xs text-slate-600">
            <div className="font-semibold text-slate-800 mb-0.5">
              Injected Global RFP Context
            </div>
            <div className="truncate">
              <span className="font-medium text-slate-700">{rfpContext.projectTitle}</span> ·{' '}
              {rfpContext.clientAgency}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
              Firm: {rfpContext.firmName}
            </div>
          </div>

          {/* Shorthand Input */}
          <div>
            <label
              htmlFor="ai-brain-dump-notes"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Engineer Notes / Shorthand Brain Dump
            </label>
            <textarea
              id="ai-brain-dump-notes"
              rows={4}
              value={brainDump}
              onChange={(e) => setBrainDump(e.target.value)}
              placeholder="e.g. mention we did 3 similar culvert jobs in Corpus Christi, use HEC-RAS 2D, emphasize zero change orders and local survey crew..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
            />
          </div>

          {/* Tone & Section Role Controls */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="ai-tone-select"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Tone &amp; Length
              </label>
              <select
                id="ai-tone-select"
                value={tone}
                onChange={(e) => setTone(e.target.value as AiTone)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:border-[#1D6FA5]"
              >
                <option value="Concise">Concise</option>
                <option value="Detailed Technical">Detailed Technical</option>
                <option value="Executive Summary">Executive Summary</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="ai-role-select"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Section Role Hint
              </label>
              <select
                id="ai-role-select"
                value={sectionRole}
                onChange={(e) => setSectionRole(e.target.value)}
                className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded bg-white focus:outline-none focus:border-[#1D6FA5]"
              >
                {SECTION_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Generate Action */}
          <button
            type="button"
            disabled={loading}
            onClick={() => runGeneration('generate')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-[#0F2744] hover:bg-[#173a64] disabled:opacity-60 text-white text-xs font-semibold transition-colors"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Drafting Proposal Prose...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Polished Proposal Prose
              </>
            )}
          </button>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="p-3 rounded border border-red-200 bg-red-50 text-xs text-red-700 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Review Generated Draft */}
          {generatedHtml && (
            <div className="border border-slate-200 rounded overflow-hidden">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Generated Draft Preview
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => runGeneration('shorter')}
                    className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded"
                  >
                    Make Shorter
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => runGeneration('more-technical')}
                    className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded"
                  >
                    More Technical
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => runGeneration('generate')}
                    aria-label="Regenerate"
                    title="Regenerate"
                    className="p-1 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div
                className="p-4 bg-white rfp-prose max-h-72 overflow-y-auto"
                dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(generatedHtml) }}
              />

              <div className="px-3 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onAppend(generatedHtml);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Append
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onInsertReplace(generatedHtml);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-[#1D6FA5] hover:bg-[#165985] text-white transition-colors"
                >
                  <Check className="w-3.5 h-3.5" />
                  Insert / Replace
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
