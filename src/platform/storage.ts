import { createDefaultState } from '../core/calculations';
import type { AppPersistedState } from '../core/types';
import { isChromeExtension } from './env';

export const STORAGE_KEY = 'pine_render_state_v2';

function sanitizeState(raw: unknown): AppPersistedState {
  const defaults = createDefaultState();
  if (!raw || typeof raw !== 'object') return defaults;
  const candidate = raw as Partial<AppPersistedState>;
  return {
    version: 2,
    soundEnabled:
      typeof candidate.soundEnabled === 'boolean' ? candidate.soundEnabled : defaults.soundEnabled,
    calculator: { ...defaults.calculator, ...(candidate.calculator ?? {}) },
    deadline: { ...defaults.deadline, ...(candidate.deadline ?? {}) },
    cost: { ...defaults.cost, ...(candidate.cost ?? {}) },
    storage: { ...defaults.storage, ...(candidate.storage ?? {}) },
    queue: Array.isArray(candidate.queue) ? candidate.queue : defaults.queue,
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
