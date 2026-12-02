export type TimeUnit = 'sec' | 'min' | 'hr';
export type FrameInputMode = 'count' | 'range' | 'duration';
export type ResolutionKey = '720p' | '1080p' | '1440p' | '4k_uhd' | '4k_dci' | '8k';
export type OutputFormatKey =
  | 'png8'
  | 'png16'
  | 'exr16_dwaa'
  | 'exr16_zip'
  | 'exr32_multi'
  | 'mp4';
export type CurrencyCode = 'USD' | 'ARS' | 'EUR' | 'MXN' | 'CLP';
export type OverheadPercent = 0 | 10 | 15;
export type ViewMode = 'popup' | 'sidepanel' | 'web';

export interface CalculatorState {
  name: string;
  timePerFrame: number;
  timeUnit: TimeUnit;
  frameMode: FrameInputMode;
  frameCount: number;
  frameStart: number;
  frameEnd: number;
  durationSec: number;
  fps: number;
  machines: number;
  startMode: 'now' | 'custom';
  customStartIso: string;
  overheadPercent: OverheadPercent;
  whatIfEnabled: boolean;
  baseResolution: ResolutionKey;
  targetResolution: ResolutionKey;
  sampleMultiplier: number;
}

export interface DeadlineState {
  enabled: boolean;
  targetIso: string;
}

export interface CostConfig {
  wattsPerMachine: number;
  electricityRate: number;
  currency: CurrencyCode;
  farmNodes: number;
  farmNodeSpeedMultiplier: number;
  farmRatePerNodeHour: number;
  farmOverheadPercent: number;
}

export interface StorageConfig {
  format: OutputFormatKey;
  aovPasses: number;
  freeSpaceWarningGb: number;
}

export interface QueueItem {
  id: string;
  name: string;
  enabled: boolean;
  frames: number;
  timePerFrameSec: number;
  machines: number;
  overheadPercent: OverheadPercent;
  resolution: ResolutionKey;
  format: OutputFormatKey;
  aovPasses: number;
  totalSeconds: number;
  diskGb: number;
  electricityCost: number;
  createdAt: number;
}

export interface TimerState {
  status: 'idle' | 'running' | 'paused' | 'finished';
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  endTimestamp: number | null;
}

export interface AppPersistedState {
  version: 2;
  soundEnabled: boolean;
  calculator: CalculatorState;
  deadline: DeadlineState;
  cost: CostConfig;
  storage: StorageConfig;
  queue: QueueItem[];
  timer: TimerState;
}

export interface RenderResult {
  effectiveFrames: number;
  baseTimePerFrameSec: number;
  simulatedTimePerFrameSec: number;
  totalSeconds: number;
  baseTotalSeconds: number;
  singleMachineTotalSeconds: number;
  deltaSeconds: number;
  startTimestamp: number;
  finishTimestamp: number;
  framesPerHour: number;
}

export interface DeadlineResult {
  availableSeconds: number;
  onTrack: boolean;
  marginSeconds: number;
  maxSecondsPerFrame: number;
  requiredMachines: number;
  optimizationNeededPercent: number;
}

export interface ElectricityResult {
  totalKwh: number;
  totalCost: number;
}

export interface FarmComparisonResult {
  cloudSeconds: number;
  cloudHours: number;
  cloudCost: number;
  timeSavedSeconds: number;
  costDelta: number;
  recommendation: string;
}

export interface DiskUsageResult {
  mbPerFrame: number;
  totalMb: number;
  totalGb: number;
  exceedsFreeSpace: boolean;
}

export interface QueueChainedItem extends QueueItem {
  chainedStartTimestamp: number;
  chainedFinishTimestamp: number;
}

export interface QueueSummary {
  activeCount: number;
  totalCount: number;
  totalFrames: number;
  totalSeconds: number;
  totalDiskGb: number;
  totalElectricityCost: number;
  startTimestamp: number;
  finalFinishTimestamp: number;
  chainedItems: QueueChainedItem[];
}
