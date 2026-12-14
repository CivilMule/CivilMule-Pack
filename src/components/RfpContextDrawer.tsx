import React from 'react';
import { X, Building2, Calendar, FileCheck2 } from 'lucide-react';
import type { RfpContext } from '../types/rfp';

interface RfpContextDrawerProps {
  open: boolean;
  context: RfpContext;
  onChange: (next: RfpContext) => void;
  onClose: () => void;
}

export const RfpContextDrawer: React.FC<RfpContextDrawerProps> = ({
  open,
  context,
  onChange,
  onClose,
}) => {
  if (!open) return null;

  const updateField = <K extends keyof RfpContext>(field: K, value: RfpContext[K]) => {
    onChange({ ...context, [field]: value });
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rfp-context-heading"
    >
      <div className="w-full max-w-xl bg-white h-full border-l border-slate-200 flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h2 id="rfp-context-heading" className="text-base font-bold text-slate-900">
              RFP Context &amp; Firm Profile
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ingested from job tracking. Changes automatically inform AI Brain Dump prose and running headers.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close RFP Context panel"
            className="p-1.5 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Fields */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <FileCheck2 className="w-3.5 h-3.5 text-[#1D6FA5]" />
              Solicitation Metadata
            </div>

            <div>
              <label
                htmlFor="ctx-project-title"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Project Title
              </label>
              <input
                id="ctx-project-title"
                type="text"
                value={context.projectTitle}
                onChange={(e) => updateField('projectTitle', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ctx-client-agency"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Client / Agency
                </label>
                <input
                  id="ctx-client-agency"
                  type="text"
                  value={context.clientAgency}
                  onChange={(e) => updateField('clientAgency', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
                />
              </div>

              <div>
                <label
                  htmlFor="ctx-rfp-number"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  RFP Number
                </label>
                <input
                  id="ctx-rfp-number"
                  type="text"
                  value={context.rfpNumber}
                  onChange={(e) => updateField('rfpNumber', e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ctx-due-date"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  Proposal Due Date
                </span>
              </label>
              <input
                id="ctx-due-date"
                type="date"
                value={context.dueDate}
                onChange={(e) => updateField('dueDate', e.target.value)}
                className="w-full sm:w-56 px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
              />
            </div>

            <div>
              <label
                htmlFor="ctx-scope-summary"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Scope Summary
              </label>
              <textarea
                id="ctx-scope-summary"
                rows={3}
                value={context.scopeSummary}
                onChange={(e) => updateField('scopeSummary', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
              />
            </div>

            <div>
              <label
                htmlFor="ctx-key-requirements"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Key Requirements &amp; Standards
              </label>
              <textarea
                id="ctx-key-requirements"
                rows={3}
                value={context.keyRequirements}
                onChange={(e) => updateField('keyRequirements', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
              />
            </div>
          </section>

          <hr className="border-slate-200" />

          <section className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              <Building2 className="w-3.5 h-3.5 text-[#1D6FA5]" />
              Submitting Firm Boilerplate
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ctx-firm-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Firm Name
                </label>
                <input
                  id="ctx-firm-name"
                  type="text"
                  value={context.firmName}
                  onChange={(e) => updateField('firmName', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
                />
              </div>

              <div>
                <label
                  htmlFor="ctx-local-office"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Local Office
                </label>
                <input
                  id="ctx-local-office"
                  type="text"
                  value={context.localOffice}
                  onChange={(e) => updateField('localOffice', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="ctx-firm-strengths"
                className="block text-xs font-semibold text-slate-700 mb-1"
              >
                Key Firm Strengths &amp; Differentiators
              </label>
              <textarea
                id="ctx-firm-strengths"
                rows={3}
                value={context.firmStrengths}
                onChange={(e) => updateField('firmStrengths', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-[#1D6FA5]"
              />
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded bg-[#0F2744] text-white hover:bg-[#173a64] transition-colors"
          >
            Done Editing Context
          </button>
        </div>
      </div>
    </div>
  );
};
