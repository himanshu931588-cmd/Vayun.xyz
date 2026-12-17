/**
 * Vayun Skydive — Windows & macOS Desktop Action Engine + Free Local Models Router
 * Zero cloud lock-in: runs 100% on localhost (Windows Win32 & macOS Darwin).
 */

const os = require('os');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { execFile } = require('child_process');

const FREE_LOCAL_MODEL_CATALOG = [
  {
    id: 'vayun-skydive-core',
    name: 'Vayun Skydive Instant Core',
    provider: 'built-in',
    size: '0 MB (Built-in)',
    ram: 'RAM Native',
    capability: 'actions',
    description: 'Zero-latency deterministic desktop planner running directly inside the Vayun Node server — always ready with zero downloads.',
    pullCommand: 'Built-in (No pull required)'
  },
  {
    id: 'llama3.2:1b',
    name: 'Llama 3.2 1B Instruct',
    provider: 'ollama',
    size: '1.3 GB',
    ram: '2 GB+ RAM',
    capability: 'fast',
    description: 'Ultra-fast Meta open model for real-time voice commands and quick desktop navigation.',
    pullCommand: 'ollama pull llama3.2:1b'
  },
  {
    id: 'llama3.2:3b',
    name: 'Llama 3.2 3B Instruct',
    provider: 'ollama',
    size: '2.0 GB',
    ram: '4 GB+ RAM',
    capability: 'balanced',
    description: 'Balanced Meta model for multi-step Windows & macOS task orchestration.',
    pullCommand: 'ollama pull llama3.2:3b'
  },
  {
    id: 'llama3.1:8b',
    name: 'Llama 3.1 8B',
    provider: 'ollama',
    size: '4.9 GB',
    ram: '8 GB+ RAM',
    capability: 'reasoning',
    description: 'Full 8B open-weights powerhouse for complex automation, writing, and analysis.',
    pullCommand: 'ollama pull llama3.1:8b'
  },
  {
    id: 'qwen2.5-coder:7b',
    name: 'Qwen 2.5 Coder 7B',
    provider: 'ollama',
    size: '4.7 GB',
    ram: '8 GB+ RAM',
    capability: 'code',
    description: 'Top-tier free coding & shell scripting model for VS Code, terminals, and debugging.',
    pullCommand: 'ollama pull qwen2.5-coder:7b'
  },
  {
    id: 'qwen2.5:3b',
    name: 'Qwen 2.5 3B (Multilingual)',
    provider: 'ollama',
    size: '1.9 GB',
    ram: '4 GB+ RAM',
    capability: 'fast',
    description: 'Compact multilingual model with strong English + Indian language comprehension.',
    pullCommand: 'ollama pull qwen2.5:3b'
  },
  {
    id: 'deepseek-r1:1.5b',
    name: 'DeepSeek R1 1.5B Distill',
    provider: 'ollama',
    size: '1.1 GB',
    ram: '2 GB+ RAM',
    capability: 'reasoning',
    description: 'Fast step-by-step chain-of-thought reasoning model on modest laptops.',
    pullCommand: 'ollama pull deepseek-r1:1.5b'
  },
  {
    id: 'deepseek-r1:7b',
    name: 'DeepSeek R1 7B Distill',
    provider: 'ollama',
    size: '4.7 GB',
    ram: '8 GB+ RAM',
    capability: 'reasoning',
    description: 'Deep reasoning open model for system troubleshooting & complex multi-app workflows.',
    pullCommand: 'ollama pull deepseek-r1:7b'
  },
  {
    id: 'gemma3:4b',
    name: 'Google Gemma 3 4B',
    provider: 'ollama',
    size: '3.3 GB',
    ram: '6 GB+ RAM',
    capability: 'vision',
    description: 'Google open multimodal model supporting text and screenshot understanding.',
    pullCommand: 'ollama pull gemma3:4b'
  },
  {
    id: 'phi3.5:3.8b',
    name: 'Microsoft Phi-3.5 Mini',
    provider: 'ollama',
    size: '2.2 GB',
    ram: '4 GB+ RAM',
    capability: 'fast',
    description: 'High-efficiency Microsoft open model tailored for Windows & macOS laptops.',
    pullCommand: 'ollama pull phi3.5:3.8b'
  },
  {
    id: 'mistral:7b',
    name: 'Mistral 7B Instruct',
    provider: 'ollama',
    size: '4.1 GB',
    ram: '8 GB+ RAM',
    capability: 'balanced',
    description: 'Proven Apache-2.0 open instruction model for general productivity.',
    pullCommand: 'ollama pull mistral:7b'
  },
  {
    id: 'llava:7b',
    name: 'LLaVA 7B Vision',
    provider: 'ollama',
    size: '4.7 GB',
    ram: '8 GB+ RAM',
    capability: 'vision',
    description: 'Free local vision model to analyze desktop screenshots and UI elements.',
    pullCommand: 'ollama pull llava:7b'
  },
  {
    id: 'moondream:latest',
    name: 'Moondream 2 Vision',
    provider: 'ollama',
    size: '1.7 GB',
    ram: '3 GB+ RAM',
    capability: 'vision',
    description: 'Tiny 1.7 GB computer-use vision model for instant local screen inspection.',
    pullCommand: 'ollama pull moondream:latest'
  }
];

