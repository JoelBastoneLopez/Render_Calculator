import type {
  AppPersistedState,
  CalculatorState,
  CostConfig,
  CurrencyCode,
  DeadlineResult,
  DiskUsageResult,
  ElectricityResult,
  FarmComparisonResult,
  OutputFormatKey,
  QueueChainedItem,
  QueueItem,
  QueueSummary,
  RenderResult,
  ResolutionKey,
  TimeUnit,
} from './types';

export const RESOLUTIONS: Record<
  ResolutionKey,
  { label: string; shortLabel: string; width: number; height: number }
> = {
  '720p': { label: 'HD 720p (1280×720)', shortLabel: '720p', width: 1280, height: 720 },
  '1080p': { label: 'Full HD 1080p (1920×1080)', shortLabel: '1080p', width: 1920, height: 1080 },
  '1440p': { label: 'QHD 1440p (2560×1440)', shortLabel: '1440p', width: 2560, height: 1440 },
  '4k_uhd': { label: '4K UHD (3840×2160)', shortLabel: '4K UHD', width: 3840, height: 2160 },
  '4k_dci': { label: '4K DCI (4096×2160)', shortLabel: '4K DCI', width: 4096, height: 2160 },
  '8k': { label: '8K UHD (7680×4320)', shortLabel: '8K', width: 7680, height: 4320 },
};

export const OUTPUT_FORMATS: Record<
  OutputFormatKey,
  {
    label: string;
    shortLabel: string;
    description: string;
    bytesPerPixel: number;
    supportsAov: boolean;
    isVideo?: boolean;
    defaultBitrateMbps?: number;
  }
