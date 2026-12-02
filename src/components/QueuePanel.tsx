import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Play,
  Power,
  Trash2,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import {
  OUTPUT_FORMATS,
  RESOLUTIONS,
  formatCurrency,
  formatDuration,
  formatEta,
  formatStorage,
} from '../core/calculations';
import type { CurrencyCode, QueueItem, QueueSummary } from '../core/types';
import { playKeyClick } from '../utils/sound';

interface QueuePanelProps {
  queueSummary: QueueSummary;
  currency: CurrencyCode;
  nowMs: number;
  soundEnabled: boolean;
  onToggleItem: (id: string) => void;
  onRenameItem: (id: string, name: string) => void;
  onMoveItem: (id: string, direction: -1 | 1) => void;
  onLoadItem: (item: QueueItem) => void;
  onDuplicateItem: (item: QueueItem) => void;
  onRemoveItem: (id: string) => void;
  onClearQueue: () => void;
  onImportQueue: (items: QueueItem[]) => void;
  onStartQueueTimer: () => void;
}

const SEGMENT_COLORS = ['#F26A21', '#3B8F6B', '#D5B248', '#5FA2B8', '#A5C99A'];

export function QueuePanel({
  queueSummary,
  currency,
  nowMs,
  soundEnabled,
  onToggleItem,
  onRenameItem,
  onMoveItem,
  onLoadItem,
  onDuplicateItem,
  onRemoveItem,
  onClearQueue,
  onImportQueue,
  onStartQueueTimer,
}: QueuePanelProps) {
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const click = (accent = false) => playKeyClick(soundEnabled, accent);

  const handleCopyQueueSummary = () => {
    click();
    const lines = [
      `PineRender · Cola (${queueSummary.activeCount} activos)`,
      `Tiempo Total: ${formatDuration(queueSummary.totalSeconds)}`,
      `Fin Estimado: ${formatEta(queueSummary.finalFinishTimestamp, nowMs)}`,
      `Frames: ${queueSummary.totalFrames} · Disco: ${formatStorage(queueSummary.totalDiskGb)} · Luz: ${formatCurrency(queueSummary.totalElectricityCost, currency)}`,
      '---',
      ...queueSummary.chainedItems
        .filter((item) => item.enabled)
        .map(
          (item, i) =>
            `${i + 1}. ${item.name} — ${formatDuration(item.totalSeconds)} (${item.frames}f) → ${formatEta(item.chainedFinishTimestamp, nowMs)}`,
        ),
    ];
    void navigator.clipboard?.writeText(lines.join('\n'));
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleExportJson = () => {
    click();
    const blob = new Blob([JSON.stringify(queueSummary.chainedItems, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pinerender-cola-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          onImportQueue(parsed as QueueItem[]);
        }
      } catch {
        // Ignore invalid JSON file
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-3">
      {/* Cumulative LCD-inspired Summary Header */}
      <div className="frost-card rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[10px] font-semibold tracking-wider uppercase text-[var(--text-muted)]">
              Cola Acumulada ({queueSummary.activeCount}/{queueSummary.totalCount})
            </span>
            <div className="text-2xl font-bold tabular-display text-white mt-0.5">
              {formatDuration(queueSummary.totalSeconds)}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mt-0.5">
              {queueSummary.activeCount > 0
                ? `Fin encadenado: ${formatEta(queueSummary.finalFinishTimestamp, nowMs)}`
                : 'Agrega renders desde la calculadora'}
            </div>
          </div>

          <div className="text-right text-[11px] tabular-nums text-[var(--text-secondary)] space-y-0.5">
            <div>{queueSummary.totalFrames.toLocaleString('es-AR')} frames</div>
            <div>{formatStorage(queueSummary.totalDiskGb)}</div>
            <div className="font-semibold text-[#F7B287]">
              {formatCurrency(queueSummary.totalElectricityCost, currency)} luz
            </div>
          </div>
        </div>

        {/* Visual Timeline Bar */}
        {queueSummary.totalSeconds > 0 && (
          <div className="space-y-1">
            <div className="h-2.5 w-full rounded-full bg-black/35 overflow-hidden flex gap-0.5 p-0.5">
              {queueSummary.chainedItems
                .filter((item) => item.enabled && item.totalSeconds > 0)
                .map((item, idx) => {
                  const pct = (item.totalSeconds / queueSummary.totalSeconds) * 100;
                  return (
                    <div
                      key={item.id}
                      style={{
                        width: `${Math.max(3, pct)}%`,
                        backgroundColor: SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
                      }}
                      title={`${item.name}: ${formatDuration(item.totalSeconds)} (${pct.toFixed(0)}%)`}
                      className="h-full rounded-full transition-all"
                    />
                  );
                })}
            </div>
          </div>
        )}

        {/* Queue Toolbar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            disabled={queueSummary.totalSeconds <= 0}
            onClick={() => {
              click(true);
              onStartQueueTimer();
            }}
            className="tactile-orange disabled:opacity-40 rounded-xl px-3 py-1.5 text-[11px] font-bold inline-flex items-center gap-1"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Timer Cola</span>
          </button>

          <button
            type="button"
            disabled={queueSummary.activeCount === 0}
            onClick={handleCopyQueueSummary}
            className="tactile-key disabled:opacity-40 rounded-xl px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1"
          >
            {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copiado' : 'Resumen'}</span>
          </button>

          <button
            type="button"
            disabled={queueSummary.totalCount === 0}
            onClick={handleExportJson}
            title="Exportar cola JSON"
            className="tactile-key disabled:opacity-40 rounded-xl p-1.5"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Importar cola JSON"
            className="tactile-key rounded-xl p-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleImportJson(f);
              e.target.value = '';
            }}
          />

          {queueSummary.totalCount > 0 && (
            <button
              type="button"
              onClick={() => {
                click();
                onClearQueue();
              }}
              className="ml-auto text-[11px] text-white/60 hover:text-[#ff9c70] inline-flex items-center gap-1 px-1.5 py-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Limpiar</span>
            </button>
          )}
        </div>
      </div>

      {/* Queue List */}
      {queueSummary.totalCount === 0 ? (
        <div className="frost-card rounded-2xl p-6 text-center text-xs text-[var(--text-muted)]">
          Todavía no hay renders en la cola. Configura un plano y toca{' '}
          <strong className="text-white">+ Agregar a Cola</strong> para sumar tiempos y ver el fin encadenado.
        </div>
      ) : (
        <div className="space-y-2">
          <AnimatePresence initial={false}>
            {queueSummary.chainedItems.map((item, idx) => (
              <motion.div
                key={item.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: item.enabled ? 1 : 0.55, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ type: 'spring', bounce: 0, duration: 0.28 }}
                className="frost-card rounded-2xl p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      style={{
                        backgroundColor: item.enabled
                          ? SEGMENT_COLORS[idx % SEGMENT_COLORS.length]
                          : 'rgba(255,255,255,0.2)',
                      }}
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                    />
                    <input
                      type="text"
                      value={item.name}
                      onChange={(e) => onRenameItem(item.id, e.target.value)}
                      className="bg-transparent text-xs font-semibold text-white focus:outline-none focus:border-b focus:border-[var(--accent-orange)] w-full truncate"
                    />
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        click();
                        onToggleItem(item.id);
                      }}
                      title={item.enabled ? 'Pausar en cola' : 'Incluir en cola'}
                      className={`rounded-lg p-1 text-[10px] transition ${
                        item.enabled
                          ? 'bg-[#2B644B] text-white'
                          : 'bg-white/10 text-white/50'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                    </button>

                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => {
                        click();
                        onMoveItem(item.id, -1);
                      }}
                      className="tactile-key disabled:opacity-30 rounded-lg p-1"
                      title="Subir"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === queueSummary.chainedItems.length - 1}
                      onClick={() => {
                        click();
                        onMoveItem(item.id, 1);
                      }}
                      className="tactile-key disabled:opacity-30 rounded-lg p-1"
                      title="Bajar"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="font-bold text-white">{formatDuration(item.totalSeconds)}</span>
                    <span>·</span>
                    <span>{item.frames} f</span>
                    <span>·</span>
                    <span>{RESOLUTIONS[item.resolution].shortLabel}</span>
                    <span>·</span>
                    <span>{OUTPUT_FORMATS[item.format].shortLabel}</span>
                    <span>·</span>
                    <span>{formatStorage(item.diskGb)}</span>
                  </div>

                  {item.enabled && (
                    <span className="text-[10px] text-[#F7B287] font-medium tabular-nums">
                      Termina: {formatEta(item.chainedFinishTimestamp, nowMs)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 pt-0.5 text-[10px]">
                  <button
                    type="button"
                    onClick={() => {
                      click();
                      onLoadItem(item);
                    }}
                    className="tactile-key rounded-lg px-2 py-1 font-medium"
                  >
                    Cargar en Calc
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      click();
                      onDuplicateItem(item);
                    }}
                    className="tactile-key rounded-lg px-2 py-1 font-medium"
                  >
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      click();
                      onRemoveItem(item.id);
                    }}
                    className="ml-auto text-white/55 hover:text-[#ff9c70] px-2 py-1"
                  >
                    Eliminar
                  </button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
