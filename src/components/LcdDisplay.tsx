import { Check, Copy } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import { formatDuration, formatEta } from '../core/calculations';
import type { DeadlineResult, OverheadPercent, RenderResult } from '../core/types';

interface LcdDisplayProps {
  renderResult: RenderResult;
  machines: number;
  overheadPercent: OverheadPercent;
  whatIfEnabled: boolean;
  deadlineResult: DeadlineResult | null;
  nowMs: number;
  onCopySummary: () => void;
  compact?: boolean;
}

export function LcdDisplay({
  renderResult,
  machines,
  overheadPercent,
  whatIfEnabled,
  deadlineResult,
  nowMs,
  onCopySummary,
  compact = false,
}: LcdDisplayProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopySummary();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const formattedTotal = formatDuration(renderResult.totalSeconds);
  const formattedEta = formatEta(renderResult.finishTimestamp, nowMs);
  const deltaMin = Math.round(renderResult.deltaSeconds / 60);

  return (
    <div className={`lcd-well rounded-2xl ${compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5'}`}>
      {/* Top micro indicators inside LCD */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-semibold tracking-wider uppercase text-[var(--lcd-ink-muted)]">
        <div className="flex items-center gap-1.5">
          <span className="tabular-nums">{renderResult.effectiveFrames.toLocaleString('en-US')} f</span>
          <span>·</span>
          <span className="tabular-nums">
            {machines} {machines === 1 ? 'Node' : 'Nodes'}
          </span>
          {overheadPercent > 0 && (
            <span className="rounded px-1 py-0.2 bg-[#161c17]/12 text-[#161c17]">
              +{overheadPercent}%
            </span>
          )}
          {whatIfEnabled && (
            <span className="rounded px-1 py-0.2 bg-[#f26a21]/25 text-[#612200] font-bold">
              WHAT-IF
            </span>
          )}
        </div>

        {deadlineResult && (
          <span
            className={`rounded px-1.5 py-0.2 font-bold ${
              deadlineResult.onTrack
                ? 'bg-[#184733]/20 text-[#123928]'
                : 'bg-[#d9381e]/25 text-[#5e1206]'
            }`}
          >
            {deadlineResult.onTrack ? 'ON TRACK' : 'OVER DEADLINE'}
          </span>
        )}
      </div>

      {/* Main LCD Readout */}
      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <motion.div
          key={formattedTotal}
          initial={{ opacity: 0.72, y: 2 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', bounce: 0, duration: 0.22 }}
          className={`tabular-display font-bold tracking-tight text-[#151A14] ${
            compact ? 'text-[1.75rem]' : 'text-[2.1rem]'
          }`}
        >
          {formattedTotal}
        </motion.div>

        {whatIfEnabled && Math.abs(deltaMin) >= 1 && (
          <span
            className={`text-xs font-bold tabular-nums px-1.5 py-0.5 rounded ${
              deltaMin > 0
                ? 'bg-[#612200]/12 text-[#5c2000]'
                : 'bg-[#184733]/20 text-[#113525]'
            }`}
          >
            {deltaMin > 0
              ? `+${formatDuration(renderResult.deltaSeconds)}`
              : `-${formatDuration(Math.abs(renderResult.deltaSeconds))}`}
          </span>
        )}
      </div>

      {/* Bottom ETA & Copy bar */}
      <div className="mt-2 flex items-center justify-between border-t border-[#161c17]/15 pt-1.5 text-[11px] font-medium text-[#161c17]/85">
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate font-semibold">ETA: {formattedEta}</span>
          <span className="hidden sm:inline text-[#161c17]/55 tabular-nums">
            ({renderResult.framesPerHour.toFixed(1)} f/h)
          </span>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          title="Copy summary"
          className="relative z-10 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold bg-[#161c17]/10 hover:bg-[#161c17]/18 active:scale-95 transition"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
    </div>
  );
}
