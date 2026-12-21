// Vayun Skydive — Full Windows + Chrome Extension Controller

const state = {
  bridgeUrl: 'http://localhost:3000',
  bridgeOnline: false,
  geminiKey: '',
  openaiKey: '',
  lastTabScreenshot: null,
  listening: false,
  loopVoice: false,
  voiceLang: 'en-IN'
};

const $ = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function addTimelineStep(title, status, output = '') {
  const box = $('timeline');
  const el = document.createElement('div');
  el.className = 'step';
  const color = status === 'done' ? '#10B981' : status === 'error' ? '#E51A24' : '#1CC8FF';
  el.innerHTML = `
    <div class="step-head">
      <span>${escapeHtml(title)}</span>
      <span style="color:${color};font-size:10px;">${status.toUpperCase()}</span>
    </div>
    ${output ? `<div class="step-out">${escapeHtml(output)}</div>` : ''}
  `;
  box.prepend(el);
}

async function probeBridge() {
  const candidates = [state.bridgeUrl, 'http://localhost:3000', 'http://127.0.0.1:5000'];
  for (const base of candidates) {
    try {
      const res = await fetch(`${base}/api/local-models`, { signal: AbortSignal.timeout(1200) });
      if (res.ok) {
        const data = await res.json();
        state.bridgeUrl = base;
        state.bridgeOnline = true;
        $('bridge-dot').classList.remove('warn');
        $('bridge-text').textContent = `${data.osLabel || 'Windows'} Bridge ON`;

        const sel = $('model-select');
        for (const m of data.installedModels || []) {
          if (!Array.from(sel.options).some((o) => o.value === m.id)) {
            const opt = document.createElement('option');
            opt.value = m.id;
            opt.textContent = `[${m.runtime.toUpperCase()}] ${m.name}`;
            sel.appendChild(opt);
          }
        }
        syncWindowsList();
        return;
      }
    } catch {
      // try next
    }
  }
  state.bridgeOnline = false;
  $('bridge-dot').classList.add('warn');
  $('bridge-text').textContent = 'Chrome Only';
}

async function loadSettings() {
  const data = await chrome.storage.local.get(['skydiveKeys', 'skydiveBridgeUrl', 'skydivePendingPrompt']);
  if (data.skydiveKeys) {
    state.geminiKey = data.skydiveKeys.geminiKey || '';
    state.openaiKey = data.skydiveKeys.openaiKey || '';
    $('key-gemini').value = state.geminiKey;
    $('key-openai').value = state.openaiKey;
  }
  if (data.skydiveBridgeUrl) {
    state.bridgeUrl = data.skydiveBridgeUrl;
    $('bridge-url').value = state.bridgeUrl;
  }
  if (data.skydivePendingPrompt) {
    $('cmd-input').value = `Explain or help with: ${data.skydivePendingPrompt}`;
    await chrome.storage.local.remove('skydivePendingPrompt');
  }
}

// ============================================================================
// CHROME TABS & BOOKMARKS SYNC
// ============================================================================
async function syncChromeTabs() {
  const res = await chrome.runtime.sendMessage({ type: 'LIST_TABS' }).catch(() => null);
  const listEl = $('tabs-list');
  listEl.innerHTML = '';
  const tabs = res?.tabs || [];
  $('tab-count').textContent = String(tabs.length);

  for (const t of tabs) {
    const row = document.createElement('div');
    row.className = 'list-item';
    row.innerHTML = `
      <div class="list-item-main" title="${escapeHtml(t.url)}">
        <div class="list-item-title" style="${t.active ? 'color:var(--cyan);' : ''}">${t.pinned ? '[Pin] ' : ''}${escapeHtml(t.title)}</div>
        <div class="list-item-sub">${escapeHtml(t.url)}</div>
      </div>
      <div class="mini-btns">
        <button class="mini-btn" data-act="mute">${t.muted ? 'Unmute' : 'Mute'}</button>
        <button class="mini-btn" data-act="pin">${t.pinned ? 'Unpin' : 'Pin'}</button>
        <button class="mini-btn" data-act="close" style="color:var(--crimson);">Close</button>
      </div>
    `;
    row.querySelector('.list-item-main').addEventListener('click', async () => {
      const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'switch', tabId: t.id });
      if (r?.ok) syncChromeTabs();
    });
    row.querySelector('[data-act="mute"]').addEventListener('click', async () => {
      await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'toggle_mute', tabId: t.id });
      syncChromeTabs();
    });
    row.querySelector('[data-act="pin"]').addEventListener('click', async () => {
      await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'toggle_pin', tabId: t.id });
      syncChromeTabs();
    });
    row.querySelector('[data-act="close"]').addEventListener('click', async () => {
      await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'close', tabId: t.id });
      syncChromeTabs();
    });
    listEl.appendChild(row);
  }
}

