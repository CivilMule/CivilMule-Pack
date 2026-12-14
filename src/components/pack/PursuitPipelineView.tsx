import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckSquare,
  Compass,
  Plus,
  Search,
  Square,
  Trash2,
  User,
} from 'lucide-react';
import type { PursuitRecord, RfpStage } from '../../types/pack';
import {
  RFP_STAGES,
  daysUntilDate,
  parseEstimatedFeeDollars,
} from '../../utils/packOps';

interface PursuitPipelineViewProps {
  pursuits: PursuitRecord[];
  selectedPursuitId: string | null;
  onSelectPursuit: (id: string) => void;
  onUpdatePursuit: (id: string, patch: Partial<PursuitRecord>) => void;
  onDeletePursuit: (id: string) => void;
  onOpenBuilderForPursuit: (pursuitId: string) => void;
  onOpenScoutImport: () => void;
}

export const PursuitPipelineView: React.FC<PursuitPipelineViewProps> = ({
  pursuits,
  selectedPursuitId,
  onSelectPursuit,
  onUpdatePursuit,
  onDeletePursuit,
  onOpenBuilderForPursuit,
  onOpenScoutImport,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<RfpStage | 'all'>('all');
  const [newChecklistLabel, setNewChecklistLabel] = useState('');

  const filteredPursuits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pursuits.filter((p) => {
      if (stageFilter !== 'all' && p.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        p.projectTitle.toLowerCase().includes(q) ||
        p.clientAgency.toLowerCase().includes(q) ||
        p.rfpNumber.toLowerCase().includes(q) ||
        p.leadName.toLowerCase().includes(q)
      );
    });
  }, [pursuits, searchQuery, stageFilter]);

  const activePursuit =
    pursuits.find((p) => p.id === selectedPursuitId) ||
    filteredPursuits[0] ||
    null;

  const stats = useMemo(() => {
    const dueSoon = pursuits.filter((p) => {
      if (p.stage === 'submitted') return false;
      const days = daysUntilDate(p.dueDate);
      return days !== null && days >= 0 && days <= 14;
    }).length;
    const inQa = pursuits.filter((p) => p.stage === 'qa-review').length;
    const totalFee = pursuits.reduce(
      (sum, p) => sum + parseEstimatedFeeDollars(p.estimatedFee),
      0
    );
    return {
      total: pursuits.length,
      dueSoon,
      inQa,
      totalFeeLabel:
        totalFee >= 1_000_000
          ? `$${(totalFee / 1_000_000).toFixed(2)}M`
          : `$${Math.round(totalFee / 1000)}K`,
    };
  }, [pursuits]);

  const toggleChecklist = (pursuit: PursuitRecord, itemId: string) => {
    onUpdatePursuit(pursuit.id, {
      checklist: pursuit.checklist.map((item) =>
        item.id === itemId ? { ...item, done: !item.done } : item
      ),
    });
  };

  const addChecklistTask = (pursuit: PursuitRecord) => {
    const trimmed = newChecklistLabel.trim();
    if (!trimmed) return;
    onUpdatePursuit(pursuit.id, {
      checklist: [
        ...pursuit.checklist,
        { id: `chk-${Date.now()}`, label: trimmed, done: false },
      ],
    });
    setNewChecklistLabel('');
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#F8FAFC] p-5">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
              Active Pursuits
            </div>
            <div className="text-2xl font-extrabold font-mono-tabular text-[#0F2137] mt-1">
              {stats.total}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
              Due Within 14 Days
            </div>
            <div
              className={`text-2xl font-extrabold font-mono-tabular mt-1 ${
                stats.dueSoon > 0 ? 'text-[#F59E0B]' : 'text-[#0F2137]'
              }`}
            >
              {stats.dueSoon}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
              In Technical QA/QC
            </div>
            <div className="text-2xl font-extrabold font-mono-tabular text-[#0F2137] mt-1">
              {stats.inQa}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">
              Tracked Pipeline Fee
            </div>
            <div className="text-2xl font-extrabold font-mono-tabular text-[#FF6200] mt-1">
              {stats.totalFeeLabel}
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter pursuits by RFP #, project title, client, or lead..."
              className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                stageFilter === 'all'
                  ? 'bg-[#0F2137] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All ({pursuits.length})
            </button>
            {RFP_STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStageFilter(st.id)}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  stageFilter === st.id
                    ? 'bg-[#0F2137] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {st.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Main 2-Pane Pipeline + Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Pursuits List */}
          <div className="lg:col-span-7 space-y-2.5">
            {filteredPursuits.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-slate-700">
                  No pursuits match this filter.
                </p>
                <button
                  type="button"
                  onClick={onOpenScoutImport}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg bg-[#FF6200] text-white hover:bg-[#E55800]"
                >
                  <Compass className="w-3.5 h-3.5" />
                  Import Opportunity from SCOUT
                </button>
              </div>
            ) : (
              filteredPursuits.map((p) => {
                const isSelected = activePursuit?.id === p.id;
                const stageIndex = RFP_STAGES.findIndex((s) => s.id === p.stage);
                const daysLeft = daysUntilDate(p.dueDate);
                const doneCount = p.checklist.filter((c) => c.done).length;

                return (
                  <div
                    key={p.id}
                    onClick={() => onSelectPursuit(p.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectPursuit(p.id);
                      }
                    }}
                      className={`bg-white rounded-xl border p-4 cursor-pointer transition-colors ${
                      isSelected
                        ? 'border-[#0F2137] ring-1 ring-[#0F2137]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-tabular">
                          <span className="font-semibold text-[#0F2137]">
                            {p.rfpNumber}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-[#4A5568] font-sans font-semibold">
                            {p.source === 'SCOUT'
                              ? `SCOUT (${p.scoutFitScore}% Fit)`
                              : 'Manual RFP'}
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="font-semibold text-slate-700">
                            {p.estimatedFee}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-[#1E293B] mt-1 leading-snug">
                          {p.projectTitle}
                        </h3>
                        <div className="text-xs text-[#4A5568] mt-0.5">
                          {p.clientAgency}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenBuilderForPursuit(p.id);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg bg-[#0F2137] hover:bg-[#193354] text-white shrink-0 transition-colors"
                      >
                        Build RFP
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* 5-Stage Mini Progress Bar */}
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                      <div className="flex-1 flex items-center gap-1">
                        {RFP_STAGES.map((st, idx) => (
                          <div
                            key={st.id}
                            title={st.label}
                            className={`h-1.5 flex-1 rounded-full ${
                              idx <= stageIndex ? 'bg-[#FF6200]' : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-3 text-[11px] font-mono-tabular shrink-0">
                        <span className="text-slate-600">
                          {RFP_STAGES[stageIndex]?.shortLabel}
                        </span>
                        <span className="text-slate-400">
                          {doneCount}/{p.checklist.length} tasks
                        </span>
                        <span
                          className={`font-semibold ${
                            daysLeft !== null && daysLeft <= 3
                              ? 'text-[#DC2626]'
                              : daysLeft !== null && daysLeft <= 14
                                ? 'text-[#D97706]'
                                : 'text-slate-600'
                          }`}
                        >
                          Due {p.dueDate}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right: Active Pursuit Tracker & Stepper */}
          <div className="lg:col-span-5">
            {activePursuit ? (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 bg-[#0F2137] text-white flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-tabular text-slate-300">
                      {activePursuit.rfpNumber} · {activePursuit.clientAgency}
                    </div>
                    <h2 className="text-base font-bold leading-snug mt-0.5">
                      {activePursuit.projectTitle}
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-label="Delete pursuit"
                    onClick={() => onDeletePursuit(activePursuit.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-red-300 hover:bg-white/10"
                    title="Remove pursuit from tracker"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  {/* Metadata Grid */}
                  <div className="grid grid-cols-2 gap-3 text-xs pb-3 border-b border-slate-200">
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        Submission Deadline
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular font-semibold text-slate-800 mt-0.5">
                        <Calendar className="w-3.5 h-3.5 text-[#FF6200]" />
                        {activePursuit.dueDate}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        Proposal Lead
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800 mt-0.5">
                        <User className="w-3.5 h-3.5 text-[#4A5568]" />
                        {activePursuit.leadName}
                      </span>
                    </div>
                  </div>

                  {/* Interactive 5-Stage RFP Process Stepper */}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-2">
                      RFP Process Stage
                    </div>
                    <div className="space-y-1">
                      {RFP_STAGES.map((st, idx) => {
                        const currentIdx = RFP_STAGES.findIndex(
                          (s) => s.id === activePursuit.stage
                        );
                        const isCurrent = st.id === activePursuit.stage;
                        const isComplete = idx < currentIdx;

                        return (
                          <button
                            key={st.id}
                            type="button"
                            onClick={() =>
                              onUpdatePursuit(activePursuit.id, { stage: st.id })
                            }
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-left text-xs transition-colors ${
                              isCurrent
                                ? 'border-[#FF6200] bg-[#FF6200]/[0.06] font-bold text-[#0F2137]'
                                : isComplete
                                  ? 'border-slate-200 bg-slate-50 text-slate-700 font-medium'
                                  : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span
                                className={`w-5 h-5 rounded-md text-[11px] font-mono-tabular font-bold inline-flex items-center justify-center ${
                                  isCurrent
                                    ? 'bg-[#FF6200] text-white'
                                    : isComplete
                                      ? 'bg-[#0F2137] text-white'
                                      : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              {st.label}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#FF6200]">
                                Active
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Deliverable Checklist */}
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-2">
                      Submittal Checklist
                    </div>
                    <div className="space-y-1.5">
                      {activePursuit.checklist.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleChecklist(activePursuit, item.id)}
                          className="w-full flex items-start gap-2 text-left text-xs py-1 hover:bg-slate-50 rounded-lg px-1"
                        >
                          {item.done ? (
                            <CheckSquare className="w-4 h-4 text-[#FF6200] shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <span
                            className={
                              item.done
                                ? 'line-through text-slate-400'
                                : 'text-slate-700 font-medium'
                            }
                          >
                            {item.label}
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-2 flex gap-1.5">
                      <input
                        type="text"
                        value={newChecklistLabel}
                        onChange={(e) => setNewChecklistLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addChecklistTask(activePursuit);
                          }
                        }}
                        placeholder="Add deliverable task..."
                        className="flex-1 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                      />
                      <button
                        type="button"
                        onClick={() => addChecklistTask(activePursuit)}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>

                  {/* Pursuit Notes */}
                  <div>
                    <label
                      htmlFor="pursuit-strategy-notes"
                      className="block text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-1.5"
                    >
                      Pursuit Strategy Notes
                    </label>
                    <textarea
                      id="pursuit-strategy-notes"
                      rows={3}
                      value={activePursuit.notes}
                      onChange={(e) =>
                        onUpdatePursuit(activePursuit.id, { notes: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                    />
                  </div>

                  {/* Primary Handoff Action into Package Builder */}
                  <button
                    type="button"
                    onClick={() => onOpenBuilderForPursuit(activePursuit.id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white transition-colors"
                  >
                    Open in RFP Package Builder
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                Select a pursuit to inspect stages and checklist items.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
