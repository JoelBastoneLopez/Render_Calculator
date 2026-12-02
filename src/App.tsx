import { Calculator, HardDrive, Layers, Timer, Zap } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalculatorChassis } from './components/CalculatorChassis';
import { CostsAndFarmPanel } from './components/CostsAndFarmPanel';
import { LiveTimerPanel } from './components/LiveTimerPanel';
import { QueuePanel } from './components/QueuePanel';
import { StoragePanel } from './components/StoragePanel';
import {
  calculateDeadline,
  calculateDiskUsage,
  calculateElectricity,
  calculateQueueSummary,
  calculateRender,
  createDefaultState,
  formatDuration,
  formatEta,
} from './core/calculations';
import type {
  AppPersistedState,
  CalculatorState,
  CostConfig,
  DeadlineState,
  QueueItem,
  ResolutionKey,
  StorageConfig,
  TimerState,
} from './core/types';
import { getViewMode, isChromeExtension, openExtensionSidePanel } from './platform/env';
import { notifyWebRenderFinished, syncTimerWithPlatform } from './platform/notifications';
import { loadAppState, saveAppState, subscribeStorageChanges } from './platform/storage';
import { playCompletionChime, playKeyClick } from './utils/sound';

type TabKey = 'calc' | 'queue' | 'costs' | 'storage' | 'timer';