async function syncBookmarks(query = '') {
  const res = await chrome.runtime.sendMessage({ type: 'SEARCH_BOOKMARKS', query }).catch(() => null);
  const box = $('bm-list');
  box.innerHTML = '';
  for (const bm of res?.bookmarks || []) {
    const row = document.createElement('div');
    row.className = 'list-item';
    row.innerHTML = `
      <div class="list-item-main">
        <div class="list-item-title">${escapeHtml(bm.title)}</div>
        <div class="list-item-sub">${escapeHtml(bm.url)}</div>
      </div>
    `;
    row.querySelector('.list-item-main').addEventListener('click', async () => {
      await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'new_tab', url: bm.url });
      syncChromeTabs();
    });
    box.appendChild(row);
  }
}

// ============================================================================
// WINDOWS OS SYNC
// ============================================================================
async function syncWindowsList() {
  if (!state.bridgeOnline) return;
  try {
    const res = await fetch(`${state.bridgeUrl}/api/skydive/execute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: { type: 'list_windows' } })
    });
    const data = await res.json();
    const listEl = $('win-list');
    listEl.innerHTML = '';
    const parsed = JSON.parse(data.output || '[]');
    const windows = Array.isArray(parsed) ? parsed : parsed ? [parsed] : [];
    $('win-count').textContent = String(windows.length);

    for (const w of windows) {
      const row = document.createElement('div');
      row.className = 'list-item';
      row.innerHTML = `
        <div class="list-item-main">
          <div class="list-item-title" style="color:var(--cyan);">${escapeHtml(w.app)}</div>
          <div class="list-item-sub">${escapeHtml(w.title)}</div>
        </div>
        <div class="mini-btns">
          <button class="mini-btn" data-wa="maximize">Max</button>
          <button class="mini-btn" data-wa="minimize">Min</button>
          <button class="mini-btn" data-wa="close" style="color:var(--crimson);">✕</button>
        </div>
      `;
      row.querySelector('.list-item-main').addEventListener('click', () => runOsStep('window_action', { action: 'focus', target: w.app }));
      row.querySelector('[data-wa="maximize"]').addEventListener('click', () => runOsStep('window_action', { action: 'maximize', target: w.app }));
      row.querySelector('[data-wa="minimize"]').addEventListener('click', () => runOsStep('window_action', { action: 'minimize', target: w.app }));
      row.querySelector('[data-wa="close"]').addEventListener('click', async () => {
        await runOsStep('window_action', { action: 'close', target: w.app });
        syncWindowsList();
      });
      listEl.appendChild(row);
    }
  } catch {
    // ignore
  }
}

async function runOsStep(type, params = {}) {
  if (!state.bridgeOnline) {
    addTimelineStep('Windows Bridge Offline', 'error', 'Run start-skydive.bat on your laptop');
    return null;
  }
  const res = await fetch(`${state.bridgeUrl}/api/skydive/execute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ step: { type, params } })
  });
  const data = await res.json();
  addTimelineStep(type, data.ok ? 'done' : 'error', data.output || data.error);
  return data;
}

