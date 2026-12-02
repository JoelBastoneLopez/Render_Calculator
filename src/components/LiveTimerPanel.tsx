import { Bell, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import { formatCountdownClock, formatDuration, formatEta } from '../core/calculations';
import type { TimerState } from '../core/types';
import { playCompletionChime, playKeyClick } from '../utils/sound';

interface LiveTimerPanelProps {
  timer: TimerState;
  currentCalcSeconds: number;
  currentCalcName: string;
  queueSeconds: number;
  queueCount: number;
  isExtension: boolean;
  soundEnabled: boolean;
  nowMs: number;
  onStartTimer: (seconds: number, label: string) => void;
  onPauseTimer: () => void;
  onResumeTimer: () => void;
  onResetTimer: () => void;
}

export function LiveTimerPanel({
  timer,
  currentCalcSeconds,
  currentCalcName,
  queueSeconds,
  queueCount,
  isExtension,
  soundEnabled,
  nowMs,
  onStartTimer,
  onPauseTimer,
  onResumeTimer,
  onResetTimer,
}: LiveTimerPanelProps) {
  const click = (accent = false) => playKeyClick(soundEnabled, accent);

  const liveRemaining =
    timer.status === 'running' && timer.endTimestamp
      ? Math.max(0, Math.round((timer.endTimestamp - nowMs) / 1000))
      : timer.remainingSeconds;

  const progress =
    timer.totalSeconds > 0
      ? Math.min(1, Math.max(0, (timer.totalSeconds - liveRemaining) / timer.totalSeconds))
      : 0;

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  return (
    <div className="space-y-3">
      {/* Main Timer Ring + Olive LCD */}
      <div className="frost-card rounded-2xl p-4 flex flex-col items-center text-center space-y-3">
        <div className="flex items-center justify-between w-full text-[11px]">
          <span className="font-semibold text-[var(--text-secondary)] truncate max-w-[70%]">
            {timer.status === 'idle' ? 'Timer ready' : timer.label}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[10px] text-[var(--text-secondary)]">
            <Bell className="w-3 h-3 text-[var(--accent-orange)]" />
            <span>{isExtension ? 'Badge + Chrome Alert' : 'Web Notification'}</span>
          </span>
        </div>

        {/* Progress Ring */}
        <div className="relative w-36 h-36 flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="8"
            />
            <circle
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={timer.status === 'finished' ? '#45A678' : '#F26A21'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              className="transition-[stroke-dashoffset] duration-300 ease-out"
            />
          </svg>

          <div className="absolute inset-4 rounded-full lcd-well flex flex-col items-center justify-center px-2">
            <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--lcd-ink-muted)]">
              {timer.status === 'running'
                ? 'Running'
                : timer.status === 'paused'
                  ? 'Paused'
                  : timer.status === 'finished'
                    ? 'Done!'
                    : 'Standby'}
            </span>
            <span className="text-lg font-bold tabular-display text-[#151A14] mt-0.5">
              {formatCountdownClock(liveRemaining)}
            </span>
            <span className="text-[9px] text-[var(--lcd-ink-muted)] tabular-nums">
              {Math.round(progress * 100)}%
            </span>
          </div>
        </div>

        {timer.status === 'running' && timer.endTimestamp && (
          <div className="text-xs text-[var(--text-secondary)]">
            Alert scheduled for <strong className="text-white">{formatEta(timer.endTimestamp, nowMs)}</strong>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-center gap-2 w-full">
          {timer.status === 'idle' || timer.status === 'finished' ? (
            <>
              <button
                type="button"
                disabled={currentCalcSeconds <= 0}
                onClick={() => {
                  click(true);
                  onStartTimer(currentCalcSeconds, currentCalcName || 'Current Render');
                }}
                className="tactile-orange disabled:opacity-40 flex-1 rounded-2xl py-2 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Calc ({formatDuration(currentCalcSeconds)})</span>
              </button>

              {queueCount > 0 && queueSeconds > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    click(true);
                    onStartTimer(queueSeconds, `Queue (${queueCount} shots)`);
                  }}
                  className="tactile-key flex-1 rounded-2xl py-2 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 text-[var(--accent-orange)] fill-current" />
                  <span>Queue ({formatDuration(queueSeconds)})</span>
                </button>
              )}
            </>
          ) : (
            <>
              {timer.status === 'running' ? (
                <button
                  type="button"
                  onClick={() => {
                    click();
                    onPauseTimer();
                  }}
                  className="tactile-key flex-1 rounded-2xl py-2 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Pause className="w-3.5 h-3.5" />
                  <span>Pause</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    click(true);
                    onResumeTimer();
                  }}
                  className="tactile-orange flex-1 rounded-2xl py-2 px-3 text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Resume</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  click();
                  onResetTimer();
                }}
                className="tactile-key rounded-2xl py-2 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Chime preview */}
      <div className="frost-card rounded-2xl p-3 flex items-center justify-between text-xs">
        <div className="text-[var(--text-secondary)]">
          {isExtension
            ? 'Countdown keeps running even if you close the popup.'
            : 'Plays a soft bell chime and fires a notification on completion.'}
        </div>
        <button
          type="button"
          onClick={() => playCompletionChime(true)}
          className="tactile-key rounded-xl px-2.5 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1 flex-shrink-0"
        >
          <Volume2 className="w-3.5 h-3.5 text-[var(--accent-orange)]" />
          <span>Test</span>
        </button>
      </div>
    </div>
  );
}