function execFileAsync(bin, args, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: timeoutMs, windowsHide: true, maxBuffer: 15 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error((stderr || err.message || 'Command failed').trim()));
      } else {
        resolve({ stdout: (stdout || '').trim(), stderr: (stderr || '').trim() });
      }
    });
  });
}

function localHttpRequest(port, reqPath, method = 'GET', bodyObj = null, timeoutMs = 600) {
  return new Promise((resolve) => {
    const payload = bodyObj ? JSON.stringify(bodyObj) : null;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path: reqPath,
        method,
        timeout: timeoutMs,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload)
            }
          : {}
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, json: JSON.parse(data) });
          } catch {
            resolve({ ok: false, status: res.statusCode, raw: data });
          }
        });
      }
    );
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, timeout: true });
    });
    req.on('error', () => {
      resolve({ ok: false });
    });
    if (payload) req.write(payload);
    req.end();
  });
}

async function discoverLocalRuntimes() {
  const [ollamaRes, lmStudioRes, llamaCppRes, janRes] = await Promise.all([
    localHttpRequest(11434, '/api/tags', 'GET', null, 550),
    localHttpRequest(1234, '/v1/models', 'GET', null, 550),
    localHttpRequest(8080, '/v1/models', 'GET', null, 550),
    localHttpRequest(1337, '/v1/models', 'GET', null, 550)
  ]);

  const installedModels = [];

  if (ollamaRes.ok && Array.isArray(ollamaRes.json?.models)) {
    for (const m of ollamaRes.json.models) {
      installedModels.push({
        id: m.name,
        name: m.name,
        runtime: 'ollama',
        endpoint: 'http://127.0.0.1:11434',
        sizeBytes: m.size || 0
      });
    }
  }

  if (lmStudioRes.ok && Array.isArray(lmStudioRes.json?.data)) {
    for (const m of lmStudioRes.json.data) {
      installedModels.push({
        id: `lmstudio:${m.id}`,
        name: m.id,
        runtime: 'lmstudio',
        endpoint: 'http://127.0.0.1:1234'
      });
    }
  }

  if (llamaCppRes.ok && Array.isArray(llamaCppRes.json?.data)) {
    for (const m of llamaCppRes.json.data) {
      installedModels.push({
        id: `llamacpp:${m.id}`,
        name: m.id,
        runtime: 'llamacpp',
        endpoint: 'http://127.0.0.1:8080'
      });
    }
  }

  if (janRes.ok && Array.isArray(janRes.json?.data)) {
    for (const m of janRes.json.data) {
      installedModels.push({
        id: `jan:${m.id}`,
        name: m.id,
        runtime: 'jan',
        endpoint: 'http://127.0.0.1:1337'
      });
    }
  }

  return {
    platform: process.platform,
    osLabel: process.platform === 'win32' ? 'Windows' : process.platform === 'darwin' ? 'macOS' : 'Linux',
    arch: os.arch(),
    hostname: os.hostname(),
    runtimes: {
      builtin: { online: true, label: 'Vayun Skydive Instant Core (Node Local Server)' },
      ollama: { online: Boolean(ollamaRes.ok), port: 11434, count: ollamaRes.ok ? (ollamaRes.json?.models?.length || 0) : 0 },
      lmstudio: { online: Boolean(lmStudioRes.ok), port: 1234, count: lmStudioRes.ok ? (lmStudioRes.json?.data?.length || 0) : 0 },
      llamacpp: { online: Boolean(llamaCppRes.ok), port: 8080, count: llamaCppRes.ok ? (llamaCppRes.json?.data?.length || 0) : 0 },
      jan: { online: Boolean(janRes.ok), port: 1337, count: janRes.ok ? (janRes.json?.data?.length || 0) : 0 }
    },
    installedModels,
    catalog: FREE_LOCAL_MODEL_CATALOG
  };
}

