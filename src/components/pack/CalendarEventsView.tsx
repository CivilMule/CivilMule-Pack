import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CalendarEventCategory,
  CalendarEventItem,
  PursuitRecord,
} from '../../types/pack';
import {
  getMonthGridDays,
  mergePursuitDeadlinesIntoEvents,
} from '../../utils/packOps';

interface CalendarEventsViewProps {
  pursuits: PursuitRecord[];
  customEvents: CalendarEventItem[];
  onAddEvent: (event: Omit<CalendarEventItem, 'id'>) => void;
  onDeleteEvent: (id: string) => void;
  onOpenBuilderForPursuit: (pursuitId: string) => void;
  onSelectPursuitAndView: (pursuitId: string) => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const CATEGORY_META: Record<
  CalendarEventCategory,
  { label: string; dotClass: string; badgeClass: string }
> = {
  'rfp-due': {
    label: 'RFP Due Date',
    dotClass: 'bg-[#FF6200]',
    badgeClass: 'bg-[#FF6200]/10 text-[#C2410C] border-[#FF6200]/30',
  },
  conference: {
    label: 'Industry Conference',
    dotClass: 'bg-[#0F2137]',
    badgeClass: 'bg-[#0F2137]/10 text-[#0F2137] border-[#0F2137]/25',
  },
  networking: {
    label: 'Industry Event',
    dotClass: 'bg-[#4A5568]',
    badgeClass: 'bg-slate-100 text-[#4A5568] border-slate-300',
  },
  'pre-bid': {
    label: 'Pre-Bid / Site Walk',
    dotClass: 'bg-[#F59E0B]',
    badgeClass: 'bg-[#F59E0B]/15 text-[#B45309] border-[#F59E0B]/40',
  },
  milestone: {
    label: 'Internal QA Milestone',
    dotClass: 'bg-[#1D6FA5]',
    badgeClass: 'bg-sky-50 text-[#0F2744] border-sky-200',
  },
};

export const CalendarEventsView: React.FC<CalendarEventsViewProps> = ({
  pursuits,
  customEvents,
  onAddEvent,
  onDeleteEvent,
  onOpenBuilderForPursuit,
  onSelectPursuitAndView,
}) => {
  // Default to December 2026 to match active pursuit deadlines & winter events
  const [year, setYear] = useState(2026);
  const [monthIndex, setMonthIndex] = useState(11);
  const [selectedDateIso, setSelectedDateIso] = useState('2026-12-18');
  const [filterCat, setFilterCat] = useState<'all' | 'rfp-due' | 'industry'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  // Add event form
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDate, setEvtDate] = useState('2026-12-22');
  const [evtCategory, setEvtCategory] = useState<CalendarEventCategory>('conference');
  const [evtLocation, setEvtLocation] = useState('');
  const [evtOrg, setEvtOrg] = useState('');
  const [evtNotes, setEvtNotes] = useState('');

  const allEvents = useMemo(
    () => mergePursuitDeadlinesIntoEvents(pursuits, customEvents),
    [pursuits, customEvents]
  );

