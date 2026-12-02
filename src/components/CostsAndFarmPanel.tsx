import { Cloud, Cpu, Zap } from 'lucide-react';
import {
  CURRENCY_SYMBOLS,
  calculateElectricity,
  calculateFarmComparison,
  formatCurrency,
  formatDuration,
} from '../core/calculations';
import type { CostConfig, CurrencyCode, QueueSummary, RenderResult } from '../core/types';
import { playKeyClick } from '../utils/sound';

interface CostsAndFarmPanelProps {
  cost: CostConfig;
  machines: number;
  renderResult: RenderResult;
  queueSummary: QueueSummary;
  soundEnabled: boolean;
  onUpdateCost: (patch: Partial<CostConfig>) => void;
}

const WATT_PRESETS = [
  { label: 'Laptop 120W', watts: 120 },
  { label: 'Mid Rig 450W', watts: 450 },
  { label: 'Dual GPU 750W', watts: 750 },
];

const FARM_PRESETS = [
  { label: 'SheepIt (Gratis)', rate: 0, speed: 1, nodes: 16 },
  { label: 'Eco $0.60/h', rate: 0.6, speed: 1.5, nodes: 12 },
  { label: 'GPU Pro $1.50/h', rate: 1.5, speed: 2.5, nodes: 16 },
  { label: 'Express $3.20/h', rate: 3.2, speed: 4, nodes: 32 },
];

const CURRENCIES: CurrencyCode[] = ['USD', 'ARS', 'EUR', 'MXN', 'CLP'];

