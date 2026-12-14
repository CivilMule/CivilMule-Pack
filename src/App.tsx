import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PackHeader } from './components/pack/PackHeader';
import { PackSidebar } from './components/pack/PackSidebar';
import { PursuitPipelineView } from './components/pack/PursuitPipelineView';
import { CalendarEventsView } from './components/pack/CalendarEventsView';
import { ClientInteractionsView } from './components/pack/ClientInteractionsView';
import { ScoutImportModal } from './components/pack/ScoutImportModal';
import { PackageBuilderWorkspace } from './components/PackageBuilderWorkspace';
import {
  INITIAL_CLIENT_INTERACTIONS,
  INITIAL_INDUSTRY_EVENTS,
  INITIAL_PURSUITS,
  SCOUT_QUEUE,
} from './data/packSeedData';
import { createStarterDocument } from './data/starterDocument';
import type {
  CalendarEventItem,
  ClientInsightReport,
  ClientInteraction,
  PackWorkspaceTab,
  PursuitRecord,
  ScoutOpportunity,
} from './types/pack';
import type { RfpDocument } from './types/rfp';
import {
  applyPursuitContextToDocument,
  createPursuitFromScout,
  mergePursuitDeadlinesIntoEvents,
} from './utils/packOps';
import { validateAndNormalizeDocument } from './utils/documentOps';
import { apiUrl } from './utils/appPaths';
import {
  fetchQueuedScoutPursuits,
  signInToScout,
  signOutFromScout,
  subscribeScoutAuth,
} from './services/scoutFirebase';
import type { User } from 'firebase/auth';

const PACK_STATE_KEY = 'civilmule_pack_workspace_v1';
const PACK_DOCS_KEY = 'civilmule_pack_pursuit_docs_v1';
const LEGACY_BUILDER_KEY = 'civicdraft_rfp_document_v2';

interface PackPersistedState {
  pursuits: PursuitRecord[];
  customEvents: CalendarEventItem[];
  interactions: ClientInteraction[];
  insightCache: Record<string, ClientInsightReport>;
}

function loadPackState(): PackPersistedState {
  try {
    const raw = localStorage.getItem(PACK_STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.pursuits)) {
        return {
          pursuits: parsed.pursuits,
          customEvents: Array.isArray(parsed.customEvents)
            ? parsed.customEvents
            : INITIAL_INDUSTRY_EVENTS,
          interactions: Array.isArray(parsed.interactions)
            ? parsed.interactions
            : INITIAL_CLIENT_INTERACTIONS,
          insightCache:
            parsed.insightCache && typeof parsed.insightCache === 'object'
              ? parsed.insightCache
              : {},
        };
      }
    }
  } catch {
    // Fall back to seed data
  }
  return {
    pursuits: INITIAL_PURSUITS,
    customEvents: INITIAL_INDUSTRY_EVENTS,
    interactions: INITIAL_CLIENT_INTERACTIONS,
    insightCache: {},
  };
}

function loadInitialPursuitDocs(pursuits: PursuitRecord[]): Record<string, RfpDocument> {
  const docs: Record<string, RfpDocument> = {};
  const starter = createStarterDocument();

  // Preserve any pre-existing builder document for the primary starter pursuit
  try {
    const legacyRaw = localStorage.getItem(LEGACY_BUILDER_KEY);
    if (legacyRaw) {
      const validatedLegacy = validateAndNormalizeDocument(
        JSON.parse(legacyRaw),
        starter
      );
      if (validatedLegacy && pursuits[0]) {
        docs[pursuits[0].id] = validatedLegacy;
      }
    }
  } catch {
    // ignore
  }

  try {
    const raw = localStorage.getItem(PACK_DOCS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        for (const [pId, docCandidate] of Object.entries(parsed)) {
          const valid = validateAndNormalizeDocument(docCandidate, starter);
          if (valid) docs[pId] = valid;
        }
      }
    }
  } catch {
    // ignore
  }

  if (pursuits[0] && !docs[pursuits[0].id]) {
    docs[pursuits[0].id] = starter;
  }

  return docs;
}