> = {
  png8: {
    label: 'PNG 8-bit',
    shortLabel: 'PNG 8b',
    description: 'RGBA comprimido sin pérdida',
    bytesPerPixel: 1.45,
    supportsAov: false,
  },
  png16: {
    label: 'PNG 16-bit',
    shortLabel: 'PNG 16b',
    description: 'Mayor rango tonal para post',
    bytesPerPixel: 2.9,
    supportsAov: false,
  },
  exr16_dwaa: {
    label: 'EXR 16-bit DWAA',
    shortLabel: 'EXR DWAA',
    description: 'Estándar VFX compacto (half-float)',
    bytesPerPixel: 1.95,
    supportsAov: true,
  },
  exr16_zip: {
    label: 'EXR 16-bit ZIP',
    shortLabel: 'EXR ZIP',
    description: 'Half-float sin pérdida',
    bytesPerPixel: 4.1,
    supportsAov: true,
  },
  exr32_multi: {
    label: 'EXR 32-bit Multi-pass',
    shortLabel: 'EXR 32b',
    description: 'Full-float + múltiples pases AOV',
    bytesPerPixel: 9.2,
    supportsAov: true,
  },
  mp4: {
    label: 'MP4 H.264 / H.265',
    shortLabel: 'MP4',
    description: 'Entrega directa (según FPS y res)',
    bytesPerPixel: 0.1,
    supportsAov: false,
    isVideo: true,
    defaultBitrateMbps: 35,
  },
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, { symbol: string; decimals: number }> = {
  USD: { symbol: '$', decimals: 2 },
  EUR: { symbol: '€', decimals: 2 },
  ARS: { symbol: 'ARS $', decimals: 0 },
  MXN: { symbol: 'MXN $', decimals: 2 },
  CLP: { symbol: 'CLP $', decimals: 0 },
};

export function toLocalDateTimeInputValue(timestampMs: number): string {
  const d = new Date(timestampMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function createDefaultState(nowMs = Date.now()): AppPersistedState {
  return {
    version: 2,
    soundEnabled: true,
    calculator: {
      name: 'Plano Principal',
      timePerFrame: 2.5,
      timeUnit: 'min',
      frameMode: 'count',
      frameCount: 240,
      frameStart: 1001,
      frameEnd: 1240,
      durationSec: 10,
      fps: 24,
      machines: 1,
      startMode: 'now',
      customStartIso: toLocalDateTimeInputValue(nowMs),
      overheadPercent: 10,
      whatIfEnabled: false,
      baseResolution: '1080p',
      targetResolution: '1080p',
      sampleMultiplier: 1,
    },
    deadline: {
      enabled: false,
      targetIso: toLocalDateTimeInputValue(nowMs + 12 * 3600 * 1000),
    },
    cost: {
      wattsPerMachine: 450,
      electricityRate: 0.15,
      currency: 'USD',
      farmNodes: 12,
      farmNodeSpeedMultiplier: 2,
      farmRatePerNodeHour: 1.2,
      farmOverheadPercent: 10,
    },
    storage: {
      format: 'exr16_dwaa',
      aovPasses: 1,
      freeSpaceWarningGb: 50,
    },
    queue: [],
    timer: {
      status: 'idle',
      label: 'Plano Principal',
      totalSeconds: 0,
      remainingSeconds: 0,
      endTimestamp: null,
    },
  };
}

export function toSeconds(value: number, unit: TimeUnit): number {
  const safe = Number.isFinite(value) && value > 0 ? value : 0;
  if (unit === 'min') return safe * 60;
  if (unit === 'hr') return safe * 3600;
  return safe;
}

export function resolveFrameCount(state: CalculatorState): number {
  if (state.frameMode === 'range') {
    const start = Math.round(Number.isFinite(state.frameStart) ? state.frameStart : 1);
    const end = Math.round(Number.isFinite(state.frameEnd) ? state.frameEnd : start);
    return Math.max(1, Math.abs(end - start) + 1);
  }
  if (state.frameMode === 'duration') {
    const dur = Number.isFinite(state.durationSec) && state.durationSec > 0 ? state.durationSec : 1;
    const fps = Number.isFinite(state.fps) && state.fps > 0 ? state.fps : 24;
    return Math.max(1, Math.ceil(dur * fps));
  }
  return Math.max(1, Math.round(Number.isFinite(state.frameCount) && state.frameCount > 0 ? state.frameCount : 1));
}

export function getResolutionScaleFactor(base: ResolutionKey, target: ResolutionKey): number {
  const b = RESOLUTIONS[base];
  const t = RESOLUTIONS[target];
  return (t.width * t.height) / (b.width * b.height);
}

export function resolveStartTimestamp(state: CalculatorState, nowMs = Date.now()): number {
  if (state.startMode === 'custom' && state.customStartIso) {
    const parsed = Date.parse(state.customStartIso);
    if (Number.isFinite(parsed)) return parsed;
  }
  return nowMs;
}

export function calculateRender(state: CalculatorState, nowMs = Date.now()): RenderResult {
  const effectiveFrames = resolveFrameCount(state);
  const machines = Math.max(1, Math.round(Number.isFinite(state.machines) ? state.machines : 1));
  const rawPerFrameSec = toSeconds(state.timePerFrame, state.timeUnit);
  const overheadFactor = 1 + state.overheadPercent / 100;
  const baseTimePerFrameSec = rawPerFrameSec * overheadFactor;

  const whatIfFactor = state.whatIfEnabled
    ? getResolutionScaleFactor(state.baseResolution, state.targetResolution) *
      Math.max(0.1, state.sampleMultiplier)
    : 1;

  const simulatedTimePerFrameSec = baseTimePerFrameSec * whatIfFactor;
  const baseTotalSeconds = (baseTimePerFrameSec * effectiveFrames) / machines;
  const totalSeconds = (simulatedTimePerFrameSec * effectiveFrames) / machines;
  const singleMachineTotalSeconds = simulatedTimePerFrameSec * effectiveFrames;
  const deltaSeconds = totalSeconds - baseTotalSeconds;

  const startTimestamp = resolveStartTimestamp(state, nowMs);
  const finishTimestamp = startTimestamp + totalSeconds * 1000;
  const framesPerHour = totalSeconds > 0 ? (effectiveFrames / totalSeconds) * 3600 : 0;

  return {
    effectiveFrames,
    baseTimePerFrameSec,
    simulatedTimePerFrameSec,
    totalSeconds,
    baseTotalSeconds,
    singleMachineTotalSeconds,
    deltaSeconds,
    startTimestamp,
    finishTimestamp,
    framesPerHour,
  };
}

export function calculateDeadline(
  totalSeconds: number,
  effectiveFrames: number,
  timePerFrameSec: number,
  machines: number,
  startMs: number,
  targetMs: number,
): DeadlineResult {
  const safeMachines = Math.max(1, Math.round(machines));
  const safeFrames = Math.max(1, effectiveFrames);
  const availableSeconds = Math.max(0, (targetMs - startMs) / 1000);
  const marginSeconds = availableSeconds - totalSeconds;
  const onTrack = marginSeconds >= 0 && availableSeconds > 0;

  const maxSecondsPerFrame =
    availableSeconds > 0 ? (availableSeconds * safeMachines) / safeFrames : 0;

  const totalSingleMachineSeconds = timePerFrameSec * safeFrames;
  const requiredMachines =
    availableSeconds > 0
      ? Math.max(1, Math.ceil(totalSingleMachineSeconds / availableSeconds))
      : Number.POSITIVE_INFINITY;

  const optimizationNeededPercent =
    totalSeconds > 0 && marginSeconds < 0
      ? Math.min(99.9, Math.max(0, ((totalSeconds - availableSeconds) / totalSeconds) * 100))
      : 0;

  return {
    availableSeconds,
    onTrack,
    marginSeconds,
    maxSecondsPerFrame,
    requiredMachines,
    optimizationNeededPercent,
  };
}

export function calculateElectricity(
  totalSeconds: number,
  machines: number,
  wattsPerMachine: number,
  ratePerKwh: number,
): ElectricityResult {
  const safeMachines = Math.max(1, Math.round(machines));
  const safeWatts = Math.max(0, Number.isFinite(wattsPerMachine) ? wattsPerMachine : 0);
  const safeRate = Math.max(0, Number.isFinite(ratePerKwh) ? ratePerKwh : 0);
  const hours = Math.max(0, totalSeconds) / 3600;
  const totalKwh = (safeWatts * safeMachines * hours) / 1000;
  const totalCost = totalKwh * safeRate;
  return { totalKwh, totalCost };
}

export function calculateFarmComparison(
  singleMachineTotalSeconds: number,
  localTotalSeconds: number,
  localElectricCost: number,
  costConfig: CostConfig,
): FarmComparisonResult {
  const nodes = Math.max(1, Math.round(costConfig.farmNodes));
  const speed = Math.max(0.5, costConfig.farmNodeSpeedMultiplier);
  const overhead = 1 + Math.max(0, costConfig.farmOverheadPercent) / 100;

  const cloudSeconds = (singleMachineTotalSeconds / (nodes * speed)) * overhead;
  const cloudHours = cloudSeconds / 3600;
  const cloudCost = cloudHours * nodes * Math.max(0, costConfig.farmRatePerNodeHour);
  const timeSavedSeconds = localTotalSeconds - cloudSeconds;
  const costDelta = cloudCost - localElectricCost;

  let recommendation = 'Equilibrado';
  if (cloudSeconds <= 0 || localTotalSeconds <= 0) {
    recommendation = 'Configura un tiempo válido';
  } else if (cloudCost === 0 && timeSavedSeconds > 0) {
    recommendation = 'Farm gratuita más rápida';
  } else if (timeSavedSeconds > 3600 * 4 && costDelta < 25) {
    recommendation = 'Conviene Farm (gran ahorro de tiempo)';
  } else if (localTotalSeconds <= 3600 * 3) {
    recommendation = 'Conviene Local (render corto y económico)';
  } else if (timeSavedSeconds > 0) {
    recommendation = 'Farm si el deadline es ajustado';
  } else {
    recommendation = 'Tu equipo local iguala o supera esta farm';
  }

  return {
    cloudSeconds,
    cloudHours,
    cloudCost,
    timeSavedSeconds,
    costDelta,
    recommendation,
  };
}

export function calculateDiskUsage(
  frames: number,
  resolution: ResolutionKey,
  format: OutputFormatKey,
  fps: number,
  aovPasses: number,
  freeSpaceWarningGb = 50,
): DiskUsageResult {
  const safeFrames = Math.max(1, Math.round(frames));
  const res = RESOLUTIONS[resolution];
  const fmt = OUTPUT_FORMATS[format];
  const pixels = res.width * res.height;

  let mbPerFrame = 0;
  if (fmt.isVideo) {
    const resScale = pixels / (1920 * 1080);
    const bitrateMbps = (fmt.defaultBitrateMbps ?? 35) * Math.max(0.5, resScale);
    const safeFps = Math.max(1, fps);
    mbPerFrame = bitrateMbps / 8 / safeFps;
  } else {
    const passes = fmt.supportsAov ? Math.max(1, Math.round(aovPasses)) : 1;
    const passMultiplier = format === 'exr32_multi' ? passes : 1 + (passes - 1) * 0.55;
    mbPerFrame = (pixels * fmt.bytesPerPixel * passMultiplier) / (1024 * 1024);
  }

  const totalMb = mbPerFrame * safeFrames;
  const totalGb = totalMb / 1024;
  return {
    mbPerFrame,
    totalMb,
    totalGb,
    exceedsFreeSpace: freeSpaceWarningGb > 0 && totalGb >= freeSpaceWarningGb,
  };
}

export function calculateQueueSummary(items: QueueItem[], startMs = Date.now()): QueueSummary {
  let cursor = startMs;
  let totalFrames = 0;
  let totalSeconds = 0;
  let totalDiskGb = 0;
  let totalElectricityCost = 0;
  let activeCount = 0;

  const chainedItems: QueueChainedItem[] = items.map((item) => {
    if (!item.enabled) {
      return {
        ...item,
        chainedStartTimestamp: cursor,
        chainedFinishTimestamp: cursor,
      };
    }
    activeCount += 1;
    const itemStart = cursor;
    const itemEnd = cursor + item.totalSeconds * 1000;
    cursor = itemEnd;
    totalFrames += item.frames;
    totalSeconds += item.totalSeconds;
    totalDiskGb += item.diskGb;
    totalElectricityCost += item.electricityCost;
    return {
      ...item,
      chainedStartTimestamp: itemStart,
      chainedFinishTimestamp: itemEnd,
    };
  });

  return {
    activeCount,
    totalCount: items.length,
    totalFrames,
    totalSeconds,
    totalDiskGb,
    totalElectricityCost,
    startTimestamp: startMs,
    finalFinishTimestamp: cursor,
    chainedItems,
  };
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0s';
  const rounded = Math.round(totalSeconds);
  const days = Math.floor(rounded / 86400);
  const hours = Math.floor((rounded % 86400) / 3600);
  const minutes = Math.floor((rounded % 3600) / 60);
  const seconds = rounded % 60;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0 || days > 0) parts.push(`${hours}h`);
  if (minutes > 0 || hours > 0 || days > 0) parts.push(`${minutes}m`);
  if (days === 0) parts.push(`${seconds}s`);
  return parts.join(' ');
}

export function formatCountdownClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function formatDurationCompact(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '';
  if (totalSeconds < 60) return '<1m';
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.round(totalSeconds / 3600);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(totalSeconds / 86400);
  return `${days}d`;
}

export function formatEta(timestampMs: number, nowMs = Date.now()): string {
  const target = new Date(timestampMs);
  const now = new Date(nowMs);

  const timeStr = target.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = Math.round((dayStart(target) - dayStart(now)) / 86400000);

  if (dayDiff === 0) return `Hoy · ${timeStr}`;
  if (dayDiff === 1) return `Mañana · ${timeStr}`;

  const datePart = target.toLocaleDateString('es-AR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
  return `${datePart} · ${timeStr}`;
}

export function formatStorage(gb: number): string {
  if (!Number.isFinite(gb) || gb <= 0) return '0 MB';
  if (gb < 1) return `${Math.round(gb * 1024)} MB`;
  if (gb >= 1024) return `${(gb / 1024).toFixed(2)} TB`;
  return `${gb.toFixed(gb >= 100 ? 0 : 1)} GB`;
}

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  const cfg = CURRENCY_SYMBOLS[currency];
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${cfg.symbol}${safe.toFixed(cfg.decimals)}`;
}