async function chatWithLocalModel({ modelId, prompt, systemPrompt }) {
  const cleanModel = (modelId || 'vayun-skydive-core').trim();

  // Route to LM Studio (:1234)
  if (cleanModel.startsWith('lmstudio:')) {
    const rawId = cleanModel.replace('lmstudio:', '');
    const res = await localHttpRequest(
      1234,
      '/v1/chat/completions',
      'POST',
      {
        model: rawId,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt }
        ],
        temperature: 0.25
      },
      25000
    );
    if (res.ok && res.json?.choices?.[0]?.message?.content) {
      return {
        engine: 'lmstudio',
        model: rawId,
        reply: res.json.choices[0].message.content
      };
    }
  }

  // Route to llama.cpp (:8080) or Jan (:1337)
  if (cleanModel.startsWith('llamacpp:') || cleanModel.startsWith('jan:')) {
    const port = cleanModel.startsWith('llamacpp:') ? 8080 : 1337;
    const rawId = cleanModel.replace(/^(llamacpp:|jan:)/, '');
    const res = await localHttpRequest(
      port,
      '/v1/chat/completions',
      'POST',
      {
        model: rawId,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt }
        ],
        temperature: 0.25
      },
      25000
    );
    if (res.ok && res.json?.choices?.[0]?.message?.content) {
      return {
        engine: port === 8080 ? 'llamacpp' : 'jan',
        model: rawId,
        reply: res.json.choices[0].message.content
      };
    }
  }

  // Route to Ollama (:11434) if non-builtin selected
  if (cleanModel !== 'vayun-skydive-core') {
    const res = await localHttpRequest(
      11434,
      '/api/chat',
      'POST',
      {
        model: cleanModel,
        stream: false,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: prompt }
        ]
      },
      30000
    );
    if (res.ok && res.json?.message?.content) {
      return {
        engine: 'ollama',
        model: cleanModel,
        reply: res.json.message.content
      };
    }
  }

  // Built-in deterministic local fallback (zero download required)
  return {
    engine: 'vayun-skydive-core',
    model: 'vayun-skydive-core',
    reply: `Local Skydive Core parsed command cleanly: "${prompt}". You can also pull any free model via \`ollama pull ${cleanModel === 'vayun-skydive-core' ? 'llama3.2:1b' : cleanModel}\` or run LM Studio on port 1234 for open-ended reasoning.`
  };
}

