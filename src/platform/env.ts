import type { ViewMode } from '../core/types';

export function isChromeExtension(): boolean {
  if (typeof location !== 'undefined' && location.protocol) {
    if (location.protocol !== 'chrome-extension:') return false;
  }
  return (
    typeof chrome !== 'undefined' &&
    typeof chrome.runtime !== 'undefined' &&
    typeof chrome.runtime.id === 'string' &&
    chrome.runtime.id.length > 0
  );
}

export function getViewMode(): ViewMode {
  const attr = document.documentElement.getAttribute('data-view');
  if (attr === 'popup' || attr === 'sidepanel' || attr === 'web') {
    return attr;
  }
  return isChromeExtension() ? 'popup' : 'web';
}

export async function openExtensionSidePanel(): Promise<boolean> {
  if (!isChromeExtension() || !chrome.sidePanel?.open) return false;
  try {
    const win = await chrome.windows.getCurrent();
    if (win.id !== undefined) {
      await chrome.sidePanel.open({ windowId: win.id });
      return true;
    }
  } catch {
    // Ignore if browser version restricts sidePanel.open
  }
  return false;
}