// ============================================================================
// AI ASSISTANT (GEMINI / CHATGPT / LOCAL BRIDGE)
// ============================================================================
async function callExtensionAi(prompt) {
  let pageContext = '';
  const tabInfo = await chrome.runtime.sendMessage({ type: 'INSPECT_ACTIVE_TAB' }).catch(() => null);
  if (tabInfo?.ok) {
    pageContext = `\nCurrent Webpage: ${tabInfo.title} (${tabInfo.url})\nPage Text Snippet: ${tabInfo.textSnippet || ''}`;
  }
  const cap = await chrome.runtime.sendMessage({ type: 'CAPTURE_ACTIVE_TAB' }).catch(() => null);
  if (cap?.ok) state.lastTabScreenshot = cap.screenshot;

  const chosen = $('model-select').value;

  if ((chosen.startsWith('gemini:') || chosen === 'auto-smart') && state.geminiKey) {
    const modelName = chosen.startsWith('gemini:') ? chosen.replace('gemini:', '') : 'gemini-2.5-flash';
    const parts = [{ text: `${prompt}${pageContext}` }];
    if (state.lastTabScreenshot) {
      parts.push({
        inlineData: {
          mimeType: 'image/png',
          data: state.lastTabScreenshot.replace(/^data:image\/\w+;base64,/, '')
        }
      });
    }
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(state.geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          systemInstruction: {
            parts: [{ text: 'You are Vayun Skydive Chrome & Windows Controller. Answer concisely in English or Hinglish.' }]
          }
        })
      }
    );
    const json = await res.json();
    const reply = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (reply) return { engine: 'gemini', reply };
  }

  if ((chosen.startsWith('openai:') || chosen === 'auto-smart') && state.openaiKey) {
    const modelName = chosen.startsWith('openai:') ? chosen.replace('openai:', '') : 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.openaiKey}` },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'system', content: 'You are Vayun Skydive Browser & Laptop Assistant.' },
          { role: 'user', content: `${prompt}${pageContext}` }
        ]
      })
    });
    const json = await res.json();
    const reply = json?.choices?.[0]?.message?.content || '';
    if (reply) return { engine: 'chatgpt', reply };
  }

  if (state.bridgeOnline) {
    const res = await fetch(`${state.bridgeUrl}/api/local-models/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        modelId: chosen,
        prompt: `${prompt}${pageContext}`,
        imageBase64: state.lastTabScreenshot,
        apiKeys: { geminiKey: state.geminiKey, openaiKey: state.openaiKey }
      })
    });
    const data = await res.json();
    return { engine: data.engine || 'local', reply: data.reply || data.error };
  }

  return {
    engine: 'browser-core',
    reply: pageContext
      ? `Read active tab!\n${pageContext.slice(0, 600)}\n\nAdd a free Gemini API key in "AI Keys" for AI answers.`
      : 'Add a free Gemini/ChatGPT key in "AI Keys" or start start-skydive.bat.'
  };
}