function deterministicPlan(command) {
  const lower = (command || '').toLowerCase();
  const steps = [];

  if (lower.includes('screen') || lower.includes('screenshot') || lower.includes('capture') || lower.includes('see my') || lower.includes('look at')) {
    steps.push({
      id: 'step-screen',
      type: 'capture_screen',
      title: 'Capture live desktop screen',
      params: {},
      overlay: { label: 'SCANNING DESKTOP BUFFER', x: 50, y: 50, w: 72, h: 64 }
    });
  }

  if (lower.includes('running') || lower.includes('apps') || lower.includes('windows') || lower.includes('process')) {
    steps.push({
      id: 'step-windows',
      type: 'list_windows',
      title: 'Inspect active desktop windows',
      params: {},
      overlay: { label: 'ENUMERATING WINDOWS', x: 24, y: 32, w: 42, h: 35 }
    });
  }

  const appRules = [
    { match: ['vs code', 'vscode', 'code'], app: 'vscode', label: 'Visual Studio Code' },
    { match: ['chrome', 'google chrome'], app: 'chrome', label: 'Google Chrome' },
    { match: ['edge', 'msedge'], app: 'edge', label: 'Microsoft Edge' },
    { match: ['safari'], app: 'safari', label: 'Safari' },
    { match: ['notepad', 'notes', 'textedit'], app: 'notepad', label: 'Notepad / Notes' },
    { match: ['calculator', 'calc'], app: 'calculator', label: 'Calculator' },
    { match: ['terminal', 'powershell', 'cmd', 'iterm'], app: 'terminal', label: 'Terminal' },
    { match: ['explorer', 'finder', 'files'], app: 'files', label: 'File Manager' },
    { match: ['settings', 'preferences'], app: 'settings', label: 'System Settings' }
  ];

  for (const rule of appRules) {
    if ((lower.includes('open') || lower.includes('launch') || lower.includes('start')) && rule.match.some((k) => lower.includes(k))) {
      steps.push({
        id: `step-app-${rule.app}`,
        type: 'launch_app',
        title: `Launch ${rule.label}`,
        params: { app: rule.app },
        overlay: { label: `LAUNCH // ${rule.label.toUpperCase()}`, x: 48, y: 45, w: 48, h: 42 }
      });
    }
  }

  const urlMatch = command.match(/(https?:\/\/[^\s]+|(?:github\.com|google\.com|youtube\.com|chatgpt\.com|localhost:\d+)[^\s]*)/i);
  if (urlMatch) {
    const rawUrl = urlMatch[0].startsWith('http') ? urlMatch[0] : `https://${urlMatch[0]}`;
    steps.push({
      id: 'step-url',
      type: 'open_url',
      title: `Navigate browser to ${rawUrl}`,
      params: { url: rawUrl },
      overlay: { label: `NAVIGATE // ${rawUrl}`, x: 50, y: 18, w: 68, h: 14 }
    });
  }

  const typeMatch = command.match(/type\s+["']([^"']+)["']/i) || command.match(/write\s+["']([^"']+)["']/i);
  if (typeMatch) {
    steps.push({
      id: 'step-type',
      type: 'type_text',
      title: `Type "${typeMatch[1]}" into active app`,
      params: { text: typeMatch[1] },
      overlay: { label: `KEYSTROKE STREAM: "${typeMatch[1]}"`, x: 50, y: 62, w: 54, h: 18 }
    });
  }

  if (lower.includes('note') && (lower.includes('desktop') || lower.includes('create') || lower.includes('save'))) {
    steps.push({
      id: 'step-note',
      type: 'write_desktop_note',
      title: 'Create Desktop note file',
      params: {
        filename: 'vayun_skydive_note.md',
        content: `# Vayun Skydive Note\nCreated locally on ${new Date().toLocaleString()}\n\nPrompt: ${command}\n`
      },
      overlay: { label: 'WRITE // ~/Desktop/vayun_skydive_note.md', x: 75, y: 28, w: 36, h: 22 }
    });
  }

  if (lower.includes('clipboard') && lower.includes('copy')) {
    steps.push({
      id: 'step-clip-set',
      type: 'set_clipboard',
      title: 'Copy summary to system clipboard',
      params: { text: `Vayun Skydive Local Action (${os.platform()} ${os.arch()}): ${command}` },
      overlay: { label: 'CLIPBOARD SYNCED', x: 50, y: 80, w: 40, h: 12 }
    });
  } else if (lower.includes('clipboard') || lower.includes('paste')) {
    steps.push({
      id: 'step-clip-get',
      type: 'get_clipboard',
      title: 'Read system clipboard text',
      params: {},
      overlay: { label: 'READ SYSTEM CLIPBOARD', x: 50, y: 80, w: 40, h: 12 }
    });
  }

  // Fallback smart action: inspect active windows + capture screen if user gave an open-ended desktop goal
  if (steps.length === 0) {
    steps.push(
      {
        id: 'step-screen-init',
        type: 'capture_screen',
        title: 'Capture current desktop state',
        params: {},
        overlay: { label: 'SKYDIVE VISION CAPTURE', x: 50, y: 50, w: 70, h: 60 }
      },
      {
        id: 'step-windows-init',
        type: 'list_windows',
        title: 'Read open apps & window titles',
        params: {},
        overlay: { label: 'WINDOW TREE READOUT', x: 28, y: 35, w: 44, h: 30 }
      }
    );
  }

  return steps;
}

