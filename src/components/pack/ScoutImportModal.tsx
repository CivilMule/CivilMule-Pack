import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Database,
  ExternalLink,
  FileCode2,
  Loader2,
  LogOut,
  RefreshCw,
  Webhook,
  X,
} from 'lucide-react';
import type { PursuitRecord, ScoutOpportunity } from '../../types/pack';
import { mapScoutPackPursuitToOpportunity } from '../../utils/scoutSync';
import { apiUrl, isSafeHttpUrl } from '../../utils/appPaths';

interface ScoutImportModalProps {
  open: boolean;
  initialMode?: 'queue' | 'json' | 'manual';
  scoutQueue: ScoutOpportunity[];
  existingRfpNumbers: string[];
  scoutUserEmail: string | null;
  firestoreCount: number;
  webhookCount: number;
  scoutLoading: boolean;
  scoutError: string | null;
  scoutUnauthorizedDomain: boolean;
  onConnectScout: () => void;
  onDisconnectScout: () => void;
  onRefreshScout: () => void;
  onClose: () => void;
  onImportOpportunity: (opp: ScoutOpportunity, openBuilderImmediately: boolean) => void;
  onCreateManualPursuit: (
    data: Pick<
      PursuitRecord,
      | 'rfpNumber'
      | 'projectTitle'
      | 'clientAgency'
      | 'dueDate'
      | 'estimatedFee'
      | 'scopeSummary'
      | 'keyRequirements'
    >,
    openBuilderImmediately: boolean
  ) => void;
}