// ============================================================================
// UNIFIED CHROME + WINDOWS COMMAND DISPATCHER
// ============================================================================
async function runCommand(rawCmd) {
  const cmd = (rawCmd ?? $('cmd-input').value).trim();
  if (!cmd) return;
  $('cmd-input').value = cmd;
  const lower = cmd.toLowerCase();
  $('ai-reply-card').classList.add('hidden');

  // --- CHROME NATIVE COMMANDS ---
  if (lower === 'copy url' || lower.includes('copy link') || lower.includes('copy tab url')) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.url) {
      await navigator.clipboard.writeText(tab.url);
      addTimelineStep('Chrome: Copied URL', 'done', tab.url);
    }
    return;
  }
  if (lower === 'open history' || lower === 'chrome history') {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'open_chrome_page', url: 'chrome://history' });
    addTimelineStep('Chrome: Open History', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower === 'open bookmarks' || lower === 'chrome bookmarks') {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'open_chrome_page', url: 'chrome://bookmarks' });
    addTimelineStep('Chrome: Open Bookmarks', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower === 'open extensions' || lower === 'chrome extensions') {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'open_chrome_page', url: 'chrome://extensions' });
    addTimelineStep('Chrome: Open Extensions', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower === 'chrome downloads' || lower === 'open downloads in chrome') {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'open_chrome_page', url: 'chrome://downloads' });
    addTimelineStep('Chrome: Open Downloads', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower === 'new tab' || lower === 'open new tab' || lower.includes('naya tab')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'new_tab' });
    addTimelineStep('Chrome: New Tab', r?.ok ? 'done' : 'error', r?.output);
    syncChromeTabs();
    return;
  }
  if (lower.includes('incognito')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'incognito' });
    addTimelineStep('Chrome: Incognito Window', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower === 'reload' || lower.includes('reload page') || lower.includes('refresh tab')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'reload' });
    addTimelineStep('Chrome: Reload Tab', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower === 'go back' || lower === 'back') {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'back' });
    addTimelineStep('Chrome: Back', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower === 'go forward' || lower === 'forward') {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'forward' });
    addTimelineStep('Chrome: Forward', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower.includes('mute tab') || lower.includes('mute this tab') || lower.includes('unmute tab')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'toggle_mute' });
    addTimelineStep('Chrome: Toggle Mute Tab', r?.ok ? 'done' : 'error', r?.output);
    syncChromeTabs();
    return;
  }
  if (lower.includes('pin tab') || lower.includes('pin this tab')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'toggle_pin' });
    addTimelineStep('Chrome: Toggle Pin Tab', r?.ok ? 'done' : 'error', r?.output);
    syncChromeTabs();
    return;
  }
  if (lower.includes('duplicate tab')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'duplicate' });
    addTimelineStep('Chrome: Duplicate Tab', r?.ok ? 'done' : 'error', r?.output);
    syncChromeTabs();
    return;
  }
  if (lower.includes('close other tabs')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'close_other_tabs' });
    addTimelineStep('Chrome: Close Other Tabs', r?.ok ? 'done' : 'error', r?.output);
    syncChromeTabs();
    return;
  }
  if (lower.includes('zoom in')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'zoom_in' });
    addTimelineStep('Chrome: Zoom In', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower.includes('zoom out')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'zoom_out' });
    addTimelineStep('Chrome: Zoom Out', r?.ok ? 'done' : 'error', r?.output);
    return;
  }
  if (lower.startsWith('switch to ') && lower.includes('tab')) {
    const q = lower.replace(/^switch to\s+/, '').replace(/\s*tab$/, '').trim();
    const res = await chrome.runtime.sendMessage({ type: 'LIST_TABS' });
    const match = (res?.tabs || []).find((t) => t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q));
    if (match) {
      const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'switch', tabId: match.id });
      addTimelineStep(`Switch to "${match.title}"`, r?.ok ? 'done' : 'error');
      syncChromeTabs();
      return;
    }
  }
  if (lower.includes('close tab') || lower.includes('close this tab')) {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'close' });
    addTimelineStep('Chrome: Close Tab', r?.ok ? 'done' : 'error', r?.output);
    syncChromeTabs();
    return;
  }
  if (lower.includes('capture tab') || lower.includes('screenshot tab')) {
    const res = await chrome.runtime.sendMessage({ type: 'CAPTURE_ACTIVE_TAB' });
    if (res?.ok) {
      state.lastTabScreenshot = res.screenshot;
      $('tab-preview').innerHTML = `<img src="${res.screenshot}" alt="Active tab" />`;
      addTimelineStep('Capture visible Chrome tab', 'done', res.title);
    } else {
      addTimelineStep('Capture tab', 'error', res?.error);
    }
    return;
  }
  if (lower === 'read page' || lower.includes('inspect page') || lower === 'read dom') {
    const res = await chrome.runtime.sendMessage({ type: 'INSPECT_ACTIVE_TAB' });
    if (res?.ok) {
      renderDomElements(res.elements || []);
      const meta = res.wordCount ? ` · ${res.wordCount} words` : '';
      addTimelineStep('Read active webpage DOM', 'done', `${res.elements?.length || 0} elements${meta} on ${res.title}`);
    } else {
      addTimelineStep('Read webpage', 'error', res?.error);
    }
    return;
  }
  if (lower.startsWith('scroll ') || lower.includes('scroll to top') || lower.includes('scroll to bottom')) {
    const dir = lower.includes('top') ? 'top' : lower.includes('bottom') ? 'bottom' : lower.includes('up') ? 'up' : 'down';
    const res = await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'scroll', direction: dir });
    addTimelineStep(`Scroll page ${dir}`, res?.ok ? 'done' : 'error', res?.output || res?.error);
    return;
  }
  if (lower.startsWith('click ')) {
    const target = cmd.slice(6).trim();
    const res = await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'click', selector: target });
    addTimelineStep(`Click "${target}" on webpage`, res?.ok ? 'done' : 'error', res?.output || res?.error);
    return;
  }
  if (lower.includes('summarize') || lower.includes('explain') || lower.startsWith('ask ')) {
    addTimelineStep('Analyzing webpage with AI...', 'running');
    const ai = await callExtensionAi(cmd);
    $('ai-reply-card').classList.remove('hidden');
    $('ai-reply').textContent = `[${ai.engine}]\n${ai.reply}`;
    addTimelineStep(`AI Summary (${ai.engine})`, 'done', 'Displayed below');
    return;
  }

  // --- WINDOWS OS BRIDGE COMMANDS ---
  if (state.bridgeOnline) {
    try {
      const planRes = await fetch(`${state.bridgeUrl}/api/skydive/plan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          command: cmd,
          modelId: $('model-select').value,
          apiKeys: { geminiKey: state.geminiKey, openaiKey: state.openaiKey }
        })
      });
      const plan = await planRes.json();
      $('plan-summary').textContent = `${plan.summary || 'Planned'} [${plan.engine || 'local'}]`;

      for (const step of plan.steps || []) {
        if (step.safety?.verdict === 'BLOCKED') {
          addTimelineStep(step.title, 'error', step.safety.reason);
          continue;
        }
        if (step.type === 'open_url' && step.params?.url) {
          const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'new_tab', url: step.params.url });
          addTimelineStep(step.title, r?.ok ? 'done' : 'error', r?.ok ? `Opened ${step.params.url}` : r?.error);
          syncChromeTabs();
          continue;
        }
        const execRes = await fetch(`${state.bridgeUrl}/api/skydive/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ step })
        });
        const data = await execRes.json();
        addTimelineStep(step.title, data.ok ? 'done' : 'error', data.output || data.error);
      }
      syncWindowsList();
      return;
    } catch {
      // fall through
    }
  }

  // --- BROWSER FALLBACK ---
  if (/\b(?:google\s*maps?|gmaps?)\b/i.test(lower) || /\bmap\s+search\b/i.test(lower)) {
    const cleaned = cmd
      .replace(/\b(?:open|launch|search|find|on|in|for|google\s*maps?|gmaps?|maps?|map|distance|directions?|route)\b/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const dir = cleaned.match(/^(?:from\s+)?(.+?)\s+(?:to|se)\s+(.+)$/i);
    const mapUrl = dir
      ? `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(dir[1].trim())}&destination=${encodeURIComponent(dir[2].trim())}`
      : cleaned
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleaned)}`
      : 'https://www.google.com/maps';
    await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'new_tab', url: mapUrl });
    addTimelineStep(cleaned ? `Google Maps: ${cleaned}` : 'Opened Google Maps', 'done', mapUrl);
    syncChromeTabs();
  } else if (lower.includes('digilocker')) {
    await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'new_tab', url: 'https://www.digilocker.gov.in' });
    addTimelineStep('Opened DigiLocker in Chrome tab', 'done');
  } else if (lower.startsWith('search ')) {
    const q = encodeURIComponent(cmd.slice(7).trim());
    await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'new_tab', url: `https://www.google.com/search?q=${q}` });
    addTimelineStep(`Google Search "${cmd.slice(7).trim()}"`, 'done');
  } else {
    const ai = await callExtensionAi(cmd);
    $('ai-reply-card').classList.remove('hidden');
    $('ai-reply').textContent = `[${ai.engine}]\n${ai.reply}`;
    addTimelineStep(`Answered via ${ai.engine}`, 'done');
  }
}

