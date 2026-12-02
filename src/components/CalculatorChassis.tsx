import {
  Clock,
  Cpu,
  Film,
  Flame,
  Layers,
  Minus,
  PanelRightOpen,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Timer as TimerIcon,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import {
  RESOLUTIONS,
  formatDuration,
  toLocalDateTimeInputValue,
} from '../core/calculations';
import type {
  CalculatorState,
  DeadlineResult,
  DeadlineState,
  FrameInputMode,
  OverheadPercent,
  RenderResult,
  ResolutionKey,
  TimeUnit,
} from '../core/types';
import { playKeyClick } from '../utils/sound';
import { LcdDisplay } from './LcdDisplay';

interface CalculatorChassisProps {
  calculator: CalculatorState;
  deadline: DeadlineState;
  renderResult: RenderResult;
  deadlineResult: DeadlineResult | null;
  soundEnabled: boolean;
  nowMs: number;
  compact?: boolean;
  showSidePanelButton?: boolean;
  onOpenSidePanel?: () => void;
  onToggleSound: () => void;
  onUpdateCalculator: (patch: Partial<CalculatorState>) => void;
  onUpdateDeadline: (patch: Partial<DeadlineState>) => void;
  onReset: () => void;
  onAddToQueue: () => void;
  onStartTimerFromCalc: () => void;
  onCopySummary: () => void;
}

const FRAME_MODES: { id: FrameInputMode; label: string }[] = [
  { id: 'count', label: 'Frames' },
  { id: 'range', label: 'Rango' },
  { id: 'duration', label: 'Duración×FPS' },
];

const TIME_UNITS: { id: TimeUnit; label: string }[] = [
  { id: 'sec', label: 'seg' },
  { id: 'min', label: 'min' },
  { id: 'hr', label: 'hr' },
];

const OVERHEADS: OverheadPercent[] = [0, 10, 15];
const FPS_PRESETS = [24, 25, 30, 60];
const MACHINE_PRESETS = [1, 2, 4, 8];
const RESOLUTION_KEYS: ResolutionKey[] = ['720p', '1080p', '1440p', '4k_uhd', '4k_dci', '8k'];

export function CalculatorChassis({
  calculator,
  deadline,
  renderResult,
  deadlineResult,
  soundEnabled,
  nowMs,
  compact = false,
  showSidePanelButton = false,
  onOpenSidePanel,
  onToggleSound,
  onUpdateCalculator,
  onUpdateDeadline,
  onReset,
  onAddToQueue,
  onStartTimerFromCalc,
  onCopySummary,
}: CalculatorChassisProps) {
  const [openDrawer, setOpenDrawer] = useState<'none' | 'whatif' | 'deadline'>('none');

  const click = (accent = false) => playKeyClick(soundEnabled, accent);

  const toggleDrawer = (target: 'whatif' | 'deadline') => {
    click();
    setOpenDrawer((prev) => (prev === target ? 'none' : target));
  };

  const stepNumber = (current: number, delta: number, min: number, step = 1) => {
    const next = Math.max(min, Number((current + delta * step).toFixed(2)));
    return next;
  };

  const applyDeadlineOffsetHours = (hours: number) => {
    click();
    onUpdateDeadline({
      enabled: true,
      targetIso: toLocalDateTimeInputValue(Date.now() + hours * 3600 * 1000),
    });
  };

  return (
    <section
      aria-label="Calculadora de Render"
      className={`pine-chassis rounded-[26px] flex flex-col ${
        compact ? 'p-3.5 gap-2.5' : 'p-4.5 gap-3.5'
      }`}
    >
      {/* Top Braun Utility Bar */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[var(--accent-orange)] shadow-[0_0_8px_var(--accent-orange)]" />
          <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[var(--text-secondary)]">
            PineRender
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {showSidePanelButton && onOpenSidePanel && (
            <button
              type="button"
              onClick={() => {
                click();
                onOpenSidePanel();
              }}
              title="Abrir en Side Panel"
              className="tactile-key rounded-full px-2.5 py-1 text-[10px] font-medium inline-flex items-center gap-1"
            >
              <PanelRightOpen className="w-3 h-3" />
              <span>Studio</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Silenciar teclas' : 'Activar sonido táctil'}
            className="tactile-key w-7 h-7 rounded-full inline-flex items-center justify-center"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5 opacity-60" />}
          </button>

          <button
            type="button"
            onClick={() => {
              click(true);
              onReset();
            }}
            title="ON / AC — Reiniciar calculadora"
            className="tactile-orange rounded-full px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase inline-flex items-center gap-1"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>AC</span>
          </button>
        </div>
      </header>

      {/* Vintage Olive-Sand LCD Well */}
      <LcdDisplay
        renderResult={renderResult}
        machines={calculator.machines}
        overheadPercent={calculator.overheadPercent}
        whatIfEnabled={calculator.whatIfEnabled}
        deadlineResult={deadline.enabled ? deadlineResult : null}
        nowMs={nowMs}
        onCopySummary={onCopySummary}
        compact={compact}
      />

      {/* Scene / Shot Name */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={calculator.name}
          onChange={(e) => onUpdateCalculator({ name: e.target.value })}
          placeholder="Nombre del plano / escena..."
          aria-label="Nombre de la escena"
          className="pine-input w-full rounded-xl px-3 py-1.5 text-xs font-medium"
        />
      </div>

      {/* Time per frame + Unit + Overhead */}
      <div className="frost-card rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-orange)]" />
            <span>Tiempo por frame</span>
          </label>

          {/* Overhead Margin Chips */}
          <div className="flex items-center gap-1">
            {OVERHEADS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => {
                  click();
                  onUpdateCalculator({ overheadPercent: pct });
                }}
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                  calculator.overheadPercent === pct
                    ? 'bg-[var(--accent-orange)] text-white shadow-sm'
                    : 'bg-white/8 text-[var(--text-muted)] hover:text-white'
                }`}
              >
                {pct === 0 ? 'Exacto' : `+${pct}%`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              click();
              onUpdateCalculator({
                timePerFrame: stepNumber(
                  calculator.timePerFrame,
                  -1,
                  0.1,
                  calculator.timeUnit === 'sec' ? 5 : 0.5,
                ),
              });
            }}
            aria-label="Reducir tiempo por frame"
            className="tactile-key w-8 h-8 rounded-full flex-shrink-0 inline-flex items-center justify-center"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <input
            type="number"
            min={0.01}
            step="any"
            value={calculator.timePerFrame}
            onChange={(e) =>
              onUpdateCalculator({ timePerFrame: Math.max(0, Number(e.target.value) || 0) })
            }
            aria-label="Valor de tiempo por frame"
            className="pine-input w-full rounded-xl px-2.5 py-1.5 text-sm font-semibold tabular-nums text-center"
          />

          <button
            type="button"
            onClick={() => {
              click();
              onUpdateCalculator({
                timePerFrame: stepNumber(
                  calculator.timePerFrame,
                  1,
                  0.1,
                  calculator.timeUnit === 'sec' ? 5 : 0.5,
                ),
              });
            }}
            aria-label="Aumentar tiempo por frame"
            className="tactile-key w-8 h-8 rounded-full flex-shrink-0 inline-flex items-center justify-center"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <div className="flex rounded-xl bg-black/25 p-0.5 border border-white/10">
            {TIME_UNITS.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  click();
                  onUpdateCalculator({ timeUnit: u.id });
                }}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition ${
                  calculator.timeUnit === u.id
                    ? 'bg-[#2B644B] text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-white'
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Frames / Range / Duration x FPS (#5) */}
      <div className="frost-card rounded-2xl p-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1.5">
            <Film className="w-3.5 h-3.5 text-[var(--accent-orange)]" />
            <span>Frames</span>
          </span>

          <div className="flex rounded-full bg-black/25 p-0.5 border border-white/10">
            {FRAME_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  click();
                  onUpdateCalculator({ frameMode: m.id });
                }}
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition ${
                  calculator.frameMode === m.id
                    ? 'bg-[#2B644B] text-white'
                    : 'text-[var(--text-muted)] hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {calculator.frameMode === 'count' && (
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={1}
              step={1}
              value={calculator.frameCount}
              onChange={(e) =>
                onUpdateCalculator({ frameCount: Math.max(1, parseInt(e.target.value, 10) || 1) })
              }
              aria-label="Cantidad de frames"
              className="pine-input w-full rounded-xl px-3 py-1.5 text-sm font-semibold tabular-nums"
            />
            {[1, 120, 240, 600].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  click();
                  onUpdateCalculator({ frameCount: preset });
                }}
                className={`tactile-key rounded-xl px-2 py-1.5 text-[10px] font-semibold tabular-nums ${
                  calculator.frameCount === preset ? 'ring-1 ring-[var(--accent-orange)]' : ''
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        )}

        {calculator.frameMode === 'range' && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="block text-[10px] text-[var(--text-muted)] mb-0.5">Frame Inicio</span>
              <input
                type="number"
                value={calculator.frameStart}
                onChange={(e) =>
                  onUpdateCalculator({ frameStart: parseInt(e.target.value, 10) || 0 })
                }
                className="pine-input w-full rounded-xl px-2.5 py-1.5 text-xs font-semibold tabular-nums"
              />
            </div>
            <div>
              <span className="block text-[10px] text-[var(--text-muted)] mb-0.5">
                Frame Fin ({renderResult.effectiveFrames} f)
              </span>
              <input
                type="number"
                value={calculator.frameEnd}
                onChange={(e) =>
                  onUpdateCalculator({ frameEnd: parseInt(e.target.value, 10) || 0 })
                }
                className="pine-input w-full rounded-xl px-2.5 py-1.5 text-xs font-semibold tabular-nums"
              />
            </div>
          </div>
        )}

        {calculator.frameMode === 'duration' && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="flex-1">
                <span className="block text-[10px] text-[var(--text-muted)] mb-0.5">Duración (seg)</span>
                <input
                  type="number"
                  min={0.1}
                  step="any"
                  value={calculator.durationSec}
                  onChange={(e) =>
                    onUpdateCalculator({ durationSec: Math.max(0.1, Number(e.target.value) || 1) })
                  }
                  className="pine-input w-full rounded-xl px-2.5 py-1.5 text-xs font-semibold tabular-nums"
                />
              </div>
              <div className="flex-1">
                <span className="block text-[10px] text-[var(--text-muted)] mb-0.5">
                  FPS → {renderResult.effectiveFrames} f
                </span>
                <div className="flex gap-1">
                  {FPS_PRESETS.map((fpsVal) => (
                    <button
                      key={fpsVal}
                      type="button"
                      onClick={() => {
                        click();
                        onUpdateCalculator({ fps: fpsVal });
                      }}
                      className={`tactile-key flex-1 rounded-lg py-1.5 text-[10px] font-semibold tabular-nums ${
                        calculator.fps === fpsVal ? 'ring-1 ring-[var(--accent-orange)]' : ''
                      }`}
                    >
                      {fpsVal}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Machines + Start Time row */}
      <div className="grid grid-cols-2 gap-2">
        <div className="frost-card rounded-2xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-[var(--accent-orange)]" />
              <span>Máquinas</span>
            </span>
            <div className="flex gap-1">
              {MACHINE_PRESETS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    click();
                    onUpdateCalculator({ machines: m });
                  }}
                  className={`rounded px-1.5 py-0.5 text-[9px] font-bold tabular-nums ${
                    calculator.machines === m
                      ? 'bg-[var(--accent-orange)] text-white'
                      : 'bg-white/8 text-[var(--text-muted)] hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                click();
                onUpdateCalculator({ machines: Math.max(1, calculator.machines - 1) });
              }}
              aria-label="Menos máquinas"
              className="tactile-key w-7 h-7 rounded-full flex-shrink-0 inline-flex items-center justify-center"
            >
              <Minus className="w-3 h-3" />
            </button>
            <input
              type="number"
              min={1}
              step={1}
              value={calculator.machines}
              onChange={(e) =>
                onUpdateCalculator({ machines: Math.max(1, parseInt(e.target.value, 10) || 1) })
              }
              aria-label="Número de máquinas"
              className="pine-input w-full rounded-xl px-2 py-1 text-xs font-semibold tabular-nums text-center"
            />
            <button
              type="button"
              onClick={() => {
                click();
                onUpdateCalculator({ machines: calculator.machines + 1 });
              }}
              aria-label="Más máquinas"
              className="tactile-key w-7 h-7 rounded-full flex-shrink-0 inline-flex items-center justify-center"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="frost-card rounded-2xl p-2.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">Inicio</span>
            <div className="flex rounded-full bg-black/25 p-0.5">
              <button
                type="button"
                onClick={() => {
                  click();
                  onUpdateCalculator({ startMode: 'now' });
                }}
                className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${
                  calculator.startMode === 'now'
                    ? 'bg-[#2B644B] text-white'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Ahora
              </button>
              <button
                type="button"
                onClick={() => {
                  click();
                  onUpdateCalculator({ startMode: 'custom' });
                }}
                className={`px-2 py-0.5 rounded-full text-[9px] font-semibold ${
                  calculator.startMode === 'custom'
                    ? 'bg-[#2B644B] text-white'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Fijo
              </button>
            </div>
          </div>

          {calculator.startMode === 'now' ? (
            <div className="pine-input rounded-xl px-2.5 py-1.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)] truncate">
              {new Date(nowMs).toLocaleTimeString('es-AR', {
                hour: '2-digit',
                minute: '2-digit',
              })}{' '}
              · En vivo
            </div>
          ) : (
            <input
              type="datetime-local"
              value={calculator.customStartIso}
              onChange={(e) => onUpdateCalculator({ customStartIso: e.target.value })}
              className="pine-input w-full rounded-xl px-2 py-1 text-[10px] font-medium tabular-nums"
            />
          )}
        </div>
      </div>

      {/* Collapsible Pro Drawers Triggers: What-If (#6) & Deadline (#4) */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => toggleDrawer('whatif')}
          className={`tactile-key rounded-xl px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center justify-between ${
            calculator.whatIfEnabled || openDrawer === 'whatif'
              ? 'ring-1 ring-[var(--accent-orange)]'
              : ''
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--accent-orange)]" />
            <span>What-If</span>
          </span>
          <span className="text-[10px] opacity-80">
            {calculator.whatIfEnabled
              ? `${RESOLUTIONS[calculator.targetResolution].shortLabel} · ${calculator.sampleMultiplier}×`
              : 'Res/Samples'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => toggleDrawer('deadline')}
          className={`tactile-key rounded-xl px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center justify-between ${
            deadline.enabled || openDrawer === 'deadline'
              ? 'ring-1 ring-[var(--accent-orange)]'
              : ''
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[var(--accent-orange)]" />
            <span>Deadline</span>
          </span>
          <span className="text-[10px] opacity-80">
            {deadline.enabled && deadlineResult
              ? deadlineResult.onTrack
                ? 'A tiempo'
                : `${deadlineResult.requiredMachines} PCs`
              : 'Entrega'}
          </span>
        </button>
      </div>

      {/* Animated Pro Drawers (Apple Critically-Damped Spring) */}
      <AnimatePresence initial={false}>
        {openDrawer === 'whatif' && (
          <motion.div
            key="drawer-whatif"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
            className="overflow-hidden"
          >
            <div className="frost-card rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white">
                  Simulador What-If (Resolución y Samples)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    click();
                    onUpdateCalculator({ whatIfEnabled: !calculator.whatIfEnabled });
                  }}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    calculator.whatIfEnabled
                      ? 'bg-[var(--accent-orange)] text-white'
                      : 'bg-white/10 text-[var(--text-secondary)]'
                  }`}
                >
                  {calculator.whatIfEnabled ? 'Activo' : 'Activar'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="block text-[10px] text-[var(--text-muted)] mb-1">Base actual</span>
                  <select
                    value={calculator.baseResolution}
                    onChange={(e) =>
                      onUpdateCalculator({
                        baseResolution: e.target.value as ResolutionKey,
                        whatIfEnabled: true,
                      })
                    }
                    className="pine-input w-full rounded-xl px-2 py-1.5 text-xs"
                  >
                    {RESOLUTION_KEYS.map((k) => (
                      <option key={k} value={k} className="bg-[#184733]">
                        {RESOLUTIONS[k].shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="block text-[10px] text-[var(--text-muted)] mb-1">Simular a</span>
                  <select
                    value={calculator.targetResolution}
                    onChange={(e) =>
                      onUpdateCalculator({
                        targetResolution: e.target.value as ResolutionKey,
                        whatIfEnabled: true,
                      })
                    }
                    className="pine-input w-full rounded-xl px-2 py-1.5 text-xs"
                  >
                    {RESOLUTION_KEYS.map((k) => (
                      <option key={k} value={k} className="bg-[#184733]">
                        {RESOLUTIONS[k].shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[10px] text-[var(--text-secondary)] mb-1">
                  <span>Multiplicador de Samples</span>
                  <span className="font-bold tabular-nums">{calculator.sampleMultiplier.toFixed(2)}×</span>
                </div>
                <input
                  type="range"
                  min={0.25}
                  max={4}
                  step={0.25}
                  value={calculator.sampleMultiplier}
                  onChange={(e) =>
                    onUpdateCalculator({
                      sampleMultiplier: Number(e.target.value),
                      whatIfEnabled: true,
                    })
                  }
                  className="pine-slider w-full"
                />
                <div className="flex justify-between gap-1 mt-1.5">
                  {[0.5, 1, 1.5, 2].map((mult) => (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => {
                        click();
                        onUpdateCalculator({ sampleMultiplier: mult, whatIfEnabled: true });
                      }}
                      className="tactile-key flex-1 rounded-lg py-0.5 text-[10px] font-semibold tabular-nums"
                    >
                      {Math.round(mult * 100)}%
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {openDrawer === 'deadline' && (
          <motion.div
            key="drawer-deadline"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ type: 'spring', bounce: 0, duration: 0.32 }}
            className="overflow-hidden"
          >
            <div className="frost-card rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white">
                  Modo Inverso · ¿Llego a la entrega?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    click();
                    onUpdateDeadline({ enabled: !deadline.enabled });
                  }}
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    deadline.enabled
                      ? 'bg-[var(--accent-orange)] text-white'
                      : 'bg-white/10 text-[var(--text-secondary)]'
                  }`}
                >
                  {deadline.enabled ? 'Activo' : 'Activar'}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="datetime-local"
                  value={deadline.targetIso}
                  onChange={(e) =>
                    onUpdateDeadline({ targetIso: e.target.value, enabled: true })
                  }
                  className="pine-input flex-1 rounded-xl px-2.5 py-1.5 text-xs tabular-nums"
                />
              </div>

              <div className="flex gap-1">
                {[
                  { label: '+4h', h: 4 },
                  { label: '+8h', h: 8 },
                  { label: '+12h', h: 12 },
                  { label: '+24h', h: 24 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyDeadlineOffsetHours(preset.h)}
                    className="tactile-key flex-1 rounded-lg py-1 text-[10px] font-semibold"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              {deadline.enabled && deadlineResult && (
                <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                  <div className="rounded-xl bg-black/25 p-2">
                    <span className="block text-[10px] text-[var(--text-muted)]">
                      Máx. por frame
                    </span>
                    <span className="font-bold tabular-nums text-white">
                      {formatDuration(deadlineResult.maxSecondsPerFrame)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-black/25 p-2 flex items-center justify-between gap-1">
                    <div>
                      <span className="block text-[10px] text-[var(--text-muted)]">
                        PCs necesarias
                      </span>
                      <span className="font-bold tabular-nums text-white">
                        {Number.isFinite(deadlineResult.requiredMachines)
                          ? `${deadlineResult.requiredMachines} PCs`
                          : 'Imposible'}
                      </span>
                    </div>
                    {Number.isFinite(deadlineResult.requiredMachines) &&
                      deadlineResult.requiredMachines !== calculator.machines && (
                        <button
                          type="button"
                          onClick={() => {
                            click();
                            onUpdateCalculator({ machines: deadlineResult.requiredMachines });
                          }}
                          className="tactile-orange rounded-lg px-1.5 py-1 text-[9px] font-bold"
                        >
                          Usar
                        </button>
                      )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Primary Action Row */}
      <div className="grid grid-cols-5 gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => {
            click(true);
            onAddToQueue();
          }}
          className="tactile-orange col-span-3 rounded-2xl py-2.5 px-3 text-xs font-bold tracking-wide inline-flex items-center justify-center gap-1.5"
        >
          <Layers className="w-4 h-4" />
          <span>+ Agregar a Cola</span>
        </button>

        <button
          type="button"
          onClick={() => {
            click();
            onStartTimerFromCalc();
          }}
          className="tactile-key col-span-2 rounded-2xl py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Play className="w-3.5 h-3.5 text-[var(--accent-orange)] fill-current" />
          <TimerIcon className="w-3.5 h-3.5 sm:hidden" />
          <span>Timer</span>
        </button>
      </div>
    </section>
  );
}
