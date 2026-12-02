import {
  CURRENCY_SYMBOLS,
  OUTPUT_FORMATS,
  RESOLUTIONS,
  createDefaultState,
} from '../core/calculations';
import type {
  AppPersistedState,
  CurrencyCode,
  FrameInputMode,
  OutputFormatKey,
  ResolutionKey,
  TimeUnit,
} from '../core/types';
import { isChromeExtension } from './env';

export const STORAGE_KEY = 'pine_render_state_v2';

const VALID_TIME_UNITS = new Set<TimeUnit>(['sec', 'min', 'hr']);
const VALID_FRAME_MODES = new Set<FrameInputMode>(['count', 'range', 'duration']);

function pickValid<T extends string>(val: unknown, validMap: Record<T, unknown>, fallback: T): T {
  return typeof val === 'string' && val in validMap ? (val as T) : fallback;
}

function sanitizeState(raw: unknown): AppPersistedState {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') return defaults;
  const candidate = raw as Partial<AppPersistedState>;
  const calc = { ...defaults.calculator, ...(candidate.calculator ?? {}) };
  const cost = { ...defaults.cost, ...(candidate.cost ?? {}) };
  const storage = { ...defaults.storage, ...(candidate.storage ?? {}) };

  calc.baseResolution = pickValid<ResolutionKey>(
    calc.baseResolution,
    RESOLUTIONS,
    defaults.calculator.baseResolution,
  );
  calc.targetResolution = pickValid<ResolutionKey>(
    calc.targetResolution,
    RESOLUTIONS,
    defaults.calculator.targetResolution,
  );
  calc.timeUnit = VALID_TIME_UNITS.has(calc.timeUnit) ? calc.timeUnit : defaults.calculator.timeUnit;
  calc.frameMode = VALID_FRAME_MODES.has(calc.frameMode)
    ? calc.frameMode
    : defaults.calculator.frameMode;

  cost.currency = pickValid<CurrencyCode>(cost.currency, CURRENCY_SYMBOLS, defaults.cost.currency);
  storage.format = pickValid<OutputFormatKey>(
    storage.format,
    OUTPUT_FORMATS,
    defaults.storage.format,
  );

  const queue = Array.isArray(candidate.queue)
    ? candidate.queue.filter(
        (item) =>
          item &&
          typeof item === 'object' &&
          typeof item.id === 'string' &&
          item.resolution in RESOLUTIONS &&
          item.format in OUTPUT_FORMATS,
      )
    : defaults.queue;

  return {
    version: 2,
    soundEnabled:
      typeof candidate.soundEnabled === 'boolean' ? candidate.soundEnabled : defaults.soundEnabled,
    calculator: calc,
    deadline: { ...defaults.deadline, ...(candidate.deadline ?? {}) },
    cost,
    storage,
    queue,
    timer: { ...defaults.timer, ...(candidate.timer ?? {}) },
  };
}

export async function loadAppState(): Promise<AppPersistedState> {
  if (isChromeExtension() && chrome.storage?.local) {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      return sanitizeState(result[STORAGE_KEY]);
    } catch {
      return createDefaultState();
    }
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? sanitizeState(JSON.parse(raw)) : createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export async function saveAppState(state: AppPersistedState): Promise<void> {
  if (isChromeExtension() && chrome.storage?.local) {
    try {
      await chrome.storage.local.set({ [STORAGE_KEY]: state });
      return;
    } catch {
      // fallback below
    }
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function subscribeStorageChanges(
  onUpdate: (nextState: AppPersistedState) => void,
): () => void {
  if (isChromeExtension() && chrome.storage?.onChanged) {
    const listener = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string,
    ) => {
      if (areaName === 'local' && changes[STORAGE_KEY]?.newValue) {
        onUpdate(sanitizeState(changes[STORAGE_KEY].newValue));
      }
    };
    chrome.storage.onChanged.addListener(listener);
    return () => chrome.storage.onChanged.removeListener(listener);
  }

  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue) {
      try {
        onUpdate(sanitizeState(JSON.parse(e.newValue)));
      } catch {
        // ignore invalid json
      }
    }
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
