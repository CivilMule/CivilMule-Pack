import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  Loader2,
  MessageSquarePlus,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  ClientInsightReport,
  ClientInteraction,
  MeetingFormat,
  PursuitRecord,
} from '../../types/pack';
import { groupInteractionsByAgency } from '../../utils/packOps';
import { apiUrl } from '../../utils/appPaths';

interface ClientInteractionsViewProps {
  interactions: ClientInteraction[];
  pursuits: PursuitRecord[];
  insightCache: Record<string, ClientInsightReport>;
  onAddInteraction: (entry: Omit<ClientInteraction, 'id'>) => void;
  onDeleteInteraction: (id: string) => void;
  onSaveInsightReport: (agency: string, report: ClientInsightReport) => void;
}

export const ClientInteractionsView: React.FC<ClientInteractionsViewProps> = ({
  interactions,
  pursuits,
  insightCache,
  onAddInteraction,
  onDeleteInteraction,
  onSaveInsightReport,
}) => {
  const grouped = useMemo(
    () => groupInteractionsByAgency(interactions),
    [interactions]
  );

  const agencies = useMemo(() => {
    const set = new Set<string>(Array.from(grouped.keys()));
    for (const p of pursuits) {
      if (p.clientAgency.trim()) set.add(p.clientAgency.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [grouped, pursuits]);

  const [selectedAgency, setSelectedAgency] = useState<string>(
    agencies[0] || 'City of Portland Public Works'
  );
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [insightError, setInsightError] = useState<string | null>(null);

  // New meeting form state
  const [formAgency, setFormAgency] = useState(selectedAgency);
  const [formPursuitId, setFormPursuitId] = useState('');
  const [formDate, setFormDate] = useState('2026-12-09');
  const [formFormat, setFormFormat] = useState<MeetingFormat>('In-Person Briefing');
  const [formAttendees, setFormAttendees] = useState('');
  const [formSummary, setFormSummary] = useState('');
  const [formPainPoints, setFormPainPoints] = useState('');
  const [formActionItems, setFormActionItems] = useState('');
  const [formNextTouchpoint, setFormNextTouchpoint] = useState('');

  const agencyInteractions = grouped.get(selectedAgency) || [];
  const agencyPursuits = pursuits.filter(
    (p) => p.clientAgency.trim().toLowerCase() === selectedAgency.trim().toLowerCase()
  );
  const currentReport = insightCache[selectedAgency] || null;

  const handleCreateInteraction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formAgency.trim() || !formSummary.trim()) return;
    onAddInteraction({
      clientAgency: formAgency.trim(),
      linkedPursuitId: formPursuitId || undefined,
      date: formDate,
      format: formFormat,
      attendees: formAttendees.trim() || 'Client Staff',
      summary: formSummary.trim(),
      painPoints: formPainPoints.trim(),
      actionItems: formActionItems.trim(),
      nextTouchpointDate: formNextTouchpoint || undefined,
    });
    setSelectedAgency(formAgency.trim());
    setFormSummary('');
    setFormPainPoints('');
    setFormActionItems('');
    setFormAttendees('');
    setLogModalOpen(false);
  };

  const handleSynthesizeInsights = async () => {
    if (agencyInteractions.length === 0) {
      setInsightError('Log at least one meeting with this client first.');
      return;
    }

    setLoadingInsights(true);
    setInsightError(null);
    try {
      const response = await fetch(apiUrl('/api/client-insights'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientAgency: selectedAgency,
          interactions: agencyInteractions,
          pursuits: agencyPursuits.map((p) => ({
            rfpNumber: p.rfpNumber,
            projectTitle: p.projectTitle,
            stage: p.stage,
            dueDate: p.dueDate,
            keyRequirements: p.keyRequirements,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Request failed (${response.status})`);
      }
      onSaveInsightReport(selectedAgency, data as ClientInsightReport);
    } catch (err: unknown) {
      setInsightError(
        err instanceof Error ? err.message : 'Unable to generate client insights.'
      );
    } finally {
      setLoadingInsights(false);
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#F8FAFC] p-5">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Agency Directory */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#4A5568]">
              Client Agencies
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormAgency(selectedAgency);
                setLogModalOpen(true);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              Log Meeting
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {agencies.map((agency) => {
              const count = (grouped.get(agency) || []).length;
              const active = agency === selectedAgency;
              return (
                <button
                  key={agency}
                  type="button"
                  onClick={() => {
                    setSelectedAgency(agency);
                    setInsightError(null);
                  }}
                  className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-[#0F2137] text-white'
                      : 'hover:bg-slate-50 text-[#1E293B]'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-2">
                    <Building2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#FF6200]' : 'text-slate-400'
                      }`}
                    />
                    <span className="text-xs font-semibold truncate">{agency}</span>
                  </div>
                  <span
                    className={`text-[11px] font-mono-tabular shrink-0 ${
                      active ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center: Logged Client Interactions */}
        <section className="lg:col-span-5 space-y-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#0F2137]">{selectedAgency}</h2>
              <p className="text-xs text-slate-500">
                {agencyInteractions.length} logged{' '}
                {agencyInteractions.length === 1 ? 'interaction' : 'interactions'} ·{' '}
                {agencyPursuits.length} active{' '}
                {agencyPursuits.length === 1 ? 'pursuit' : 'pursuits'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFormAgency(selectedAgency);
                setLogModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg bg-[#0F2137] hover:bg-[#193354] text-white"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              Log New Interaction
            </button>
          </div>

          {agencyInteractions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
              <p className="text-xs text-slate-600">
                No client meetings logged yet for {selectedAgency}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setFormAgency(selectedAgency);
                  setLogModalOpen(true);
                }}
                className="px-3.5 py-2 text-xs font-bold rounded-lg bg-[#FF6200] text-white hover:bg-[#E55800]"
              >
                Log First Meeting
              </button>
            </div>
          ) : (
            agencyInteractions.map((item) => {
              const linkedPursuit = pursuits.find((p) => p.id === item.linkedPursuitId);
              return (
                <article
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-tabular font-bold text-[#0F2137]">
                        {item.date}
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="font-semibold text-[#FF6200]">
                        {item.format}
                      </span>
                      {linkedPursuit && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono-tabular text-slate-500">
                            {linkedPursuit.rfpNumber}
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Delete meeting log"
                      onClick={() => onDeleteInteraction(item.id)}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-start gap-1.5 text-[11px] text-[#4A5568]">
                    <Users className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                    <span>{item.attendees}</span>
                  </div>

                  <p className="text-xs text-[#1E293B] leading-relaxed">
                    {item.summary}
                  </p>

                  {item.painPoints && (
                    <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                      <span className="font-bold text-[#0F2137] block text-[11px] uppercase tracking-wider mb-0.5">
                        Client Priorities &amp; Pain Points
                      </span>
                      <span className="text-slate-700">{item.painPoints}</span>
                    </div>
                  )}

                  {item.actionItems && (
                    <div className="text-xs text-slate-700">
                      <span className="font-bold text-[#0F2137]">Follow-up: </span>
                      {item.actionItems}
                    </div>
                  )}

                  {item.nextTouchpointDate && (
                    <div className="text-[11px] font-mono-tabular text-[#4A5568] flex items-center gap-1 pt-1">
                      <Calendar className="w-3 h-3 text-[#F59E0B]" />
                      Next Touchpoint: {item.nextTouchpointDate}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>

        {/* Right: Future Interaction Insights & AI Strategy Brief */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 bg-[#0F2137] text-white flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">Future Interaction Insights</h3>
              <p className="text-[11px] text-slate-300">
                Synthesized from logged meetings for {selectedAgency}
              </p>
            </div>
            <Sparkles className="w-4 h-4 text-[#FF6200] shrink-0" />
          </div>

          <div className="p-4 space-y-4">
            {/* Instant Aggregated Pain Points from Logs */}
            {agencyInteractions.length > 0 && (
              <div className="space-y-2 pb-3 border-b border-slate-200">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
                  Captured Client Hot Buttons ({agencyInteractions.length} Meetings)
                </div>
                <ul className="space-y-1.5 text-xs text-slate-700">
                  {agencyInteractions
                    .filter((i) => i.painPoints)
                    .map((i) => (
                      <li key={i.id} className="flex items-start gap-1.5">
                        <span className="text-[#FF6200] font-bold">•</span>
                        <span>{i.painPoints}</span>
                      </li>
                    ))}
                </ul>
              </div>
            )}

            <button
              type="button"
              disabled={loadingInsights || agencyInteractions.length === 0}
              onClick={handleSynthesizeInsights}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] disabled:opacity-50 text-white transition-colors"
            >
              {loadingInsights ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Synthesizing Strategy Brief...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Future Meeting &amp; RFP Insights
                </>
              )}
            </button>

            {insightError && (
              <div
                role="alert"
                className="p-3 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{insightError}</span>
              </div>
            )}

            {currentReport && (
              <div className="space-y-3.5 text-xs">
                <div>
                  <h4 className="font-bold text-[#0F2137] uppercase tracking-wider text-[11px] mb-1">
                    Key Decision Drivers
                  </h4>
                  <ul className="space-y-1 text-slate-700">
                    {currentReport.decisionDrivers.map((d, idx) => (
                      <li key={idx}>• {d}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold text-[#DC2626] uppercase tracking-wider text-[11px] mb-1">
                    Risks &amp; Objections to Address
                  </h4>
                  <ul className="space-y-1 text-slate-700">
                    {currentReport.risksToAddress.map((r, idx) => (
                      <li key={idx}>• {r}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-bold text-[#0F2137] uppercase tracking-wider text-[11px] mb-1">
                    Next Meeting Talking Points
                  </h4>
                  <ul className="space-y-1 text-slate-700">
                    {currentReport.nextMeetingTalkingPoints.map((t, idx) => (
                      <li key={idx}>• {t}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
                  <h4 className="font-bold text-[#FF6200] uppercase tracking-wider text-[11px] mb-1">
                    Recommended PACK Win Themes
                  </h4>
                  <ul className="space-y-1 text-slate-800 font-medium">
                    {currentReport.winThemes.map((w, idx) => (
                      <li key={idx}>• {w}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Log Meeting Modal */}
      {logModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F2137]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="log-meeting-title"
        >
          <form
            onSubmit={handleCreateInteraction}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#0F2137] text-white flex items-center justify-between">
              <h2 id="log-meeting-title" className="text-sm font-bold">
                Log Client Meeting &amp; Takeaways
              </h2>
              <button
                type="button"
                onClick={() => setLogModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="int-agency-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Client / Agency *
                  </label>
                  <input
                    id="int-agency-input"
                    type="text"
                    required
                    value={formAgency}
                    onChange={(e) => setFormAgency(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="int-pursuit-select"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Linked Pursuit (Optional)
                  </label>
                  <select
                    id="int-pursuit-select"
                    value={formPursuitId}
                    onChange={(e) => setFormPursuitId(e.target.value)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2137]"
                  >
                    <option value="">General Agency Touchpoint</option>
                    {pursuits.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.rfpNumber} — {p.projectTitle}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="int-date-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Meeting Date
                  </label>
                  <input
                    id="int-date-input"
                    type="date"
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="int-format-select"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Format
                  </label>
                  <select
                    id="int-format-select"
                    value={formFormat}
                    onChange={(e) => setFormFormat(e.target.value as MeetingFormat)}
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2137]"
                  >
                    <option value="In-Person Briefing">In-Person Briefing</option>
                    <option value="Site Walk">Site Walk</option>
                    <option value="Virtual Call">Virtual Call</option>
                    <option value="Conference Catch-up">Conference Catch-up</option>
                    <option value="RFP Debrief">RFP Debrief</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="int-attendees-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Attendees &amp; Roles
                </label>
                <input
                  id="int-attendees-input"
                  type="text"
                  value={formAttendees}
                  onChange={(e) => setFormAttendees(e.target.value)}
                  placeholder="e.g. Jane Doe, P.E. (Capital Programs Manager)"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                />
              </div>

              <div>
                <label
                  htmlFor="int-summary-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Meeting Notes / Discussion Summary *
                </label>
                <textarea
                  id="int-summary-input"
                  rows={3}
                  required
                  value={formSummary}
                  onChange={(e) => setFormSummary(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                />
              </div>

              <div>
                <label
                  htmlFor="int-pain-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Client Pain Points &amp; Decision Priorities
                </label>
                <textarea
                  id="int-pain-input"
                  rows={2}
                  value={formPainPoints}
                  onChange={(e) => setFormPainPoints(e.target.value)}
                  placeholder="What keeps the client up at night or differentiates winning proposals?"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="int-action-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Follow-up Action Items
                  </label>
                  <input
                    id="int-action-input"
                    type="text"
                    value={formActionItems}
                    onChange={(e) => setFormActionItems(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="int-next-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Next Touchpoint Date
                  </label>
                  <input
                    id="int-next-input"
                    type="date"
                    value={formNextTouchpoint}
                    onChange={(e) => setFormNextTouchpoint(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLogModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white"
                >
                  Save Meeting Log
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
