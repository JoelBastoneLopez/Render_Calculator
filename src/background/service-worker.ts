import { formatDurationCompact } from '../core/calculations';
import type { AppPersistedState, TimerState } from '../core/types';
import type { TimerMessage } from '../platform/notifications';
import { STORAGE_KEY } from '../platform/storage';

const ALARM_FINISH = 'render-timer-finish';
const ALARM_TICK = 'render-timer-tick';

async function updateBadge(timer: TimerState | undefined): Promise<void> {
  if (!chrome.action) return;
  if (!timer || timer.status === 'idle') {
    await chrome.action.setBadgeText({ text: '' });
    return;
  }

  if (timer.status === 'finished') {
    await chrome.action.setBadgeText({ text: '✓' });
    await chrome.action.setBadgeBackgroundColor({ color: '#1E6B48' });
    return;
  }

  const remainingSec =
    timer.status === 'running' && timer.endTimestamp
      ? Math.max(0, Math.round((timer.endTimestamp - Date.now()) / 1000))
      : timer.remainingSeconds;

  if (remainingSec <= 0 && timer.status === 'running') {
    await chrome.action.setBadgeText({ text: '✓' });
    await chrome.action.setBadgeBackgroundColor({ color: '#1E6B48' });
    return;
  }

  const compact = formatDurationCompact(remainingSec) || '0m';
  await chrome.action.setBadgeText({ text: compact });
  await chrome.action.setBadgeBackgroundColor({
    color: timer.status === 'running' ? '#F26A21' : '#587166',
  });
}

async function readState(): Promise<AppPersistedState | null> {
  const res = await chrome.storage.local.get(STORAGE_KEY);
  return (res[STORAGE_KEY] as AppPersistedState | undefined) ?? null;
}

async function persistTimer(timer: TimerState): Promise<void> {
  const current = await readState();
  if (!current) return;
  await chrome.storage.local.set({
    [STORAGE_KEY]: {
      ...current,
      timer,
    },
  });
}

async function scheduleAlarms(timer: TimerState): Promise<void> {
  await chrome.alarms.clear(ALARM_FINISH);
  await chrome.alarms.clear(ALARM_TICK);

  if (timer.status === 'running' && timer.endTimestamp && timer.endTimestamp > Date.now()) {
    chrome.alarms.create(ALARM_FINISH, { when: timer.endTimestamp });
    chrome.alarms.create(ALARM_TICK, { periodInMinutes: 1 });
  }
}

async function completeTimer(): Promise<void> {
  await chrome.alarms.clear(ALARM_TICK);
  await chrome.alarms.clear(ALARM_FINISH);
  const state = await readState();
  const label = state?.timer?.label || 'Render';
  const finishedTimer: TimerState = {
    status: 'finished',
    label,
    totalSeconds: state?.timer?.totalSeconds ?? 0,
    remainingSeconds: 0,
    endTimestamp: null,
  };
  await persistTimer(finishedTimer);
  await updateBadge(finishedTimer);

  chrome.notifications.create(`render-done-${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon-128.png',
    title: 'PineRender — Render Complete!',
    message: `"${label}" has finished its estimated render time.`,
    priority: 2,
  });
}

chrome.runtime.onMessage.addListener((message: TimerMessage, _sender, sendResponse) => {
  if (!message || !message.type) return;

  if (message.type === 'TIMER_START') {
    void (async () => {
      await persistTimer(message.timer);
      await scheduleAlarms(message.timer);
      await updateBadge(message.timer);
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (message.type === 'TIMER_PAUSE' || message.type === 'TIMER_RESET') {
    void (async () => {
      await chrome.alarms.clear(ALARM_FINISH);
      await chrome.alarms.clear(ALARM_TICK);
      await persistTimer(message.timer);
      await updateBadge(message.timer);
      sendResponse({ ok: true });
    })();
    return true;
  }
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_FINISH) {
    void completeTimer();
  } else if (alarm.name === ALARM_TICK) {
    void (async () => {
      const state = await readState();
      if (!state?.timer) return;
      if (
        state.timer.status === 'running' &&
        state.timer.endTimestamp &&
        state.timer.endTimestamp <= Date.now()
      ) {
        await completeTimer();
      } else {
        await updateBadge(state.timer);
      }
    })();
  }
});

async function restoreTimerOnBoot(): Promise<void> {
  const state = await readState();
  if (!state?.timer) return;
  if (state.timer.status === 'running' && state.timer.endTimestamp) {
    if (state.timer.endTimestamp <= Date.now()) {
      await completeTimer();
    } else {
      await scheduleAlarms(state.timer);
      await updateBadge(state.timer);
    }
  } else {
    await updateBadge(state.timer);
  }
}

chrome.runtime.onStartup.addListener(() => {
  void restoreTimerOnBoot();
});

chrome.runtime.onInstalled.addListener(() => {
  void restoreTimerOnBoot();
});