export function App() {
  const [packState, setPackState] = useState<PackPersistedState>(loadPackState);
  const [pursuitDocs, setPursuitDocs] = useState<Record<string, RfpDocument>>(() =>
    loadInitialPursuitDocs(loadPackState().pursuits)
  );

  const [activeTab, setActiveTab] = useState<PackWorkspaceTab>('pipeline');
  const [selectedPursuitId, setSelectedPursuitId] = useState<string | null>(
    () => loadPackState().pursuits[0]?.id ?? null
  );
  const [builderPursuitId, setBuilderPursuitId] = useState<string>(
    () => loadPackState().pursuits[0]?.id ?? 'pursuit-portland-culvert'
  );
  const [scoutModalOpen, setScoutModalOpen] = useState(false);
  const [scoutModalMode, setScoutModalMode] = useState<'queue' | 'json' | 'manual'>('queue');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [scoutUser, setScoutUser] = useState<User | null>(null);
  const [firestorePursuits, setFirestorePursuits] = useState<ScoutOpportunity[]>([]);
  const [webhookPursuits, setWebhookPursuits] = useState<ScoutOpportunity[]>([]);
  const [scoutLoading, setScoutLoading] = useState(false);
  const [scoutSyncError, setScoutSyncError] = useState<string | null>(null);
  const [scoutUnauthorizedDomain, setScoutUnauthorizedDomain] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(PACK_STATE_KEY, JSON.stringify(packState));
    } catch {
      // ignore storage quota errors
    }
  }, [packState]);

  useEffect(() => {
    try {
      localStorage.setItem(PACK_DOCS_KEY, JSON.stringify(pursuitDocs));
    } catch {
      // ignore storage quota errors
    }
  }, [pursuitDocs]);

  const refreshWebhookInbox = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/pursuits'));
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.pursuits)) {
        setWebhookPursuits(data.pursuits as ScoutOpportunity[]);
      }
    } catch {
      // ignore offline webhook poll errors
    }
  }, []);

  const refreshFirestoreQueue = useCallback(async (uid?: string) => {
    const activeUid = uid ?? scoutUser?.uid;
    if (!activeUid) {
      setFirestorePursuits([]);
      return;
    }
    setScoutLoading(true);
    setScoutSyncError(null);
    try {
      const items = await fetchQueuedScoutPursuits(activeUid);
      setFirestorePursuits(items);
    } catch (err: unknown) {
      let msg = err instanceof Error ? err.message : 'Unable to read Scout packPursuits.';
      try {
        const parsed = JSON.parse(msg);
        if (parsed?.error) msg = parsed.error;
      } catch {
        // already readable
      }
      setScoutSyncError(msg);
    } finally {
      setScoutLoading(false);
    }
  }, [scoutUser?.uid]);

  const refreshAllScoutSources = useCallback(async () => {
    setScoutLoading(true);
    await Promise.all([refreshWebhookInbox(), refreshFirestoreQueue()]);
    setScoutLoading(false);
  }, [refreshWebhookInbox, refreshFirestoreQueue]);

  useEffect(() => {
    const unsub = subscribeScoutAuth((user) => {
      setScoutUser(user);
      if (user) {
        setScoutUnauthorizedDomain(false);
        void refreshFirestoreQueue(user.uid);
      } else {
        setFirestorePursuits([]);
      }
    });
    void refreshWebhookInbox();
    return unsub;
  }, [refreshWebhookInbox, refreshFirestoreQueue]);

  useEffect(() => {
    if (scoutModalOpen) {
      void refreshAllScoutSources();
    }
  }, [scoutModalOpen, refreshAllScoutSources]);

  const handleConnectScoutAuth = useCallback(async () => {
    setScoutSyncError(null);
    const result = await signInToScout();
    if (!result.ok) {
      if (result.unauthorizedDomain) {
        setScoutUnauthorizedDomain(true);
      }
      setScoutSyncError(result.message || 'Unable to sign in to Scout.');
      return;
    }
    setScoutUnauthorizedDomain(false);
    if (result.user) {
      setScoutUser(result.user);
      await refreshFirestoreQueue(result.user.uid);
    }
  }, [refreshFirestoreQueue]);

  const handleDisconnectScoutAuth = useCallback(async () => {
    await signOutFromScout();
    setScoutUser(null);
    setFirestorePursuits([]);
    setScoutSyncError(null);
  }, []);

  const combinedScoutFeed = useMemo(() => {
    const seen = new Set<string>();
    const merged: ScoutOpportunity[] = [];
    for (const item of [
      ...firestorePursuits,
      ...webhookPursuits,
      ...SCOUT_QUEUE.map((s) => ({ ...s, origin: 'sample' as const })),
    ]) {
      if (seen.has(item.rfpNumber)) continue;
      seen.add(item.rfpNumber);
      merged.push(item);
    }
    return merged;
  }, [firestorePursuits, webhookPursuits]);

  const activePursuit = useMemo(
    () =>
      packState.pursuits.find((p) => p.id === selectedPursuitId) ||
      packState.pursuits[0] ||
      null,
    [packState.pursuits, selectedPursuitId]
  );

  const calendarCount = useMemo(
    () => mergePursuitDeadlinesIntoEvents(packState.pursuits, packState.customEvents).length,
    [packState.pursuits, packState.customEvents]
  );

  const getOrCreateDocForPursuit = useCallback(
    (pursuitId: string): RfpDocument => {
      if (pursuitDocs[pursuitId]) return pursuitDocs[pursuitId];
      const target = packState.pursuits.find((p) => p.id === pursuitId);
      const starter = createStarterDocument();
      if (!target) return starter;
      return applyPursuitContextToDocument(starter, target);
    },
    [pursuitDocs, packState.pursuits]
  );

  const handleOpenBuilderForPursuit = useCallback(
    (pursuitId: string) => {
      setPursuitDocs((prev) => {
        if (prev[pursuitId]) return prev;
        const target = packState.pursuits.find((p) => p.id === pursuitId);
        const starter = createStarterDocument();
        return {
          ...prev,
          [pursuitId]: target
            ? applyPursuitContextToDocument(starter, target)
            : starter,
        };
      });
      setSelectedPursuitId(pursuitId);
      setBuilderPursuitId(pursuitId);
      setActiveTab('builder');
    },
    [packState.pursuits]
  );

  const handleSaveBuilderDoc = useCallback((pursuitId: string, nextDoc: RfpDocument) => {
    setPursuitDocs((prev) => ({
      ...prev,
      [pursuitId]: nextDoc,
    }));

    // Keep linked Pursuit metadata synced when user edits RFP Context in Package Builder
    setPackState((prev) => ({
      ...prev,
      pursuits: prev.pursuits.map((p) =>
        p.id === pursuitId
          ? {
              ...p,
              projectTitle: nextDoc.rfpContext.projectTitle,
              clientAgency: nextDoc.rfpContext.clientAgency,
              rfpNumber: nextDoc.rfpContext.rfpNumber,
              dueDate: nextDoc.rfpContext.dueDate,
              scopeSummary: nextDoc.rfpContext.scopeSummary,
              keyRequirements: nextDoc.rfpContext.keyRequirements,
              firmName: nextDoc.rfpContext.firmName,
              localOffice: nextDoc.rfpContext.localOffice,
              firmStrengths: nextDoc.rfpContext.firmStrengths,
              updatedAt: nextDoc.updatedAt,
            }
          : p
      ),
    }));
  }, []);

  const handleImportScoutOpportunity = (
    opp: ScoutOpportunity,
    openBuilderImmediately: boolean
  ) => {
    const newPursuit = createPursuitFromScout(opp);
    const initializedDoc = applyPursuitContextToDocument(
      createStarterDocument(),
      newPursuit
    );

    setPackState((prev) => ({
      ...prev,
      pursuits: [newPursuit, ...prev.pursuits],
    }));
    setPursuitDocs((prev) => ({
      ...prev,
      [newPursuit.id]: initializedDoc,
    }));
    setSelectedPursuitId(newPursuit.id);

    if (openBuilderImmediately) {
      setBuilderPursuitId(newPursuit.id);
      setActiveTab('builder');
    } else {
      setActiveTab('pipeline');
    }
  };

  const handleCreateManualPursuit = (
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
  ) => {
    const newPursuit: PursuitRecord = {
      ...createPursuitFromScout({
        id: `manual-${Date.now()}`,
        ...data,
        scoutFitScore: 100,
        location: 'Regional',
        scoutSignals: ['Created directly inside PACK'],
      }),
      source: 'Manual',
      notes: 'Created directly inside CivilMule PACK.',
    };
    const initializedDoc = applyPursuitContextToDocument(
      createStarterDocument(),
      newPursuit
    );

    setPackState((prev) => ({
      ...prev,
      pursuits: [newPursuit, ...prev.pursuits],
    }));
    setPursuitDocs((prev) => ({
      ...prev,
      [newPursuit.id]: initializedDoc,
    }));
    setSelectedPursuitId(newPursuit.id);

    if (openBuilderImmediately) {
      setBuilderPursuitId(newPursuit.id);
      setActiveTab('builder');
    } else {
      setActiveTab('pipeline');
    }
  };

  const handleUpdatePursuit = (id: string, patch: Partial<PursuitRecord>) => {
    setPackState((prev) => ({
      ...prev,
      pursuits: prev.pursuits.map((p) =>
        p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p
      ),
    }));
  };

  const handleDeletePursuit = (id: string) => {
    setPackState((prev) => {
      const remaining = prev.pursuits.filter((p) => p.id !== id);
      if (selectedPursuitId === id) {
        setSelectedPursuitId(remaining[0]?.id ?? null);
      }
      return {
        ...prev,
        pursuits: remaining,
      };
    });
  };

  const handleAddEvent = (event: Omit<CalendarEventItem, 'id'>) => {
    const created: CalendarEventItem = {
      ...event,
      id: `evt-${Date.now().toString(36)}`,
    };
    setPackState((prev) => ({
      ...prev,
      customEvents: [...prev.customEvents, created],
    }));
  };

  const handleDeleteEvent = (id: string) => {
    setPackState((prev) => ({
      ...prev,
      customEvents: prev.customEvents.filter((e) => e.id !== id),
    }));
  };

  const handleAddInteraction = (entry: Omit<ClientInteraction, 'id'>) => {
    const created: ClientInteraction = {
      ...entry,
      id: `int-${Date.now().toString(36)}`,
    };
    setPackState((prev) => ({
      ...prev,
      interactions: [created, ...prev.interactions],
    }));
  };

  const handleDeleteInteraction = (id: string) => {
    setPackState((prev) => ({
      ...prev,
      interactions: prev.interactions.filter((i) => i.id !== id),
    }));
  };

  const handleSaveInsightReport = (agency: string, report: ClientInsightReport) => {
    setPackState((prev) => ({
      ...prev,
      insightCache: {
        ...prev.insightCache,
        [agency]: report,
      },
    }));
  };

  const openScoutIntake = (mode: 'queue' | 'manual' = 'queue') => {
    setScoutModalMode(mode);
    setScoutModalOpen(true);
  };

  // When inside Package Builder, render the full untouched 3-pane RFP Builder with a clean "← PACK" return button
  if (activeTab === 'builder') {
    const activeDoc = getOrCreateDocForPursuit(builderPursuitId);
    return (
      <PackageBuilderWorkspace
        key={builderPursuitId}
        pursuitId={builderPursuitId}
        initialDoc={activeDoc}
        onSaveDoc={handleSaveBuilderDoc}
        onBackToPack={() => setActiveTab('pipeline')}
      />
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F8FAFC] text-[#1E293B]">
      <PackSidebar
        activeTab={activeTab}
        pursuitCount={packState.pursuits.length}
        upcomingCount={calendarCount}
        interactionCount={packState.interactions.length}
        activePursuit={activePursuit}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onSelectTab={(tab) => {
          if (tab === 'builder') {
            const targetId =
              selectedPursuitId ||
              packState.pursuits[0]?.id ||
              'pursuit-portland-culvert';
            handleOpenBuilderForPursuit(targetId);
          } else {
            setActiveTab(tab);
          }
        }}
        onOpenScoutImport={() => openScoutIntake('queue')}
        onOpenManualPursuit={() => openScoutIntake('manual')}
        onOpenBuilderForPursuit={handleOpenBuilderForPursuit}
      />

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <PackHeader
          activeTab={activeTab}
          activePursuit={activePursuit}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenScoutImport={() => openScoutIntake('queue')}
        />

        {activeTab === 'pipeline' && (
          <PursuitPipelineView
            pursuits={packState.pursuits}
            selectedPursuitId={selectedPursuitId}
            onSelectPursuit={setSelectedPursuitId}
            onUpdatePursuit={handleUpdatePursuit}
            onDeletePursuit={handleDeletePursuit}
            onOpenBuilderForPursuit={handleOpenBuilderForPursuit}
            onOpenScoutImport={() => openScoutIntake('queue')}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarEventsView
            pursuits={packState.pursuits}
            customEvents={packState.customEvents}
            onAddEvent={handleAddEvent}
            onDeleteEvent={handleDeleteEvent}
            onOpenBuilderForPursuit={handleOpenBuilderForPursuit}
            onSelectPursuitAndView={(pursuitId) => {
              setSelectedPursuitId(pursuitId);
              setActiveTab('pipeline');
            }}
          />
        )}

        {activeTab === 'interactions' && (
          <ClientInteractionsView
            interactions={packState.interactions}
            pursuits={packState.pursuits}
            insightCache={packState.insightCache}
            onAddInteraction={handleAddInteraction}
            onDeleteInteraction={handleDeleteInteraction}
            onSaveInsightReport={handleSaveInsightReport}
          />
        )}
      </div>

      <ScoutImportModal
        open={scoutModalOpen}
        initialMode={scoutModalMode}
        scoutQueue={combinedScoutFeed}
        existingRfpNumbers={packState.pursuits.map((p) => p.rfpNumber)}
        scoutUserEmail={scoutUser?.email || scoutUser?.uid || null}
        firestoreCount={firestorePursuits.length}
        webhookCount={webhookPursuits.length}
        scoutLoading={scoutLoading}
        scoutError={scoutSyncError}
        scoutUnauthorizedDomain={scoutUnauthorizedDomain}
        onConnectScout={handleConnectScoutAuth}
        onDisconnectScout={handleDisconnectScoutAuth}
        onRefreshScout={refreshAllScoutSources}
        onClose={() => setScoutModalOpen(false)}
        onImportOpportunity={handleImportScoutOpportunity}
        onCreateManualPursuit={handleCreateManualPursuit}
      />
    </div>
  );
}

export default App;