export const ScoutImportModal: React.FC<ScoutImportModalProps> = ({
  open,
  initialMode = 'queue',
  scoutQueue,
  existingRfpNumbers,
  scoutUserEmail,
  firestoreCount,
  webhookCount,
  scoutLoading,
  scoutError,
  scoutUnauthorizedDomain,
  onConnectScout,
  onDisconnectScout,
  onRefreshScout,
  onClose,
  onImportOpportunity,
  onCreateManualPursuit,
}) => {
  const [mode, setMode] = useState<'queue' | 'json' | 'manual'>(initialMode);
  const [jsonInput, setJsonInput] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [copiedWebhook, setCopiedWebhook] = useState(false);

  const [rfpNumber, setRfpNumber] = useState('RFP-2027-MUN-015');
  const [projectTitle, setProjectTitle] = useState('');
  const [clientAgency, setClientAgency] = useState('');
  const [dueDate, setDueDate] = useState('2027-01-24');
  const [estimatedFee, setEstimatedFee] = useState('$425,000');
  const [scopeSummary, setScopeSummary] = useState('');
  const [keyRequirements, setKeyRequirements] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
    }
  }, [open, initialMode]);

  if (!open) return null;

  const webhookEndpointUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${apiUrl('/api/pursuits')}`
      : apiUrl('/api/pursuits');

  const handleCopyWebhook = async () => {
    try {
      await navigator.clipboard.writeText(webhookEndpointUrl);
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleJsonImport = (openBuilder: boolean) => {
    setJsonError(null);
    try {
      const parsed = JSON.parse(jsonInput);
      if (!parsed || typeof parsed !== 'object') {
        setJsonError('JSON must be an object with "title" or "projectTitle".');
        return;
      }
      const candidate =
        parsed.pursuit && typeof parsed.pursuit === 'object' ? parsed.pursuit : parsed;
      const docId = String(
        candidate.projectId || candidate.rfpNumber || `scout-json-${Date.now()}`
      );
      const mapped = mapScoutPackPursuitToOpportunity(docId, candidate, 'firestore');
      if (!mapped) {
        setJsonError('JSON must include at least "title" (or "projectTitle").');
        return;
      }
      onImportOpportunity(mapped, openBuilder);
      onClose();
    } catch {
      setJsonError('Invalid JSON payload. Check syntax and try again.');
    }
  };

  const handleManualSubmit = (openBuilder: boolean) => {
    if (!projectTitle.trim() || !clientAgency.trim()) return;
    onCreateManualPursuit(
      {
        rfpNumber: rfpNumber.trim() || 'RFP-NEW',
        projectTitle: projectTitle.trim(),
        clientAgency: clientAgency.trim(),
        dueDate: dueDate || '2027-01-30',
        estimatedFee: estimatedFee.trim() || '$300,000',
        scopeSummary:
          scopeSummary.trim() ||
          'Civil engineering design, permitting, and construction support services.',
        keyRequirements:
          keyRequirements.trim() || 'Licensed P.E. oversight and 30/60/90% PS&E submittals.',
      },
      openBuilder
    );
    onClose();
  };

  const originLabel = (origin?: ScoutOpportunity['origin']) => {
    if (origin === 'firestore') return 'Scout Firestore (packPursuits)';
    if (origin === 'webhook') return 'Scout Webhook';
    return 'Sample Feed';
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F2137]/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scout-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0F2137] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#FF6200]" />
            <div>
              <h2 id="scout-modal-title" className="text-sm font-bold">
                SCOUT → PACK Pursuit Intake
              </h2>
              <p className="text-[11px] text-slate-300">
                Read queued packPursuits from Scout Firestore or receive pushes via Pack Endpoint webhook
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close SCOUT intake modal"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 pt-3 border-b border-slate-200 bg-[#F8FAFC] flex gap-4">
          <button
            type="button"
            onClick={() => setMode('queue')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors ${
              mode === 'queue'
                ? 'border-[#FF6200] text-[#0F2137]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Incoming SCOUT Feed ({scoutQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('json')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors ${
              mode === 'json'
                ? 'border-[#FF6200] text-[#0F2137]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Paste SCOUT JSON Payload
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`pb-2.5 text-xs font-semibold border-b-2 transition-colors ${
              mode === 'manual'
                ? 'border-[#FF6200] text-[#0F2137]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Manual RFP Entry
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {mode === 'queue' && (
            <div className="space-y-4">
              {/* Live Scout Connection Strip */}
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#0F2137]">
                      <Database className="w-4 h-4 text-[#FF6200] shrink-0" />
                      <span>Scout Firestore · packPursuits</span>
                      <span className="font-mono-tabular text-[11px] font-medium text-slate-500">
                        ({firestoreCount} queued)
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 truncate">
                      {scoutUserEmail
                        ? `Connected as ${scoutUserEmail}`
                        : 'Sign in with your Scout Google account to read live queued packPursuits.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={onRefreshScout}
                      disabled={scoutLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-50"
                    >
                      {scoutLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="w-3.5 h-3.5" />
                      )}
                      Refresh
                    </button>

                    {scoutUserEmail ? (
                      <button
                        type="button"
                        onClick={onDisconnectScout}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onConnectScout}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-[#0F2137] hover:bg-[#193354] text-white"
                      >
                        Connect Scout Account
                      </button>
                    )}
                  </div>
                </div>

                {scoutError && (
                  <div
                    role="alert"
                    className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                      scoutUnauthorizedDomain
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{scoutError}</span>
                  </div>
                )}

                {/* Zero-Auth Webhook Endpoint */}
                <div className="pt-2.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#4A5568]">
                      <Webhook className="w-3.5 h-3.5 text-[#FF6200] shrink-0" />
                      <span>Zero-Auth Pack Endpoint (Webhook · {webhookCount} received)</span>
                    </div>
                    <div className="text-[11px] font-mono-tabular text-slate-600 truncate mt-0.5">
                      {webhookEndpointUrl}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyWebhook}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2137] shrink-0"
                  >
                    {copiedWebhook ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied URL
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy Pack Endpoint
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Pursuit Cards */}
              {scoutQueue.map((opp) => {
                const alreadyImported = existingRfpNumbers.includes(opp.rfpNumber);
                return (
                  <div
                    key={opp.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono-tabular font-semibold text-[#0F2137]">
                          {opp.rfpNumber}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span
                          className={`font-semibold ${
                            opp.origin === 'firestore' || opp.origin === 'webhook'
                              ? 'text-[#FF6200]'
                              : 'text-slate-500'
                          }`}
                        >
                          {originLabel(opp.origin)}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono-tabular text-slate-600">
                          Due {opp.dueDate}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="font-mono-tabular font-semibold text-slate-800">
                          {opp.estimatedFee}
                        </span>
                      </div>

                      <div className="flex items-start gap-2">
                        <h3 className="text-sm font-bold text-[#0F2137]">
                          {opp.projectTitle}
                        </h3>
                        {isSafeHttpUrl(opp.sourceUrl) && (
                          <a
                            href={opp.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open Scout source link"
                            className="text-slate-400 hover:text-[#FF6200] mt-0.5 shrink-0"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>

                      <div className="text-xs font-medium text-[#4A5568]">
                        {opp.clientAgency} · {opp.location}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {opp.scopeSummary}
                      </p>

                      <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                        {opp.scoutSignals.map((sig, i) => (
                          <span key={i}>• {sig}</span>
                        ))}
                      </div>
                    </div>

                    <div className="flex sm:flex-col gap-2 shrink-0">
                      {alreadyImported ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          In PACK Pipeline
                        </span>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onImportOpportunity(opp, false);
                              onClose();
                            }}
                            className="px-3.5 py-2 text-xs font-bold rounded-lg bg-[#0F2137] hover:bg-[#193354] text-white transition-colors whitespace-nowrap"
                          >
                            Track in PACK
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onImportOpportunity(opp, true);
                              onClose();
                            }}
                            className="inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white transition-colors whitespace-nowrap"
                          >
                            Track &amp; Build
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {mode === 'json' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="scout-json-textarea"
                  className="text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-[#FF6200]" />
                  SCOUT Opportunity JSON
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setJsonInput(
                      JSON.stringify(
                        {
                          projectId: 'PROJ-2027-SCOUT-402',
                          title: 'Clackamas River Pump Station & Intake Screen Upgrade',
                          agencyOwner: 'Clackamas Water Environment Services',
                          stateCode: 'OR',
                          stateName: 'Oregon',
                          market: 'Water & Pump Stations',
                          targetBidQuarter: 'Q1 2027',
                          estimatedValueMillions: 0.59,
                          fundingSource: 'Clean Water SRF',
                          fundingStatus: 'Committed',
                          summary:
                            'Intake fish screen replacement, mechanical pump upgrade, and seismic structural retrofit.',
                          scoutBrief:
                            'NMFS fish screen compliance; 30/60/90% PS&E; 12% DBE participation.',
                        },
                        null,
                        2
                      )
                    )
                  }
                  className="text-xs font-semibold text-[#FF6200] hover:underline"
                >
                  Load Sample SCOUT JSON
                </button>
              </div>
              <textarea
                id="scout-json-textarea"
                rows={9}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{"projectId": "...", "title": "...", "agencyOwner": "...", "targetBidQuarter": "Q1 2027"}'
                className="w-full p-3 text-xs font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
              />
              {jsonError && (
                <p className="text-xs text-red-600 font-medium">{jsonError}</p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleJsonImport(false)}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F2137] hover:bg-[#193354] text-white"
                >
                  Import to Pipeline
                </button>
                <button
                  type="button"
                  onClick={() => handleJsonImport(true)}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white"
                >
                  Import &amp; Open Builder
                </button>
              </div>
            </div>
          )}

          {mode === 'manual' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="manual-rfp-title"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Project Title *
                  </label>
                  <input
                    id="manual-rfp-title"
                    type="text"
                    value={projectTitle}
                    onChange={(e) => setProjectTitle(e.target.value)}
                    placeholder="e.g. Oak Street Stormwater Basin Rehab"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-rfp-client"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Client / Agency *
                  </label>
                  <input
                    id="manual-rfp-client"
                    type="text"
                    value={clientAgency}
                    onChange={(e) => setClientAgency(e.target.value)}
                    placeholder="e.g. City of Eugene Public Works"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="manual-rfp-number"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    RFP Number
                  </label>
                  <input
                    id="manual-rfp-number"
                    type="text"
                    value={rfpNumber}
                    onChange={(e) => setRfpNumber(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-rfp-due"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Due Date
                  </label>
                  <input
                    id="manual-rfp-due"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-rfp-fee"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Estimated Fee
                  </label>
                  <input
                    id="manual-rfp-fee"
                    type="text"
                    value={estimatedFee}
                    onChange={(e) => setEstimatedFee(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="manual-rfp-scope"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Scope Summary
                </label>
                <textarea
                  id="manual-rfp-scope"
                  rows={2}
                  value={scopeSummary}
                  onChange={(e) => setScopeSummary(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                />
              </div>

              <div>
                <label
                  htmlFor="manual-rfp-reqs"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Key Requirements
                </label>
                <textarea
                  id="manual-rfp-reqs"
                  rows={2}
                  value={keyRequirements}
                  onChange={(e) => setKeyRequirements(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={!projectTitle.trim() || !clientAgency.trim()}
                  onClick={() => handleManualSubmit(false)}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#0F2137] hover:bg-[#193354] disabled:opacity-45 text-white"
                >
                  Create Pursuit
                </button>
                <button
                  type="button"
                  disabled={!projectTitle.trim() || !clientAgency.trim()}
                  onClick={() => handleManualSubmit(true)}
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] disabled:opacity-45 text-white"
                >
                  Create &amp; Open Builder
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