async function planSkydiveActions(command, modelId = 'vayun-skydive-core') {
  const basePlan = deterministicPlan(command);
  let llmNotes = '';
  let usedEngine = 'vayun-skydive-core';

  if (modelId && modelId !== 'vayun-skydive-core') {
    const sys = [
      'You are Vayun Skydive for Windows and macOS.',
      'Return ONLY a compact JSON object: {"summary":"short 1-line plan","steps":[{"type":"capture_screen|list_windows|launch_app|open_url|type_text|set_clipboard|get_clipboard|write_desktop_note","title":"short step","params":{}}]}.',
      'Supported apps for launch_app params.app: vscode, chrome, edge, safari, notepad, calculator, terminal, files, settings.'
    ].join(' ');
    const modelRes = await chatWithLocalModel({ modelId, prompt: command, systemPrompt: sys });
    usedEngine = modelRes.engine;
    llmNotes = modelRes.reply || '';

    try {
      const jsonBlock = llmNotes.match(/\{[\s\S]*\}/);
      if (jsonBlock) {
        const parsed = JSON.parse(jsonBlock[0]);
        if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
          const mapped = parsed.steps.slice(0, 6).map((s, idx) => ({
            id: `llm-step-${idx + 1}`,
            type: s.type || 'list_windows',
            title: s.title || s.type || 'Desktop action',
            params: s.params || {},
            overlay: { label: (s.title || 'ACTION').toUpperCase(), x: 45 + (idx % 3) * 10, y: 30 + idx * 12, w: 44, h: 24 }
          }));
          return {
            summary: parsed.summary || `Planned ${mapped.length} desktop action(s) via ${modelId}`,
            modelUsed: modelId,
            engine: usedEngine,
            steps: mapped
          };
        }
      }
    } catch {
      // Fall back cleanly to deterministic planner while preserving model engine metadata
    }
  }

  return {
    summary: `Planned ${basePlan.length} real-time ${process.platform === 'darwin' ? 'macOS' : 'Windows'} action(s)`,
    modelUsed: modelId || 'vayun-skydive-core',
    engine: usedEngine,
    llmNotes: llmNotes || undefined,
    steps: basePlan
  };
}

async function captureDesktopScreenshot() {
  const tmpFile = path.join(os.tmpdir(), `vayun_skydive_${Date.now()}.png`);
  try {
    if (process.platform === 'win32') {
      const psScript = [
        'Add-Type -AssemblyName System.Windows.Forms,System.Drawing;',
        '$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds;',
        '$bmp = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height);',
        '$g = [System.Drawing.Graphics]::FromImage($bmp);',
        '$g.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size);',
        '$targetW = [Math]::Min(1280, $bounds.Width);',
        '$targetH = [int]($bounds.Height * ($targetW / $bounds.Width));',
        '$thumb = New-Object System.Drawing.Bitmap($bmp, $targetW, $targetH);',
        `$thumb.Save('${tmpFile.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png);`,
        '$thumb.Dispose(); $g.Dispose(); $bmp.Dispose();',
        'Write-Output "$($bounds.Width)x$($bounds.Height)"'
      ].join(' ');
      const res = await execFileAsync('powershell', ['-NoProfile', '-Command', psScript], 10000);
      const buf = fs.readFileSync(tmpFile);
      return {
        imageDataUrl: `data:image/png;base64,${buf.toString('base64')}`,
        resolution: res.stdout || 'Primary Screen',
        platform: 'win32'
      };
    }

    if (process.platform === 'darwin') {
      await execFileAsync('screencapture', ['-x', '-t', 'png', tmpFile], 8000);
      const buf = fs.readFileSync(tmpFile);
      return {
        imageDataUrl: `data:image/png;base64,${buf.toString('base64')}`,
        resolution: 'macOS Display',
        platform: 'darwin'
      };
    }

    throw new Error(`Screen capture is currently supported on Windows and macOS (detected ${process.platform}).`);
  } finally {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // Ignore cleanup error
    }
  }
}