  const filteredEvents = useMemo(() => {
    return allEvents.filter((ev) => {
      if (filterCat === 'rfp-due') return ev.category === 'rfp-due';
      if (filterCat === 'industry') {
        return ev.category === 'conference' || ev.category === 'networking';
      }
      return true;
    });
  }, [allEvents, filterCat]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const ev of filteredEvents) {
      const list = map.get(ev.date) || [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [filteredEvents]);

  const gridCells = useMemo(
    () => getMonthGridDays(year, monthIndex),
    [year, monthIndex]
  );

  const selectedDayEvents = eventsByDate.get(selectedDateIso) || [];

  const upcomingEvents = useMemo(() => {
    return filteredEvents.slice(0, 10);
  }, [filteredEvents]);

  const stepMonth = (delta: number) => {
    let nextM = monthIndex + delta;
    let nextY = year;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setMonthIndex(nextM);
    setYear(nextY);
  };

  const handleSaveNewEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim() || !evtDate) return;
    onAddEvent({
      title: evtTitle.trim(),
      date: evtDate,
      category: evtCategory,
      location: evtLocation.trim() || 'TBD',
      organization: evtOrg.trim() || 'Industry Association',
      notes: evtNotes.trim(),
    });
    setSelectedDateIso(evtDate);
    setEvtTitle('');
    setEvtLocation('');
    setEvtOrg('');
    setEvtNotes('');
    setModalOpen(false);
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#F8FAFC] p-5">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Top Calendar Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => stepMonth(-1)}
                className="p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-sm font-bold text-[#0F2137] min-w-[148px] text-center">
                {MONTH_NAMES[monthIndex]} {year}
              </span>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => stepMonth(1)}
                className="p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setYear(2026);
                setMonthIndex(11);
                setSelectedDateIso('2026-12-09');
              }}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Today (Dec 2026)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-300 overflow-hidden bg-white">
              {(
                [
                  { id: 'all', label: 'All Schedule' },
                  { id: 'rfp-due', label: 'RFP Due Dates' },
                  { id: 'industry', label: 'Conferences & Events' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterCat(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filterCat === tab.id
                      ? 'bg-[#0F2137] text-white'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setEvtDate(selectedDateIso);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white transition-colors"
            >
              <CalendarPlus className="w-3.5 h-3.5" />
              Add Event / Conference
            </button>
          </div>
        </div>

        {/* Grid + Day Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Month Grid */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-2 text-center text-[11px] font-bold uppercase tracking-wider text-[#4A5568]"
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7">
              {gridCells.map((cell) => {
                const dayEvents = eventsByDate.get(cell.dateIso) || [];
                const isSelected = selectedDateIso === cell.dateIso;
                const isToday = cell.dateIso === '2026-12-09';

                return (
                  <button
                    key={cell.dateIso}
                    type="button"
                    onClick={() => setSelectedDateIso(cell.dateIso)}
                    className={`min-h-[96px] p-1.5 border-b border-r border-slate-200 text-left flex flex-col gap-1 transition-colors ${
                      !cell.inCurrentMonth ? 'bg-slate-50/70 text-slate-400' : 'bg-white'
                    } ${
                      isSelected
                        ? 'ring-2 ring-inset ring-[#0F2137] bg-[#0F2137]/[0.02]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs font-mono-tabular font-semibold px-1.5 py-0.5 rounded-md ${
                          isToday
                            ? 'bg-[#FF6200] text-white'
                            : cell.inCurrentMonth
                              ? 'text-[#1E293B]'
                              : 'text-slate-400'
                        }`}
                      >
                        {cell.dayNumber}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="text-[10px] font-mono-tabular text-slate-400">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 w-full">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-[10px] leading-tight font-semibold px-1.5 py-1 rounded-md border truncate ${
                            CATEGORY_META[ev.category].badgeClass
                          }`}
                          title={ev.title}
                        >
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <div className="text-[10px] font-mono-tabular text-slate-500 pl-1">
                          +{dayEvents.length - 2} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Day Inspector & Upcoming Schedule */}
          <div className="lg:col-span-4 space-y-4">
            {/* Selected Date Card */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-4 py-3 bg-[#0F2137] text-white flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-mono-tabular text-slate-300 uppercase">
                    Selected Date
                  </div>
                  <div className="text-sm font-bold font-mono-tabular">
                    {selectedDateIso}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEvtDate(selectedDateIso);
                    setModalOpen(true);
                  }}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white"
                >
                  + Event
                </button>
              </div>

              <div className="p-4 space-y-3">
                {selectedDayEvents.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">
                    No RFP deadlines or industry events scheduled on {selectedDateIso}.
                  </p>
                ) : (
                  selectedDayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="p-3 rounded-lg border border-slate-200 bg-[#F8FAFC] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md border ${
                            CATEGORY_META[ev.category].badgeClass
                          }`}
                        >
                          {CATEGORY_META[ev.category].label}
                        </span>

                        {!ev.derivedFromPursuit && (
                          <button
                            type="button"
                            aria-label="Delete event"
                            onClick={() => onDeleteEvent(ev.id)}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="text-xs font-bold text-[#0F2137]">
                        {ev.title}
                      </div>

                      <div className="text-[11px] text-[#4A5568] flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>
                          {ev.organization} · {ev.location}
                        </span>
                      </div>

                      {ev.notes && (
                        <p className="text-[11px] text-slate-600 leading-snug">
                          {ev.notes}
                        </p>
                      )}

                      {ev.linkedPursuitId && (
                        <div className="pt-1 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectPursuitAndView(ev.linkedPursuitId!)}
                            className="text-[11px] font-semibold text-[#0F2137] hover:underline"
                          >
                            View Pursuit
                          </button>
                          <span className="text-slate-300">·</span>
                          <button
                            type="button"
                            onClick={() => onOpenBuilderForPursuit(ev.linkedPursuitId!)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6200] hover:underline"
                          >
                            Open Builder
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Upcoming Agenda */}
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#4A5568] mb-3">
                Upcoming Deadlines &amp; Conferences
              </h3>
              <div className="space-y-2">
                {upcomingEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      const [yStr, mStr] = ev.date.split('-');
                      const yNum = Number(yStr);
                      const mNum = Number(mStr) - 1;
                      if (!Number.isNaN(yNum) && !Number.isNaN(mNum)) {
                        setYear(yNum);
                        setMonthIndex(mNum);
                      }
                      setSelectedDateIso(ev.date);
                    }}
                    className="w-full text-left flex items-start gap-2.5 p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors"
                  >
                    <span
                      className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                        CATEGORY_META[ev.category].dotClass
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#1E293B] truncate">
                        {ev.title}
                      </div>
                      <div className="text-[11px] font-mono-tabular text-slate-500">
                        {ev.date} · {ev.organization}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Event Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F2137]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-event-title"
        >
          <form
            onSubmit={handleSaveNewEvent}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden"
          >
            <div className="px-5 py-3.5 bg-[#0F2137] text-white flex items-center justify-between">
              <h2 id="add-event-title" className="text-sm font-bold">
                Add Industry Event or Milestone
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div>
                <label
                  htmlFor="evt-title-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Event / Conference Title *
                </label>
                <input
                  id="evt-title-input"
                  type="text"
                  required
                  value={evtTitle}
                  onChange={(e) => setEvtTitle(e.target.value)}
                  placeholder="e.g. ACEC Stormwater Infrastructure Summit"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="evt-date-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Date *
                  </label>
                  <input
                    id="evt-date-input"
                    type="date"
                    required
                    value={evtDate}
                    onChange={(e) => setEvtDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono-tabular border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="evt-cat-select"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Category
                  </label>
                  <select
                    id="evt-cat-select"
                    value={evtCategory}
                    onChange={(e) =>
                      setEvtCategory(e.target.value as CalendarEventCategory)
                    }
                    className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2137]"
                  >
                    <option value="conference">Industry Conference</option>
                    <option value="networking">Industry Event / Forum</option>
                    <option value="pre-bid">Pre-Bid / Site Walk</option>
                    <option value="milestone">Internal QA Milestone</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="evt-org-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Host Organization
                  </label>
                  <input
                    id="evt-org-input"
                    type="text"
                    value={evtOrg}
                    onChange={(e) => setEvtOrg(e.target.value)}
                    placeholder="APWA / ASCE / Agency"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="evt-loc-input"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Location
                  </label>
                  <input
                    id="evt-loc-input"
                    type="text"
                    value={evtLocation}
                    onChange={(e) => setEvtLocation(e.target.value)}
                    placeholder="City or Virtual"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="evt-notes-input"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Notes &amp; Attendees
                </label>
                <textarea
                  id="evt-notes-input"
                  rows={2}
                  value={evtNotes}
                  onChange={(e) => setEvtNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2137]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-[#FF6200] hover:bg-[#E55800] text-white"
                >
                  Save to Calendar
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
