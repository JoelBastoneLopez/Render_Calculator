import type { TimerState } from '../core/types';
import { isChromeExtension } from './env';

export type TimerMessage =
  | { type: 'TIMER_START'; timer: TimerState }
  | { type: 'TIMER_PAUSE'; timer: TimerState }
  | { type: 'TIMER_RESET'; timer: TimerState };

export async function syncTimerWithPlatform(
  type: TimerMessage['type'],
  timer: TimerState,
): Promise<void> {
  if (isChromeExtension() && chrome.runtime?.sendMessage) {
    try {
      await chrome.runtime.sendMessage({ type, timer } satisfies TimerMessage);
    } catch {
      // Background worker may wake up cleanly on next message
    }
    return;
  }

  if (type === 'TIMER_START' && typeof Notification !== 'undefined') {
    if (Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore denied permissions
      }
    }
  }
}

export function notifyWebRenderFinished(label: string): void {
  if (isChromeExtension()) return;
  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    try {
      new Notification('PineRender — ¡Render completado!', {
        body: `"${label}" ha finalizado según el tiempo estimado.`,
        icon: './icons/icon-192.png',
      });
    } catch {
      // Ignore environments where Notification constructor is restricted
    }
  }
}