async function executeSkydiveStep(step) {
  const started = Date.now();
  const type = step?.type;
  const params = step?.params || {};
  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';

  if (type === 'capture_screen') {
    const shot = await captureDesktopScreenshot();
    return {
      ok: true,
      durationMs: Date.now() - started,
      output: `Captured live ${shot.resolution} desktop frame`,
      screenshot: shot.imageDataUrl,
      resolution: shot.resolution
    };
  }

  if (type === 'list_windows') {
    if (isWin) {
      const cmd = `Get-Process | Where-Object { $_.MainWindowTitle } | Select-Object -First 12 @{N='app';E={$_.ProcessName}}, @{N='title';E={$_.MainWindowTitle}} | ConvertTo-Json -Compress`;
      const res = await execFileAsync('powershell', ['-NoProfile', '-Command', cmd], 6000);
      return { ok: true, durationMs: Date.now() - started, output: res.stdout || 'No foreground windows' };
    }
    if (isMac) {
      const res = await execFileAsync('osascript', ['-e', 'tell application "System Events" to get name of every process whose visible is true'], 6000);
      return { ok: true, durationMs: Date.now() - started, output: res.stdout };
    }
    return { ok: true, durationMs: Date.now() - started, output: `Host platform: ${process.platform}` };
  }

  if (type === 'launch_app') {
    const appKey = String(params.app || '').toLowerCase();
    const winMap = {
      vscode: 'code',
      chrome: 'chrome',
      edge: 'msedge',
      notepad: 'notepad',
      calculator: 'calc',
      terminal: 'powershell',
      files: 'explorer',
      settings: 'ms-settings:'
    };
    const macMap = {
      vscode: 'Visual Studio Code',
      chrome: 'Google Chrome',
      safari: 'Safari',
      notepad: 'Notes',
      calculator: 'Calculator',
      terminal: 'Terminal',
      files: 'Finder',
      settings: 'System Settings'
    };

    if (isWin) {
      const target = winMap[appKey] || appKey;
      if (!/^[a-zA-Z0-9.:_-]+$/.test(target)) {
        throw new Error('Unsupported app identifier');
      }
      await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process '${target}'`], 6000);
      return { ok: true, durationMs: Date.now() - started, output: `Launched Windows app: ${target}` };
    }
    if (isMac) {
      const target = macMap[appKey] || appKey;
      await execFileAsync('open', ['-a', target], 6000);
      return { ok: true, durationMs: Date.now() - started, output: `Launched macOS app: ${target}` };
    }
    throw new Error(`Unsupported OS for launch_app: ${process.platform}`);
  }

  if (type === 'open_url') {
    const url = String(params.url || '');
    if (!/^https?:\/\/[^\s"'`]+$/i.test(url)) {
      throw new Error('Invalid URL (must begin with http:// or https://)');
    }
    if (isWin) {
      await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process '${url.replace(/'/g, "''")}'`], 6000);
    } else if (isMac) {
      await execFileAsync('open', [url], 6000);
    }
    return { ok: true, durationMs: Date.now() - started, output: `Opened ${url} in desktop browser` };
  }

  if (type === 'type_text') {
    const text = String(params.text || '').slice(0, 300);
    if (isWin) {
      const escaped = text.replace(/([+^%~(){}[\]])/g, '{$1}').replace(/'/g, "''");
      const ps = `$wshell = New-Object -ComObject wscript.shell; Start-Sleep -Milliseconds 120; $wshell.SendKeys('${escaped}')`;
      await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 6000);
    } else if (isMac) {
      const escaped = text.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      await execFileAsync('osascript', ['-e', `tell application "System Events" to keystroke "${escaped}"`], 6000);
    }
    return { ok: true, durationMs: Date.now() - started, output: `Typed ${text.length} chars into active focus` };
  }

  if (type === 'click_xy') {
    const x = Math.max(0, Math.round(Number(params.x || 0)));
    const y = Math.max(0, Math.round(Number(params.y || 0)));
    if (isWin) {
      const ps = [
        'Add-Type -MemberDefinition "[DllImport(\\"user32.dll\\")] public static extern bool SetCursorPos(int X, int Y); [DllImport(\\"user32.dll\\")] public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);" -Name WinMouse -Namespace Vayun;',
        `[Vayun.WinMouse]::SetCursorPos(${x}, ${y});`,
        '[Vayun.WinMouse]::mouse_event(0x02, 0, 0, 0, 0); [Vayun.WinMouse]::mouse_event(0x04, 0, 0, 0, 0);'
      ].join(' ');
      await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 6000);
      return { ok: true, durationMs: Date.now() - started, output: `Clicked screen coordinate (${x}, ${y})` };
    }
    if (isMac) {
      await execFileAsync('osascript', ['-e', `tell application "System Events" to click at {${x}, ${y}}`], 6000);
      return { ok: true, durationMs: Date.now() - started, output: `Clicked macOS screen coordinate (${x}, ${y})` };
    }
    throw new Error('Click requires Windows or macOS');
  }

  if (type === 'set_clipboard') {
    const text = String(params.text || '');
    if (isWin) {
      await execFileAsync('powershell', ['-NoProfile', '-Command', `Set-Clipboard -Value '${text.replace(/'/g, "''")}'`], 5000);
    } else if (isMac) {
      await execFileAsync('sh', ['-c', `printf %s "${text.replace(/"/g, '\\"')}" | pbcopy`], 5000);
    }
    return { ok: true, durationMs: Date.now() - started, output: `Copied ${text.length} chars to OS clipboard` };
  }

  if (type === 'get_clipboard') {
    if (isWin) {
      const res = await execFileAsync('powershell', ['-NoProfile', '-Command', 'Get-Clipboard'], 5000);
      return { ok: true, durationMs: Date.now() - started, output: res.stdout || '(Clipboard is empty)' };
    }
    if (isMac) {
      const res = await execFileAsync('pbpaste', [], 5000);
      return { ok: true, durationMs: Date.now() - started, output: res.stdout || '(Clipboard is empty)' };
    }
    return { ok: true, durationMs: Date.now() - started, output: '(Unsupported OS)' };
  }

  if (type === 'write_desktop_note') {
    const desktopDir = path.join(os.homedir(), 'Desktop');
    const safeName = String(params.filename || 'vayun_skydive_note.md').replace(/[^a-zA-Z0-9._-]/g, '_');
    const targetPath = path.join(desktopDir, safeName);
    const body = String(params.content || '# Vayun Skydive Note\n');
    fs.mkdirSync(desktopDir, { recursive: true });
    fs.writeFileSync(targetPath, body, 'utf8');
    return { ok: true, durationMs: Date.now() - started, output: `Saved local note: ${targetPath}` };
  }

  throw new Error(`Unknown Skydive step type: ${type}`);
}