function renderDomElements(elements) {
  const container = $('dom-elements');
  container.innerHTML = '';
  for (const el of elements) {
    const chip = document.createElement('span');
    chip.className = 'chip';
    chip.textContent = `${el.tag}: ${el.label}`;
    chip.addEventListener('click', async () => {
      const res = await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'click', selector: el.label });
      addTimelineStep(`Click "${el.label}"`, res?.ok ? 'done' : 'error', res?.output || res?.error);
    });
    container.appendChild(chip);
  }
}

// Navigation tabs
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.add('hidden'));
    btn.classList.add('active');
    $(`tab-${btn.dataset.tab}`).classList.remove('hidden');
    if (btn.dataset.tab === 'chrome') {
      syncChromeTabs();
      syncBookmarks();
    } else if (btn.dataset.tab === 'windows') {
      syncWindowsList();
    }
  });
});

// Events
$('btn-run').addEventListener('click', () => runCommand());
$('cmd-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') runCommand();
});

document.querySelectorAll('#quick-chips .chip').forEach((c) => {
  c.addEventListener('click', () => runCommand(c.dataset.cmd));
});

document.querySelectorAll('[data-tabact]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const r = await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: btn.dataset.tabact });
    addTimelineStep(`Chrome: ${btn.textContent}`, r?.ok ? 'done' : 'error', r?.output || r?.error);
    syncChromeTabs();
  });
});

document.querySelectorAll('[data-chromepage]').forEach((chip) => {
  chip.addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'open_chrome_page', url: chip.dataset.chromepage });
    syncChromeTabs();
  });
});

document.querySelectorAll('[data-os]').forEach((btn) => {
  btn.addEventListener('click', () => runCommand(btn.dataset.os));
});

document.querySelectorAll('[data-url]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'TAB_CONTROL', action: 'new_tab', url: btn.dataset.url });
    addTimelineStep(`Opened ${btn.textContent}`, 'done');
  });
});

$('btn-refresh-tabs').addEventListener('click', syncChromeTabs);
$('bm-search').addEventListener('input', (e) => syncBookmarks(e.target.value));
$('btn-sync-win').addEventListener('click', syncWindowsList);