export function App() {
  const viewMode = useMemo(() => getViewMode(), []);
  const isExt = useMemo(() => isChromeExtension(), []);

  const [state, setState] = useState<AppPersistedState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activeTab, setActiveTab] = useState<TabKey>(viewMode === 'popup' ? 'calc' : 'queue');
  const [studioTab, setStudioTab] = useState<Exclude<TabKey, 'calc'>>('queue');
  const [isWide, setIsWide] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 860 : false,
  );

  const hydratedRef = useRef(false);

  // Hydrate initial state from chrome.storage / localStorage
  useEffect(() => {
    let active = true;
    void loadAppState().then((loaded) => {
      if (!active) return;
      setState(loaded);
      hydratedRef.current = true;
      setHydrated(true);
    });
    const unsubscribe = subscribeStorageChanges((next) => {
      setState(next);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Persist state on changes
  useEffect(() => {
    if (!hydratedRef.current) return;
    void saveAppState(state);
  }, [state]);

  // Live 1s clock for ETA & Timer countdown
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Responsive check for Studio 2-column layout
  useEffect(() => {
    const onResize = () => setIsWide(window.innerWidth >= 860);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Derived calculations
  const renderResult = useMemo(
    () => calculateRender(state.calculator, nowMs),
    [state.calculator, nowMs],
  );

  const deadlineResult = useMemo(() => {
    if (!state.deadline.enabled) return null;
    const targetMs = Date.parse(state.deadline.targetIso);
    if (!Number.isFinite(targetMs)) return null;
    return calculateDeadline(
      renderResult.totalSeconds,
      renderResult.effectiveFrames,
      renderResult.simulatedTimePerFrameSec,
      state.calculator.machines,
      renderResult.startTimestamp,
      targetMs,
    );
  }, [state.deadline, renderResult, state.calculator.machines]);

  const activeResolution: ResolutionKey = state.calculator.whatIfEnabled
    ? state.calculator.targetResolution
    : state.calculator.baseResolution;

  const queueSummary = useMemo(
    () => calculateQueueSummary(state.queue, nowMs),
    [state.queue, nowMs],
  );

  // Web-mode timer completion watcher
  useEffect(() => {
    if (
      state.timer.status === 'running' &&
      state.timer.endTimestamp &&
      nowMs >= state.timer.endTimestamp
    ) {
      const finished: TimerState = {
        ...state.timer,
        status: 'finished',
        remainingSeconds: 0,
        endTimestamp: null,
      };
      setState((prev) => ({ ...prev, timer: finished }));
      playCompletionChime(state.soundEnabled);
      notifyWebRenderFinished(state.timer.label);
    }
  }, [nowMs, state.timer, state.soundEnabled]);

  const updateCalculator = useCallback((patch: Partial<CalculatorState>) => {
    setState((prev) => ({ ...prev, calculator: { ...prev.calculator, ...patch } }));
  }, []);

  const updateDeadline = useCallback((patch: Partial<DeadlineState>) => {
    setState((prev) => ({ ...prev, deadline: { ...prev.deadline, ...patch } }));
  }, []);

  const updateCost = useCallback((patch: Partial<CostConfig>) => {
    setState((prev) => ({ ...prev, cost: { ...prev.cost, ...patch } }));
  }, []);

  const updateStorage = useCallback((patch: Partial<StorageConfig>) => {
    setState((prev) => ({ ...prev, storage: { ...prev.storage, ...patch } }));
  }, []);

  const handleToggleSound = useCallback(() => {
    setState((prev) => {
      const next = !prev.soundEnabled;
      if (next) playKeyClick(true);
      return { ...prev, soundEnabled: next };
    });
  }, []);

  const handleResetCalc = useCallback(() => {
    const fresh = createDefaultState();
    setState((prev) => ({
      ...prev,
      calculator: fresh.calculator,
      deadline: fresh.deadline,
    }));
  }, []);

  const handleCopyCurrentSummary = useCallback(() => {
    const text = [
      `${state.calculator.name || 'Render'} · ${formatDuration(renderResult.totalSeconds)}`,
      `${renderResult.effectiveFrames} frames · ${state.calculator.machines} node(s)`,
      `ETA: ${formatEta(renderResult.finishTimestamp, nowMs)}`,
    ].join(' | ');
    void navigator.clipboard?.writeText(text);
  }, [state.calculator, renderResult, nowMs]);

  const handleAddToQueue = useCallback(() => {
    const disk = calculateDiskUsage(
      renderResult.effectiveFrames,
      activeResolution,
      state.storage.format,
      state.calculator.fps,
      state.storage.aovPasses,
      state.storage.freeSpaceWarningGb,
    );
    const elec = calculateElectricity(
      renderResult.totalSeconds,
      state.calculator.machines,
      state.cost.wattsPerMachine,
      state.cost.electricityRate,
    );
    const nextIndex = state.queue.length + 1;
    const item: QueueItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: state.calculator.name.trim() || `Shot #${nextIndex}`,
      enabled: true,
      frames: renderResult.effectiveFrames,
      timePerFrameSec: renderResult.simulatedTimePerFrameSec,
      machines: state.calculator.machines,
      overheadPercent: state.calculator.overheadPercent,
      resolution: activeResolution,
      format: state.storage.format,
      aovPasses: state.storage.aovPasses,
      totalSeconds: renderResult.totalSeconds,
      diskGb: disk.totalGb,
      electricityCost: elec.totalCost,
      createdAt: Date.now(),
    };
    setState((prev) => ({ ...prev, queue: [...prev.queue, item] }));
    setStudioTab('queue');
    if (viewMode === 'popup' || !isWide) {
      setActiveTab('queue');
    }
  }, [
    renderResult,
    activeResolution,
    state.storage,
    state.calculator,
    state.cost,
    state.queue.length,
    viewMode,
    isWide,
  ]);

  const startTimer = useCallback(
    (seconds: number, label: string) => {
      const rounded = Math.max(1, Math.round(seconds));
      const timer: TimerState = {
        status: 'running',
        label,
        totalSeconds: rounded,
        remainingSeconds: rounded,
        endTimestamp: Date.now() + rounded * 1000,
      };
      setState((prev) => ({ ...prev, timer }));
      void syncTimerWithPlatform('TIMER_START', timer);
      setStudioTab('timer');
      if (viewMode === 'popup' || !isWide) {
        setActiveTab('timer');
      }
    },
    [viewMode, isWide],
  );

  const pauseTimer = useCallback(() => {
    setState((prev) => {
      const rem = prev.timer.endTimestamp
        ? Math.max(0, Math.round((prev.timer.endTimestamp - Date.now()) / 1000))
        : prev.timer.remainingSeconds;
      const timer: TimerState = {
        ...prev.timer,
        status: 'paused',
        remainingSeconds: rem,
        endTimestamp: null,
      };
      void syncTimerWithPlatform('TIMER_PAUSE', timer);
      return { ...prev, timer };
    });
  }, []);

  const resumeTimer = useCallback(() => {
    setState((prev) => {
      const rem = Math.max(1, prev.timer.remainingSeconds);
      const timer: TimerState = {
        ...prev.timer,
        status: 'running',
        endTimestamp: Date.now() + rem * 1000,
      };
      void syncTimerWithPlatform('TIMER_START', timer);
      return { ...prev, timer };
    });
  }, []);

  const resetTimer = useCallback(() => {
    const timer: TimerState = {
      status: 'idle',
      label: state.calculator.name || 'Render',
      totalSeconds: 0,
      remainingSeconds: 0,
      endTimestamp: null,
    };
    setState((prev) => ({ ...prev, timer }));
    void syncTimerWithPlatform('TIMER_RESET', timer);
  }, [state.calculator.name]);

  const useStudioSplit = viewMode !== 'popup' && isWide;
  const currentPanelTab = useStudioSplit ? studioTab : activeTab;

  const panelTabs: {
    id: Exclude<TabKey, 'calc'>;
    label: string;
    icon: typeof Layers;
    badge?: number;
  }[] = [
    { id: 'queue', label: 'Queue', icon: Layers, badge: queueSummary.activeCount },
    { id: 'costs', label: 'Power & Farm', icon: Zap },
    { id: 'storage', label: 'Disk', icon: HardDrive },
    { id: 'timer', label: 'Timer', icon: Timer },
  ];

  const renderRightPanel = (tab: Exclude<TabKey, 'calc'>) => {
    if (tab === 'queue') {
      return (
        <QueuePanel
          queueSummary={queueSummary}
          currency={state.cost.currency}
          nowMs={nowMs}
          soundEnabled={state.soundEnabled}
          onToggleItem={(id) =>
            setState((prev) => ({
              ...prev,
              queue: prev.queue.map((q) => (q.id === id ? { ...q, enabled: !q.enabled } : q)),
            }))
          }
          onRenameItem={(id, name) =>
            setState((prev) => ({
              ...prev,
              queue: prev.queue.map((q) => (q.id === id ? { ...q, name } : q)),
            }))
          }
          onMoveItem={(id, dir) =>
            setState((prev) => {
              const idx = prev.queue.findIndex((q) => q.id === id);
              const nextIdx = idx + dir;
              if (idx < 0 || nextIdx < 0 || nextIdx >= prev.queue.length) return prev;
              const copy = [...prev.queue];
              const [moved] = copy.splice(idx, 1);
              copy.splice(nextIdx, 0, moved);
              return { ...prev, queue: copy };
            })
          }
          onLoadItem={(item) => {
            updateCalculator({
              name: item.name,
              frameMode: 'count',
              frameCount: item.frames,
              timePerFrame: Number((item.timePerFrameSec / 60).toFixed(2)),
              timeUnit: 'min',
              machines: item.machines,
              overheadPercent: item.overheadPercent,
              baseResolution: item.resolution,
              targetResolution: item.resolution,
              whatIfEnabled: false,
            });
            updateStorage({ format: item.format, aovPasses: item.aovPasses });
            if (!useStudioSplit) setActiveTab('calc');
          }}
          onDuplicateItem={(item) =>
            setState((prev) => ({
              ...prev,
              queue: [
                ...prev.queue,
                {
                  ...item,
                  id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  name: `${item.name} (copy)`,
                  createdAt: Date.now(),
                },
              ],
            }))
          }
          onRemoveItem={(id) =>
            setState((prev) => ({
              ...prev,
              queue: prev.queue.filter((q) => q.id !== id),
            }))
          }
          onClearQueue={() => setState((prev) => ({ ...prev, queue: [] }))}
          onImportQueue={(items) =>
            setState((prev) => ({
              ...prev,
              queue: [
                ...prev.queue,
                ...items.map((item) => ({
                  ...item,
                  id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                })),
              ],
            }))
          }
          onStartQueueTimer={() =>
            startTimer(queueSummary.totalSeconds, `Queue (${queueSummary.activeCount} shots)`)
          }
        />
      );
    }

    if (tab === 'costs') {
      return (
        <CostsAndFarmPanel
          cost={state.cost}
          machines={state.calculator.machines}
          renderResult={renderResult}
          queueSummary={queueSummary}
          soundEnabled={state.soundEnabled}
          onUpdateCost={updateCost}
        />
      );
    }

    if (tab === 'storage') {
      return (
        <StoragePanel
          frames={renderResult.effectiveFrames}
          fps={state.calculator.fps}
          resolution={activeResolution}
          storage={state.storage}
          queueSummary={queueSummary}
          soundEnabled={state.soundEnabled}
          onChangeResolution={(res) => {
            if (state.calculator.whatIfEnabled) {
              updateCalculator({ targetResolution: res });
            } else {
              updateCalculator({ baseResolution: res, targetResolution: res });
            }
          }}
          onUpdateStorage={updateStorage}
        />
      );
    }

    return (
      <LiveTimerPanel
        timer={state.timer}
        currentCalcSeconds={renderResult.totalSeconds}
        currentCalcName={state.calculator.name}
        queueSeconds={queueSummary.totalSeconds}
        queueCount={queueSummary.activeCount}
        isExtension={isExt}
        soundEnabled={state.soundEnabled}
        nowMs={nowMs}
        onStartTimer={startTimer}
        onPauseTimer={pauseTimer}
        onResumeTimer={resumeTimer}
        onResetTimer={resetTimer}
      />
    );
  };

  if (!hydrated) {
    return <div className="min-h-screen" />;
  }

  // Compact Pocket Mode (Chrome Popup & Mobile / Narrow Side Panel)
  if (!useStudioSplit) {
    const mobileTabs: { id: TabKey; label: string; icon: typeof Calculator; badge?: number }[] = [
      { id: 'calc', label: 'Calc', icon: Calculator },
      ...panelTabs.map((t) => (t.id === 'costs' ? { ...t, label: 'Costs' } : t)),
    ];

    return (
      <MotionConfig reducedMotion="user">
        <main
          className={`mx-auto flex flex-col ${
            viewMode === 'popup'
              ? 'w-[396px] h-[590px] p-2.5 overflow-hidden'
              : 'max-w-[440px] min-h-screen p-3.5 justify-between'
          }`}
        >
          <div className="flex-1 overflow-y-auto frost-scroll pr-0.5 pb-2">
            {currentPanelTab === 'calc' ? (
              <CalculatorChassis
                calculator={state.calculator}
                deadline={state.deadline}
                renderResult={renderResult}
                deadlineResult={deadlineResult}
                soundEnabled={state.soundEnabled}
                nowMs={nowMs}
                compact={viewMode === 'popup'}
                showSidePanelButton={viewMode === 'popup' && isExt}
                onOpenSidePanel={() => void openExtensionSidePanel()}
                onToggleSound={handleToggleSound}
                onUpdateCalculator={updateCalculator}
                onUpdateDeadline={updateDeadline}
                onReset={handleResetCalc}
                onAddToQueue={handleAddToQueue}
                onStartTimerFromCalc={() =>
                  startTimer(renderResult.totalSeconds, state.calculator.name || 'Render')
                }
                onCopySummary={handleCopyCurrentSummary}
              />
            ) : (
              <div className="frost-panel rounded-[26px] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--text-secondary)]">
                    PineRender · {mobileTabs.find((t) => t.id === currentPanelTab)?.label}
                  </span>
                  {state.timer.status === 'running' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F26A21]/25 px-2 py-0.5 text-[10px] font-bold text-[#FFD3B8]">
                      Timer active
                    </span>
                  )}
                </div>
                {renderRightPanel(currentPanelTab)}
              </div>
            )}
          </div>

          {/* Translucent Frosted Bottom Navigation Dock */}
          <nav
            aria-label="Primary navigation"
            className="frost-panel rounded-2xl p-1 mt-1.5 grid grid-cols-5 gap-1 flex-shrink-0"
          >
            {mobileTabs.map((tab) => {
              const Icon = tab.icon;
              const isSelected = currentPanelTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playKeyClick(state.soundEnabled);
                    setActiveTab(tab.id);
                  }}
                  className={`relative rounded-xl py-1.5 px-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition ${
                    isSelected ? 'text-white' : 'text-[var(--text-muted)] hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="dock-pill"
                      transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
                      className="absolute inset-0 rounded-xl bg-[#2B644B] border border-white/15 shadow-sm"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center">
                    <Icon className="w-3.5 h-3.5" />
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span className="ml-0.5 rounded-full bg-[var(--accent-orange)] px-1 text-[8px] font-bold text-white tabular-nums">
                        {tab.badge}
                      </span>
                    )}
                    {tab.id === 'timer' && state.timer.status === 'running' && (
                      <span className="ml-1 w-1.5 h-1.5 rounded-full bg-[var(--accent-orange)]" />
                    )}
                  </span>
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </main>
      </MotionConfig>
    );
  }

  // Wide Studio 2-Column Mode (Desktop Web App / Wide Side Panel)
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen w-full flex items-center justify-center p-4 lg:p-8">
        <main className="w-full max-w-[1040px] grid grid-cols-12 gap-5 items-start">
          {/* Left Column: Frosted Pine Calculator */}
          <div className="col-span-5">
            <CalculatorChassis
              calculator={state.calculator}
              deadline={state.deadline}
              renderResult={renderResult}
              deadlineResult={deadlineResult}
              soundEnabled={state.soundEnabled}
              nowMs={nowMs}
              onToggleSound={handleToggleSound}
              onUpdateCalculator={updateCalculator}
              onUpdateDeadline={updateDeadline}
              onReset={handleResetCalc}
              onAddToQueue={handleAddToQueue}
              onStartTimerFromCalc={() =>
                startTimer(renderResult.totalSeconds, state.calculator.name || 'Render')
              }
              onCopySummary={handleCopyCurrentSummary}
            />
          </div>

          {/* Right Column: Frost Glass Studio Tabs */}
          <section
            aria-label="Render Studio"
            className="col-span-7 frost-panel rounded-[26px] p-4.5 flex flex-col min-h-[600px] max-h-[82vh]"
          >
            <nav
              aria-label="Studio tabs"
              className="grid grid-cols-4 gap-1.5 rounded-2xl bg-black/25 p-1 border border-white/10 mb-4 flex-shrink-0"
            >
              {panelTabs.map((tab) => {
                const Icon = tab.icon;
                const isSelected = studioTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      playKeyClick(state.soundEnabled);
                      setStudioTab(tab.id);
                    }}
                    className={`relative rounded-xl py-2 px-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                      isSelected ? 'text-white' : 'text-[var(--text-muted)] hover:text-white'
                    }`}
                  >
                    {isSelected && (
                      <motion.div
                        layoutId="studio-tab-pill"
                        transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
                        className="absolute inset-0 rounded-xl bg-[#2B644B] border border-white/15 shadow-sm"
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5" />
                    <span className="relative z-10">{tab.label}</span>
                    {tab.badge !== undefined && tab.badge > 0 && (
                      <span className="relative z-10 rounded-full bg-[var(--accent-orange)] px-1.5 py-0.2 text-[10px] font-bold text-white tabular-nums">
                        {tab.badge}
                      </span>
                    )}
                    {tab.id === 'timer' && state.timer.status === 'running' && (
                      <span className="relative z-10 w-2 h-2 rounded-full bg-[var(--accent-orange)]" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="flex-1 overflow-y-auto frost-scroll pr-1">
              {renderRightPanel(studioTab)}
            </div>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}

export default App;
