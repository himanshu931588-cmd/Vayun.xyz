const statusEl = document.getElementById('popup-status');

async function runPopupCommand(cmd) {
  if (!cmd) return;
  const lower = cmd.toLowerCase();
  statusEl.textContent = `Running "${cmd}"...`;

  const tabRoutes = [
    ['new tab', 'new_tab'],
    ['incognito', 'incognito'],
    ['mute', 'toggle_mute'],
    ['reload', 'reload'],
    ['close tab', 'close']
  ];
  for (const [needle, action] of tabRoutes) {
    if (lower.includes(needle)) {
      const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action });
      statusEl.textContent = r?.ok ? `Chrome: ${r.output || action}` : (r?.error || 'Tab command failed');
      return;
    }
  }

  const stored = await chrome.storage.local.get(['skydiveBridgeUrl', 'skydiveKeys']);
  const bridges = [stored.skydiveBridgeUrl, 'http://localhost:3000', 'http://127.0.0.1:5000'].filter(Boolean);
  for (const base of bridges) {
    try {
      const planRes = await fetch(`${base}/api/skydive/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: cmd,
          modelId: 'auto-smart',
          apiKeys: stored.skydiveKeys || {}
        }),
        signal: AbortSignal.timeout(2500)
      });
      if (planRes.ok) {
        const plan = await planRes.json();
        for (const step of plan.steps || []) {
          if (step.safety?.verdict === 'BLOCKED') continue;
          await fetch(`${base}/api/skydive/execute`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ step })
          });
        }
        statusEl.textContent = `Done: ${plan.summary || cmd}`;
        return;
      }
    } catch {
      // try next
    }
  }
  statusEl.textContent = 'Start start-skydive.bat for OS apps, or use Side Panel for browser tabs.';
}

document.getElementById('btn-go').addEventListener('click', () => {
  runPopupCommand(document.getElementById('quick-cmd').value.trim());
});

document.getElementById('quick-cmd').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') runPopupCommand(e.target.value.trim());
});

document.querySelectorAll('[data-cmd]').forEach((b) => {
  b.addEventListener('click', () => runPopupCommand(b.dataset.cmd));
});

document.getElementById('btn-sidepanel').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.windowId && chrome.sidePanel?.open) {
    await chrome.sidePanel.open({ windowId: tab.windowId });
    window.close();
  }
});

document.getElementById('btn-web').addEventListener('click', () => {
  chrome.tabs.create({ url: 'http://localhost:3000' });
});