function getCompanionInstallerScript(targetOs, modelsToPull = ['llama3.2:1b', 'qwen2.5-coder:7b', 'deepseek-r1:1.5b']) {
  const safeModels = (Array.isArray(modelsToPull) ? modelsToPull : [])
    .filter((m) => /^[a-zA-Z0-9._:-]+$/.test(m) && m !== 'vayun-skydive-core');

  if (targetOs === 'mac') {
    const pullLines = safeModels.map((m) => `echo "Pulling free local model: ${m}..."\nollama pull ${m}`).join('\n');
    return {
      filename: 'vayun-skydive-macos.command',
      mime: 'text/plain;charset=utf-8',
      content: `#!/bin/bash
set -e
echo "================================================="
echo " vayun.xyz_ Skydive Companion for macOS"
echo "================================================="

if ! command -v ollama >/dev/null 2>&1; then
  echo "Installing Ollama via Homebrew..."
  brew install ollama || echo "Install Ollama manually from https://ollama.com/download"
fi

echo "Starting Ollama local server..."
nohup ollama serve >/dev/null 2>&1 &
sleep 2

${pullLines}

echo "Opening vayun.xyz_ Skydive Desktop Interface..."
open "http://localhost:3000/#vayun-skydive"
echo "Done! Leave local server running in background."
`
    };
  }

  const winPullLines = safeModels.map((m) => `echo Pulling free local model: ${m}\r\nollama pull ${m}`).join('\r\n');
  return {
    filename: 'vayun-skydive-windows.bat',
    mime: 'text/plain;charset=utf-8',
    content: `@echo off
title vayun.xyz_ Skydive Companion for Windows
echo =================================================
echo  vayun.xyz_ Skydive Companion for Windows
echo =================================================

where ollama >nul 2>nul
if %errorlevel% neq 0 (
  echo Installing Ollama via winget...
  winget install -e --id Ollama.Ollama --accept-package-agreements --accept-source-agreements
)

echo Starting Ollama local inference server...
start "" /min ollama serve
timeout /t 2 /nobreak >nul

${winPullLines}

echo Launching vayun.xyz_ Skydive Desktop Window...
start "" msedge --app="http://localhost:3000/#vayun-skydive" 2>nul || start "" "http://localhost:3000/#vayun-skydive"
echo Ready!
`
  };
}

module.exports = {
  FREE_LOCAL_MODEL_CATALOG,
  discoverLocalRuntimes,
  chatWithLocalModel,
  planSkydiveActions,
  executeSkydiveStep,
  getCompanionInstallerScript
};