$('btn-cap-tab').addEventListener('click', () => runCommand('Capture tab'));
$('btn-read-dom').addEventListener('click', () => runCommand('Read page'));
$('btn-scroll-up').addEventListener('click', () => runCommand('Scroll up'));
$('btn-scroll-down').addEventListener('click', () => runCommand('Scroll down'));
$('btn-dom-fill').addEventListener('click', async () => {
  const txt = $('dom-type-text').value;
  if (!txt) return;
  const res = await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'fill', text: txt, pressEnter: true });
  addTimelineStep('Fill active page input', res?.ok ? 'done' : 'error', res?.output || res?.error);
});

$('btn-open-web').addEventListener('click', () => {
  chrome.tabs.create({ url: state.bridgeUrl || 'http://localhost:3000' });
});

$('btn-clear-timeline').addEventListener('click', () => {
  $('timeline').innerHTML = '<div class="step" style="color:var(--muted);">Timeline cleared. Ready for next Chrome or Windows command.</div>';
  $('plan-summary').textContent = 'Action Timeline';
  $('ai-reply-card').classList.add('hidden');
});

$('btn-copy-url').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.url) {
    await navigator.clipboard.writeText(tab.url);
    addTimelineStep('Copied active tab URL', 'done', tab.url);
  }
});

$('btn-kill').addEventListener('click', async () => {
  state.loopVoice = false;
  $('btn-loop').style.borderColor = '';
  await chrome.runtime.sendMessage({ type: 'GLOBAL_KILL_SWITCH' });
  if (state.bridgeOnline) {
    fetch(`${state.bridgeUrl}/api/skydive/kill-switch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'Extension Kill-Switch' })
    }).catch(() => {});
  }
  addTimelineStep('EMERGENCY KILL-SWITCH', 'error', 'Halted active overlays & commands');
});

$('btn-save-keys').addEventListener('click', async () => {
  state.geminiKey = $('key-gemini').value.trim();
  state.openaiKey = $('key-openai').value.trim();
  state.bridgeUrl = $('bridge-url').value.trim() || 'http://localhost:3000';
  await chrome.storage.local.set({
    skydiveKeys: { geminiKey: state.geminiKey, openaiKey: state.openaiKey },
    skydiveBridgeUrl: state.bridgeUrl
  });
  $('keys-status').textContent = 'Saved cleanly in chrome.storage.local!';
  probeBridge();
});

function startVoiceOnce() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    addTimelineStep('Voice Mic', 'error', 'SpeechRecognition unavailable; type command.');
    return;
  }
  const rec = new SR();
  rec.lang = state.voiceLang || 'en-IN';
  rec.interimResults = true;
  $('btn-mic').classList.add('listening');
  rec.onresult = async (ev) => {
    const t = Array.from(ev.results).map((r) => r[0].transcript).join('');
    $('cmd-input').value = t;
    if (ev.results[ev.results.length - 1]?.isFinal) {
      $('btn-mic').classList.remove('listening');
      await runCommand(t);
      if (state.loopVoice) setTimeout(startVoiceOnce, 600);
    }
  };
  rec.onerror = () => $('btn-mic').classList.remove('listening');
  rec.onend = () => $('btn-mic').classList.remove('listening');
  rec.start();
}

$('btn-mic').addEventListener('click', startVoiceOnce);
$('btn-lang').addEventListener('click', () => {
  state.voiceLang = state.voiceLang === 'en-IN' ? 'hi-IN' : 'en-IN';
  $('btn-lang').textContent = state.voiceLang === 'hi-IN' ? 'HI' : 'EN';
  addTimelineStep(`Voice recognition switched to ${state.voiceLang === 'hi-IN' ? 'Hindi (hi-IN)' : 'English (en-IN)'}`, 'done');
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'SKYDIVE_ESC_BROADCAST') {
    state.loopVoice = false;
    $('btn-loop').style.borderColor = '';
    $('btn-loop').style.color = '';
    addTimelineStep('2×Esc Kill-Switch detected', 'error', 'Stopped voice loop and cleared active page HUD');
  }
});
$('btn-loop').addEventListener('click', () => {
  state.loopVoice = !state.loopVoice;
  $('btn-loop').style.borderColor = state.loopVoice ? 'var(--crimson)' : '';
  $('btn-loop').style.color = state.loopVoice ? 'var(--crimson)' : '';
  if (state.loopVoice) startVoiceOnce();
});

(async () => {
  await loadSettings();
  await probeBridge();
  syncChromeTabs();
})();
