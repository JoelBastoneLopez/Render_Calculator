import { AlertTriangle, HardDrive, Layers, Minus, Plus } from 'lucide-react';
import {
  OUTPUT_FORMATS,
  RESOLUTIONS,
  calculateDiskUsage,
  formatStorage,
} from '../core/calculations';
import type {
  OutputFormatKey,
  QueueSummary,
  ResolutionKey,
  StorageConfig,
} from '../core/types';
import { playKeyClick } from '../utils/sound';

interface StoragePanelProps {
  frames: number;
  fps: number;
  resolution: ResolutionKey;
  storage: StorageConfig;
  queueSummary: QueueSummary;
  soundEnabled: boolean;
  onChangeResolution: (res: ResolutionKey) => void;
  onUpdateStorage: (patch: Partial<StorageConfig>) => void;
}

const FORMAT_KEYS: OutputFormatKey[] = [
  'png8',
  'png16',
  'exr16_dwaa',
  'exr16_zip',
  'exr32_multi',
  'mp4',
];

const RESOLUTION_KEYS: ResolutionKey[] = ['720p', '1080p', '1440p', '4k_uhd', '4k_dci', '8k'];

export function StoragePanel({
  frames,
  fps,
  resolution,
  storage,
  queueSummary,
  soundEnabled,
  onChangeResolution,
  onUpdateStorage,
}: StoragePanelProps) {
  const click = () => playKeyClick(soundEnabled);
  const currentFormat = OUTPUT_FORMATS[storage.format];
  const disk = calculateDiskUsage(
    frames,
    resolution,
    storage.format,
    fps,
    storage.aovPasses,
    storage.freeSpaceWarningGb,
  );

  const combinedTotalGb = Math.max(disk.totalGb, queueSummary.totalDiskGb);
  const usagePercent =
    storage.freeSpaceWarningGb > 0
      ? Math.min(100, (disk.totalGb / storage.freeSpaceWarningGb) * 100)
      : 0;

  return (
    <div className="space-y-3">
      {/* Main Storage Readout */}
      <div className="frost-card rounded-2xl p-3.5 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <HardDrive className="w-4 h-4 text-[var(--accent-orange)]" />
              <span>Estimador de Peso en Disco</span>
            </div>
            <div className="text-2xl font-bold tabular-display text-white mt-1">
              {formatStorage(disk.totalGb)}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              {disk.mbPerFrame.toFixed(2)} MB/frame · {frames.toLocaleString('es-AR')} frames
            </div>
          </div>

          {queueSummary.activeCount > 0 && (
            <div className="text-right">
              <span className="text-[10px] text-[var(--text-muted)] block">Cola completa</span>
              <span className="text-sm font-bold text-[#F7B287] tabular-nums">
                {formatStorage(queueSummary.totalDiskGb)}
              </span>
            </div>
          )}
        </div>

        {/* Visual Storage Meter */}
        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-[var(--text-muted)]">
            <span>Uso vs umbral libre ({storage.freeSpaceWarningGb} GB)</span>
            <span className="tabular-nums">{usagePercent.toFixed(0)}%</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-black/35 overflow-hidden p-0.5">
            <div
              style={{ width: `${Math.max(4, usagePercent)}%` }}
              className={`h-full rounded-full transition-all ${
                disk.exceedsFreeSpace ? 'bg-[#F26A21]' : 'bg-[#45A678]'
              }`}
            />
          </div>
        </div>

        {(disk.exceedsFreeSpace || combinedTotalGb >= storage.freeSpaceWarningGb) && (
          <div className="rounded-xl bg-[#F26A21]/20 border border-[#F26A21]/45 px-3 py-2 text-[11px] text-[#FFE0CC] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#F26A21] flex-shrink-0" />
            <span>
              Atención: la secuencia supera tu umbral libre de {storage.freeSpaceWarningGb} GB. Considerá usar EXR DWAA o limpiar disco.
            </span>
          </div>
        )}
      </div>

      {/* Resolution + Threshold */}
      <div className="frost-card rounded-2xl p-3.5 space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="block text-[10px] text-[var(--text-muted)] mb-1">Resolución</span>
            <select
              value={resolution}
              onChange={(e) => onChangeResolution(e.target.value as ResolutionKey)}
              className="pine-input w-full rounded-xl px-2.5 py-1.5 text-xs"
            >
              {RESOLUTION_KEYS.map((k) => (
                <option key={k} value={k} className="bg-[#184733]">
                  {RESOLUTIONS[k].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--text-muted)] mb-1">
              Aviso disco libre (GB)
            </span>
            <input
              type="number"
              min={1}
              step={10}
              value={storage.freeSpaceWarningGb}
              onChange={(e) =>
                onUpdateStorage({
                  freeSpaceWarningGb: Math.max(1, Number(e.target.value) || 50),
                })
              }
              className="pine-input w-full rounded-xl px-2.5 py-1.5 text-xs font-semibold tabular-nums"
            />
          </div>
        </div>

        {/* Format Picker */}
        <div>
          <span className="block text-[10px] text-[var(--text-muted)] mb-1.5">
            Formato de Salida
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {FORMAT_KEYS.map((fmtKey) => {
              const info = OUTPUT_FORMATS[fmtKey];
              const active = storage.format === fmtKey;
              return (
                <button
                  key={fmtKey}
                  type="button"
                  onClick={() => {
                    click();
                    onUpdateStorage({ format: fmtKey });
                  }}
                  className={`text-left rounded-xl p-2 transition border ${
                    active
                      ? 'bg-[#2B644B] border-[var(--accent-orange)] text-white'
                      : 'bg-black/20 border-white/10 text-[var(--text-secondary)] hover:bg-black/30'
                  }`}
                >
                  <div className="text-[11px] font-bold">{info.label}</div>
                  <div className="text-[9px] opacity-75 truncate">{info.description}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* AOV Passes Stepper */}
        {currentFormat.supportsAov && (
          <div className="flex items-center justify-between rounded-xl bg-black/25 p-2.5">
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[var(--accent-orange)]" />
              <div>
                <div className="text-[11px] font-semibold text-white">Pases / AOVs en EXR</div>
                <div className="text-[10px] text-[var(--text-muted)]">
                  Beauty, Z-Depth, Crypto, Diffuse...
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  click();
                  onUpdateStorage({ aovPasses: Math.max(1, storage.aovPasses - 1) });
                }}
                className="tactile-key w-7 h-7 rounded-full inline-flex items-center justify-center"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-6 text-center text-xs font-bold tabular-nums">
                {storage.aovPasses}
              </span>
              <button
                type="button"
                onClick={() => {
                  click();
                  onUpdateStorage({ aovPasses: Math.min(24, storage.aovPasses + 1) });
                }}
                className="tactile-key w-7 h-7 rounded-full inline-flex items-center justify-center"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
