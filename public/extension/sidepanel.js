// Vayun Skydive Chrome/Edge Side Panel Logic

const state = {
  bridgeUrl: 'http://localhost:3000',
  bridgeOnline: false,
  geminiKey: '',
  openaiKey: '',
  lastTabScreenshot: null,
  lastPageText: '',
  listening: false
};

const $ = (id) => document.getElementById(id);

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

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
        $('bridge-text').textContent = `${data.osLabel || 'Laptop'} Bridge ON`;

        const sel = $('model-select');
        for (const m of data.installedModels || []) {
          if (!Array.from(sel.options).some((o) => o.value === m.id)) {
            const opt = document.createElement('option');
            opt.value = m.id;
            opt.textContent = `[${m.runtime.toUpperCase()}] ${m.name}`;
            sel.appendChild(opt);
          }
        }
        return;
      }
    } catch {
      // try next candidate
    }
  }
  state.bridgeOnline = false;
  $('bridge-dot').classList.add('warn');
  $('bridge-text').textContent = 'Browser Mode';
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

async function callExtensionAi(prompt, includeTabContext = true) {
  let pageContext = '';
  if (includeTabContext) {
    const tabInfo = await chrome.runtime.sendMessage({ type: 'INSPECT_ACTIVE_TAB' }).catch(() => null);
    if (tabInfo?.ok) {
      pageContext = `\nCurrent Webpage: ${tabInfo.title} (${tabInfo.url})\nPage Text Snippet: ${tabInfo.textSnippet || ''}`;
    }
    const cap = await chrome.runtime.sendMessage({ type: 'CAPTURE_ACTIVE_TAB' }).catch(() => null);
    if (cap?.ok) state.lastTabScreenshot = cap.screenshot;
  }

  const chosen = $('model-select').value;

  // Direct Gemini call from extension (works even if localhost server is stopped!)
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
            parts: [{ text: 'You are Vayun Skydive Chrome/Edge Extension Assistant. Help clearly and concisely in English or Hinglish.' }]
          }
        })
      }
    );
    const json = await res.json();
    const reply = json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    if (reply) return { engine: 'gemini', reply };
  }

  // Direct OpenAI ChatGPT call from extension
  if ((chosen.startsWith('openai:') || chosen === 'auto-smart') && state.openaiKey) {
    const modelName = chosen.startsWith('openai:') ? chosen.replace('openai:', '') : 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.openaiKey}`
      },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'system', content: 'You are Vayun Skydive Browser Assistant. Be concise and helpful.' },
          { role: 'user', content: `${prompt}${pageContext}` }
        ]
      })
    });
    const json = await res.json();
    const reply = json?.choices?.[0]?.message?.content || '';
    if (reply) return { engine: 'chatgpt', reply };
  }

  // Fallback to local Vayun bridge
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
      ? `Read active tab cleanly!\n${pageContext.slice(0, 600)}\n\nAdd a free Gemini API key in "AI Keys" or start the local Vayun server for AI summaries.`
      : 'Add a free Gemini/ChatGPT key in "AI Keys" or start local Vayun server (`start-skydive.bat`) for full AI chat.'
  };
}

async function runCommand(rawCmd) {
  const cmd = (rawCmd ?? $('cmd-input').value).trim();
  if (!cmd) return;
  $('cmd-input').value = cmd;
  const lower = cmd.toLowerCase();
  $('ai-reply-card').classList.add('hidden');

  // 1. Browser Tab Actions (work directly in Chrome/Edge without backend!)
  if (lower.includes('capture tab') || lower.includes('screenshot tab')) {
    const res = await chrome.runtime.sendMessage({ type: 'CAPTURE_ACTIVE_TAB' });
    if (res?.ok) {
      state.lastTabScreenshot = res.screenshot;
      $('tab-preview').innerHTML = `<img src="${res.screenshot}" alt="Active tab" />`;
      addTimelineStep('Capture visible browser tab', 'done', res.title);
    } else {
      addTimelineStep('Capture browser tab', 'error', res?.error);
    }
    return;
  }

  if (lower === 'read page' || lower.includes('inspect page')) {
    const res = await chrome.runtime.sendMessage({ type: 'INSPECT_ACTIVE_TAB' });
    if (res?.ok) {
      renderDomElements(res.elements || []);
      addTimelineStep('Read active webpage DOM', 'done', `${res.elements?.length || 0} elements on ${res.title}`);
    } else {
      addTimelineStep('Read webpage', 'error', res?.error);
    }
    return;
  }

  if (lower.startsWith('scroll ')) {
    const dir = lower.includes('up') ? 'up' : lower.includes('top') ? 'top' : lower.includes('bottom') ? 'bottom' : 'down';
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

  if (lower.includes('close tab')) {
    const res = await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'close_tab' });
    addTimelineStep('Close active tab', res?.ok ? 'done' : 'error', res?.output || res?.error);
    return;
  }

  if (lower.includes('summarize') || lower.includes('explain') || lower.startsWith('ask ')) {
    addTimelineStep('Analyzing active webpage with AI...', 'running');
    const ai = await callExtensionAi(cmd, true);
    $('ai-reply-card').classList.remove('hidden');
    $('ai-reply').textContent = `[${ai.engine}]\n${ai.reply}`;
    addTimelineStep(`AI Summary (${ai.engine})`, 'done', 'Displayed below');
    return;
  }

  // 2. Laptop OS Bridge Commands (apps, windows, brightness, volume, files)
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
        const execRes = await fetch(`${state.bridgeUrl}/api/skydive/execute`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ step })
        });
        const data = await execRes.json();
        addTimelineStep(step.title, data.ok ? 'done' : 'error', data.output || data.error);
      }
      return;
    } catch {
      // fall through
    }
  }

  // 3. Offline browser portal / search fallback if Node server is offline
  if (lower.includes('digilocker')) {
    await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'open_url', url: 'https://www.digilocker.gov.in' });
    addTimelineStep('Open DigiLocker in new tab', 'done');
  } else if (lower.startsWith('search ')) {
    const q = encodeURIComponent(cmd.slice(7).trim());
    await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'open_url', url: `https://www.google.com/search?q=${q}` });
    addTimelineStep(`Google search "${cmd.slice(7).trim()}"`, 'done');
  } else {
    const ai = await callExtensionAi(cmd, true);
    $('ai-reply-card').classList.remove('hidden');
    $('ai-reply').textContent = `[${ai.engine}]\n${ai.reply}`;
    addTimelineStep(`Answered via ${ai.engine}`, 'done');
  }
}