export function CostsAndFarmPanel({
  cost,
  machines,
  renderResult,
  queueSummary,
  soundEnabled,
  onUpdateCost,
}: CostsAndFarmPanelProps) {
  const click = () => playKeyClick(soundEnabled);

  const localElec = calculateElectricity(
    renderResult.totalSeconds,
    machines,
    cost.wattsPerMachine,
    cost.electricityRate,
  );

  const farm = calculateFarmComparison(
    renderResult.singleMachineTotalSeconds,
    renderResult.totalSeconds,
    localElec.totalCost,
    cost,
  );

  return (
    <div className="space-y-3">
      {/* #7 Electricity Section */}
      <div className="frost-card rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Zap className="w-4 h-4 text-[var(--accent-orange)]" />
            <span>Consumo Eléctrico Local</span>
          </div>

          <select
            value={cost.currency}
            onChange={(e) => onUpdateCost({ currency: e.target.value as CurrencyCode })}
            aria-label="Moneda"
            className="pine-input rounded-lg px-2 py-1 text-[11px] font-semibold"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c} className="bg-[#184733]">
                {c} ({CURRENCY_SYMBOLS[c].symbol.trim()})
              </option>
            ))}
          </select>
        </div>

        {/* Wattage presets */}
        <div className="flex flex-wrap gap-1.5">
          {WATT_PRESETS.map((p) => (
            <button
              key={p.watts}
              type="button"
              onClick={() => {
                click();
                onUpdateCost({ wattsPerMachine: p.watts });
              }}
              className={`tactile-key rounded-xl px-2.5 py-1 text-[10px] font-semibold ${
                cost.wattsPerMachine === p.watts ? 'ring-1 ring-[var(--accent-orange)]' : ''
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <span className="block text-[10px] text-[var(--text-muted)] mb-1">
              Consumo / PC (Watts)
            </span>
            <input
              type="number"
              min={10}
              step={10}
              value={cost.wattsPerMachine}
              onChange={(e) =>
                onUpdateCost({ wattsPerMachine: Math.max(0, Number(e.target.value) || 0) })
              }
              className="pine-input w-full rounded-xl px-2.5 py-1.5 text-xs font-semibold tabular-nums"
            />
          </div>
          <div>
            <span className="block text-[10px] text-[var(--text-muted)] mb-1">
              Tarifa por kWh ({cost.currency})
            </span>
            <input
              type="number"
              min={0}
              step="any"
              value={cost.electricityRate}
              onChange={(e) =>
                onUpdateCost({ electricityRate: Math.max(0, Number(e.target.value) || 0) })
              }
              className="pine-input w-full rounded-xl px-2.5 py-1.5 text-xs font-semibold tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="rounded-xl bg-black/25 p-2.5">
            <span className="block text-[10px] text-[var(--text-muted)]">Render actual</span>
            <div className="text-sm font-bold tabular-nums text-white mt-0.5">
              {formatCurrency(localElec.totalCost, cost.currency)}
            </div>
            <span className="text-[10px] text-[var(--text-secondary)] tabular-nums">
              {localElec.totalKwh.toFixed(2)} kWh ({machines} {machines === 1 ? 'PC' : 'PCs'})
            </span>
          </div>

          <div className="rounded-xl bg-black/25 p-2.5">
            <span className="block text-[10px] text-[var(--text-muted)]">
              Cola completa ({queueSummary.activeCount})
            </span>
            <div className="text-sm font-bold tabular-nums text-[#F7B287] mt-0.5">
              {formatCurrency(queueSummary.totalElectricityCost, cost.currency)}
            </div>
            <span className="text-[10px] text-[var(--text-secondary)] tabular-nums">
              {formatDuration(queueSummary.totalSeconds)}
            </span>
          </div>
        </div>
      </div>

      {/* #8 Local vs Render Farm Comparator */}
      <div className="frost-card rounded-2xl p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Cloud className="w-4 h-4 text-[var(--accent-orange)]" />
            <span>Local vs. Render Farm</span>
          </div>
          <span className="rounded-full bg-[#2B644B] px-2 py-0.5 text-[10px] font-semibold text-white">
            {cost.farmNodes} nodos · {cost.farmNodeSpeedMultiplier}×
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FARM_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                click();
                onUpdateCost({
                  farmRatePerNodeHour: preset.rate,
                  farmNodeSpeedMultiplier: preset.speed,
                  farmNodes: preset.nodes,
                });
              }}
              className={`tactile-key rounded-xl px-2 py-1 text-[10px] font-semibold ${
                cost.farmRatePerNodeHour === preset.rate &&
                cost.farmNodeSpeedMultiplier === preset.speed
                  ? 'ring-1 ring-[var(--accent-orange)]'
                  : ''
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div>
          <div className="flex justify-between text-[10px] text-[var(--text-secondary)] mb-1">
            <span>Cantidad de Nodos en Farm</span>
            <span className="font-bold tabular-nums">{cost.farmNodes} nodos</span>
          </div>
          <input
            type="range"
            min={1}
            max={128}
            step={1}
            value={cost.farmNodes}
            onChange={(e) => onUpdateCost({ farmNodes: Number(e.target.value) })}
            className="pine-slider w-full"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <span className="block text-[10px] text-[var(--text-muted)] mb-1">Velocidad/nodo</span>
            <select
              value={cost.farmNodeSpeedMultiplier}
              onChange={(e) => onUpdateCost({ farmNodeSpeedMultiplier: Number(e.target.value) })}
              className="pine-input w-full rounded-xl px-2 py-1.5 text-xs tabular-nums"
            >
              <option value={1} className="bg-[#184733]">1× (Igual)</option>
              <option value={1.5} className="bg-[#184733]">1.5×</option>
              <option value={2} className="bg-[#184733]">2× (Pro)</option>
              <option value={4} className="bg-[#184733]">4× (Multi-GPU)</option>
            </select>
          </div>
          <div>
            <span className="block text-[10px] text-[var(--text-muted)] mb-1">$/nodo-hora</span>
            <input
              type="number"
              min={0}
              step="0.1"
              value={cost.farmRatePerNodeHour}
              onChange={(e) =>
                onUpdateCost({ farmRatePerNodeHour: Math.max(0, Number(e.target.value) || 0) })
              }
              className="pine-input w-full rounded-xl px-2 py-1.5 text-xs font-semibold tabular-nums"
            />
          </div>
          <div>
            <span className="block text-[10px] text-[var(--text-muted)] mb-1">Upload/Sync %</span>
            <input
              type="number"
              min={0}
              max={50}
              step={5}
              value={cost.farmOverheadPercent}
              onChange={(e) =>
                onUpdateCost({ farmOverheadPercent: Math.max(0, Number(e.target.value) || 0) })
              }
              className="pine-input w-full rounded-xl px-2 py-1.5 text-xs font-semibold tabular-nums"
            />
          </div>
        </div>

        {/* Comparison Cards */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-black/25 p-2.5 border border-white/8">
            <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <Cpu className="w-3 h-3" />
              <span>Tu Equipo ({machines})</span>
            </div>
            <div className="text-sm font-bold tabular-nums text-white mt-1">
              {formatDuration(renderResult.totalSeconds)}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              {formatCurrency(localElec.totalCost, cost.currency)} luz
            </div>
          </div>

          <div className="rounded-xl bg-[#F26A21]/15 p-2.5 border border-[#F26A21]/35">
            <div className="flex items-center gap-1 text-[10px] text-[#FFD3B8]">
              <Cloud className="w-3 h-3" />
              <span>Cloud Farm ({cost.farmNodes})</span>
            </div>
            <div className="text-sm font-bold tabular-nums text-white mt-1">
              {formatDuration(farm.cloudSeconds)}
            </div>
            <div className="text-[11px] text-[#FFD3B8] tabular-nums font-semibold">
              {formatCurrency(farm.cloudCost, cost.currency)}
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-black/30 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
          <span className="text-[var(--text-secondary)]">{farm.recommendation}</span>
          {farm.timeSavedSeconds > 0 && (
            <span className="font-bold text-[#9CE6B8] tabular-nums flex-shrink-0">
              -{formatDuration(farm.timeSavedSeconds)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
