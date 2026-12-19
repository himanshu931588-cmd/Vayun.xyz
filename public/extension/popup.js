const statusEl = document.getElementById('popup-status');

async function runPopupCommand(cmd) {
  if (!cmd) return;
  statusEl.textContent = `Running "${cmd}"...`;
  const bridges = ['http://localhost:3000', 'http://127.0.0.1:5000'];
  for (const base of bridges) {
    try {
      const planRes = await fetch(`${base}/api/skydive/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd, modelId: 'auto-smart' })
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