function renderDomElements(elements) {
  const container = $('dom-elements');
  container.innerHTML = '';
  if (!elements.length) {
    container.innerHTML = '<span style="font-size:11px;color:var(--muted);">No interactive elements detected in current viewport.</span>';
    return;
  }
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

document.querySelectorAll('[data-os]').forEach((btn) => {
  btn.addEventListener('click', () => runCommand(btn.dataset.os));
});

document.querySelectorAll('[data-url]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'open_url', url: btn.dataset.url });
    addTimelineStep(`Opened ${btn.textContent}`, 'done');
  });
});

$('btn-cap-tab').addEventListener('click', () => runCommand('Capture tab'));
$('btn-read-dom').addEventListener('click', () => runCommand('Read page'));
$('btn-scroll-up').addEventListener('click', () => runCommand('Scroll up'));
$('btn-scroll-down').addEventListener('click', () => runCommand('Scroll down'));
$('btn-dom-fill').addEventListener('click', async () => {
  const txt = $('dom-type-text').value;
  if (!txt) return;
  const res = await chrome.runtime.sendMessage({ type: 'RUN_TAB_ACTION', action: 'fill', text: txt });
  addTimelineStep('Fill active page input', res?.ok ? 'done' : 'error', res?.output || res?.error);
});

$('btn-open-web').addEventListener('click', () => {
  chrome.tabs.create({ url: state.bridgeUrl || 'http://localhost:3000' });
});

$('btn-kill').addEventListener('click', async () => {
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

// Voice Mic
$('btn-mic').addEventListener('click', () => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    addTimelineStep('Voice Mic', 'error', 'SpeechRecognition unavailable; type command.');
    return;
  }
  const rec = new SR();
  rec.lang = 'en-IN';
  rec.interimResults = true;
  $('btn-mic').classList.add('listening');
  rec.onresult = (ev) => {
    const t = Array.from(ev.results).map((r) => r[0].transcript).join('');
    $('cmd-input').value = t;
    if (ev.results[ev.results.length - 1]?.isFinal) {
      $('btn-mic').classList.remove('listening');
      runCommand(t);
    }
  };
  rec.onerror = () => $('btn-mic').classList.remove('listening');
  rec.onend = () => $('btn-mic').classList.remove('listening');
  rec.start();
});

(async () => {
  await loadSettings();
  await probeBridge();
})();
