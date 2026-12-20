// Vayun Skydive Extension — Full Chrome + Windows Bridge Service Worker (MV3)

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
      title: 'Open Vayun Skydive Control Panel',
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
      // ignore if outside user gesture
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

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg.type === 'LIST_TABS') {
      const tabs = await chrome.tabs.query({});
      sendResponse({
        ok: true,
        tabs: tabs.map((t) => ({
          id: t.id,
          windowId: t.windowId,
          title: t.title || 'New Tab',
          url: t.url || '',
          active: Boolean(t.active),
          pinned: Boolean(t.pinned),
          muted: Boolean(t.mutedInfo?.muted)
        }))
      });
      return;
    }

    if (msg.type === 'SEARCH_BOOKMARKS') {
      const q = (msg.query || '').trim();
      const items = q
        ? await chrome.bookmarks.search(q)
        : await chrome.bookmarks.getRecent(16);
      sendResponse({
        ok: true,
        bookmarks: items
          .filter((b) => b.url)
          .slice(0, 20)
          .map((b) => ({ id: b.id, title: b.title || b.url, url: b.url }))
      });
      return;
    }

    if (msg.type === 'TAB_CONTROL') {
      const action = msg.action;
      const targetTab = msg.tabId ? await chrome.tabs.get(msg.tabId).catch(() => null) : await getActiveTab();

      if (action === 'new_tab') {
        const created = await chrome.tabs.create({ url: msg.url || 'chrome://newtab' });
        sendResponse({ ok: true, output: `Opened new tab`, tabId: created.id });
        return;
      }

      if (action === 'incognito') {
        await chrome.windows.create({ incognito: true, url: msg.url || undefined });
        sendResponse({ ok: true, output: 'Opened Incognito Chrome window' });
        return;
      }

      if (action === 'open_chrome_page') {
        await chrome.tabs.create({ url: msg.url });
        sendResponse({ ok: true, output: `Opened ${msg.url}` });
        return;
      }

      if (!targetTab?.id) {
        sendResponse({ ok: false, error: 'Target tab not found' });
        return;
      }

      if (action === 'switch') {
        await chrome.windows.update(targetTab.windowId, { focused: true });
        await chrome.tabs.update(targetTab.id, { active: true });
        sendResponse({ ok: true, output: `Switched to "${targetTab.title}"` });
        return;
      }

      if (action === 'close') {
        await chrome.tabs.remove(targetTab.id);
        sendResponse({ ok: true, output: `Closed tab "${targetTab.title}"` });
        return;
      }

      if (action === 'reload') {
        await chrome.tabs.reload(targetTab.id, { bypassCache: Boolean(msg.hard) });
        sendResponse({ ok: true, output: `Reloaded "${targetTab.title}"` });
        return;
      }

      if (action === 'back') {
        await chrome.tabs.goBack(targetTab.id).catch(() => {});
        sendResponse({ ok: true, output: 'Navigated Back' });
        return;
      }

      if (action === 'forward') {
        await chrome.tabs.goForward(targetTab.id).catch(() => {});
        sendResponse({ ok: true, output: 'Navigated Forward' });
        return;
      }

      if (action === 'toggle_mute') {
        const nextMuted = typeof msg.muted === 'boolean' ? msg.muted : !targetTab.mutedInfo?.muted;
        await chrome.tabs.update(targetTab.id, { muted: nextMuted });
        sendResponse({ ok: true, output: nextMuted ? `Muted "${targetTab.title}"` : `Unmuted "${targetTab.title}"` });
        return;
      }

      if (action === 'toggle_pin') {
        const nextPin = typeof msg.pinned === 'boolean' ? msg.pinned : !targetTab.pinned;
        await chrome.tabs.update(targetTab.id, { pinned: nextPin });
        sendResponse({ ok: true, output: nextPin ? `Pinned tab` : `Unpinned tab` });
        return;
      }

      if (action === 'duplicate') {
        await chrome.tabs.duplicate(targetTab.id);
        sendResponse({ ok: true, output: `Duplicated "${targetTab.title}"` });
        return;
      }

      if (action === 'zoom_in' || action === 'zoom_out' || action === 'zoom_reset') {
        const cur = await chrome.tabs.getZoom(targetTab.id);
        const next = action === 'zoom_reset' ? 1 : action === 'zoom_in' ? Math.min(2.5, cur + 0.15) : Math.max(0.5, cur - 0.15);
        await chrome.tabs.setZoom(targetTab.id, next);
        sendResponse({ ok: true, output: `Tab zoom set to ${Math.round(next * 100)}%` });
        return;
      }

      if (action === 'close_other_tabs') {
        const all = await chrome.tabs.query({ currentWindow: true });
        const toClose = all.filter((t) => t.id !== targetTab.id && !t.pinned).map((t) => t.id);
        if (toClose.length > 0) await chrome.tabs.remove(toClose);
        sendResponse({ ok: true, output: `Closed ${toClose.length} other unpinned tab(s)` });
        return;
      }
    }

    if (msg.type === 'CAPTURE_ACTIVE_TAB') {
      const tab = await getActiveTab();
      const tabUrl = tab?.url || '';
      if (!tab || /^(chrome|edge|about|devtools|chrome-extension):/i.test(tabUrl)) {
        sendResponse({ ok: false, error: 'Cannot capture restricted browser internal pages (open any https:// tab).' });
        return;
      }
      const dataUrl = await chrome.tabs.captureVisibleTab(null, { format: 'png' });
      sendResponse({ ok: true, screenshot: dataUrl, title: tab?.title || '', url: tabUrl });
      return;
    }

    if (msg.type === 'INSPECT_ACTIVE_TAB') {
      const tab = await getActiveTab();
      if (!tab?.id || !/^https?:\/\//i.test(tab.url || '')) {
        sendResponse({ ok: false, error: 'Open a normal webpage tab (http/https) to inspect DOM.' });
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
        sendResponse({ ok: false, error: 'Cannot inject script on chrome:// or edge:// internal page.' });
        return;
      }

      await ensureContentScript(tab.id);
      const res = await chrome.tabs.sendMessage(tab.id, {
        type: 'SKYDIVE_DOM_ACTION',
        action: msg.action,
        selector: msg.selector,
        text: msg.text,
        pressEnter: Boolean(msg.pressEnter),
        direction: msg.direction,
        label: msg.label
      });
      sendResponse(res);
      return;
    }

    if (msg.type === 'SKYDIVE_ESC_KILL') {
      const tab = await getActiveTab();
      if (tab?.id && /^https?:\/\//i.test(tab.url || '')) {
        try {
          await chrome.tabs.sendMessage(tab.id, { type: 'SKYDIVE_CLEAR_HUD' });
        } catch {
          // ignore
        }
      }
      try {
        chrome.runtime.sendMessage({ type: 'SKYDIVE_ESC_BROADCAST' }).catch(() => {});
      } catch {
        // ignore if sidepanel closed
      }
      for (const base of ['http://localhost:3000', 'http://127.0.0.1:5000']) {
        try {
          const res = await fetch(`${base}/api/skydive/kill-switch`, {
            method: 'GET',
            signal: AbortSignal.timeout(700)
          });
          if (res.ok) break;
        } catch {
          // ignore if local server offline
        }
      }
      sendResponse({ ok: true, killed: true });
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
