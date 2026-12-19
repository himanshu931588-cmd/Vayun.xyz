// Vayun Skydive Extension — Background Service Worker (Manifest V3)

async function enableSidePanelBehavior() {
  try {
    if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
      await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    }
  } catch (e) {
    console.warn('sidePanel behavior setup skipped:', e);
  }
}

chrome.runtime.onInstalled.addListener(() => {
  enableSidePanelBehavior();

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'skydive-ask-selection',
      title: 'Ask Vayun Skydive about "%s"',
      contexts: ['selection']
    });
    chrome.contextMenus.create({
      id: 'skydive-open-panel',
      title: 'Open Vayun Skydive Side Panel',
      contexts: ['page', 'action']
    });
  });
});

chrome.runtime.onStartup.addListener(() => {
  enableSidePanelBehavior();
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'skydive-ask-selection' && info.selectionText) {
    await chrome.storage.local.set({ skydivePendingPrompt: info.selectionText.slice(0, 3000) });
  }
  if (tab?.windowId && chrome.sidePanel?.open) {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    } catch {
      // ignore if browser blocks programmatic open outside user gesture
    }
  }
});

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

async function ensureContentScript(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'SKYDIVE_PING' });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['content.js']
    });
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === 'CAPTURE_ACTIVE_TAB') {
      const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });
      const tab = await getActiveTab();
      sendResponse({ ok: true, screenshot: dataUrl, title: tab?.title || '', url: tab?.url || '' });
      return;
    }

    if (msg.type === 'INSPECT_ACTIVE_TAB') {
      const tab = await getActiveTab();
      if (!tab?.id || !/^https?:\/\//i.test(tab.url || '')) {
        sendResponse({ ok: false, error: 'Open a normal webpage tab (http/https) to inspect.' });
        return;
      }
      await ensureContentScript(tab.id);
      const res = await chrome.tabs.sendMessage(tab.id, { type: 'SKYDIVE_INSPECT_DOM' });
      sendResponse({ ok: true, ...res, tabId: tab.id, title: tab.title, url: tab.url });
      return;
    }

    if (msg.type === 'RUN_TAB_ACTION') {
      const tab = await getActiveTab();
      if (!tab?.id) {
        sendResponse({ ok: false, error: 'No active tab' });
        return;
      }

      if (msg.action === 'open_url') {
        const created = await chrome.tabs.create({ url: msg.url });
        sendResponse({ ok: true, output: `Opened tab: ${msg.url}`, tabId: created.id });
        return;
      }

      if (msg.action === 'close_tab') {
        await chrome.tabs.remove(tab.id);
        sendResponse({ ok: true, output: `Closed tab: ${tab.title}` });
        return;
      }

      if (!/^https?:\/\//i.test(tab.url || '')) {
        sendResponse({ ok: false, error: 'Cannot inject action on chrome:// or edge:// internal page.' });
        return;
      }

      await ensureContentScript(tab.id);
      const res = await chrome.tabs.sendMessage(tab.id, {
        type: 'SKYDIVE_DOM_ACTION',
        action: msg.action,
        selector: msg.selector,
        text: msg.text,
        direction: msg.direction,
        label: msg.label
      });
      sendResponse(res);
      return;
    }

    if (msg.type === 'GLOBAL_KILL_SWITCH') {
      const tab = await getActiveTab();
      if (tab?.id && /^https?:\/\//i.test(tab.url || '')) {
        try {
          await chrome.tabs.sendMessage(tab.id, { type: 'SKYDIVE_CLEAR_HUD' });
        } catch {
          // ignore
        }
      }
      sendResponse({ ok: true });
    }
  })().catch((err) => {
    sendResponse({ ok: false, error: err?.message || 'Extension action error' });
  });

  return true;
});
