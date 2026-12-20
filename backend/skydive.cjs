/**
 * Vayun Skydive — 5-Layer Local AI Desktop Agent Engine (Windows & macOS)
 * 1. Desktop Overlay & Shell Bridge
 * 2. Live Screen & Audio Capture Bridge
 * 3. Multimodal Reasoning Engine (13+ Free Local Models + VLM + Instant Core)
 * 4. OS Control & Input Injection (Windows UI Automation / macOS AXUI + Cursor Priority Guard)
 * 5. Safety & Interrupt Layer (Fast Local Classifier + Double-Tap Esc Kill-Switch)
 *
 * 100% Free Forever • Zero Subscription • Built for Everyone & Bharat
 */

const os = require('os');
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const { execFile, spawn } = require('child_process');

const FREE_LOCAL_MODEL_CATALOG = [
  {
    id: 'auto-smart',
    name: 'Smart Auto-Router (Gemini / ChatGPT / Local)',
    provider: 'auto',
    size: 'Auto',
    ram: 'Laptop Optimized',
    capability: 'actions',
    indianFriendly: true,
    description: 'Automatically picks Gemini (if key set), ChatGPT (if key set), running Ollama model, or Built-in Core — breaks tasks into small steps.',
    pullCommand: 'Built-in Smart Router'
  },
  {
    id: 'gemini:gemini-2.5-flash',
    name: 'Google Gemini 2.5 Flash (Free API Key)',
    provider: 'gemini',
    size: 'Cloud (Free Tier)',
    ram: '0 MB RAM',
    capability: 'vision',
    indianFriendly: true,
    description: 'Fast multimodal Gemini planner & screen vision using your free Google AI Studio key — ideal for 4–8 GB RAM laptops.',
    pullCommand: 'Requires Free Gemini Key (aistudio.google.com)'
  },
  {
    id: 'openai:gpt-4o-mini',
    name: 'ChatGPT (OpenAI GPT-4o Mini)',
    provider: 'openai',
    size: 'Cloud API',
    ram: '0 MB RAM',
    capability: 'vision',
    indianFriendly: true,
    description: 'Fast OpenAI ChatGPT task decomposer & vision engine using your OpenAI API key.',
    pullCommand: 'Requires OpenAI API Key'
  },
  {
    id: 'vayun-skydive-core',
    name: 'Vayun Skydive Instant Core',
    provider: 'built-in',
    size: '0 MB (Built-in)',
    ram: 'RAM Native',
    capability: 'actions',
    indianFriendly: true,
    description: 'Zero-latency deterministic desktop, UI-tree & Hinglish command planner built into Vayun — always online with zero downloads.',
    pullCommand: 'Built-in (No pull required)'
  },
  {
    id: 'llama3.2:1b',
    name: 'Llama 3.2 1B Instruct',
    provider: 'ollama',
    size: '1.3 GB',
    ram: '2 GB+ RAM',
    capability: 'fast',
    indianFriendly: true,
    description: 'Ultra-fast Meta open model for 4 GB RAM laptops, voice commands, and instant desktop navigation.',
    pullCommand: 'ollama pull llama3.2:1b'
  },
  {
    id: 'llama3.2:3b',
    name: 'Llama 3.2 3B Instruct',
    provider: 'ollama',
    size: '2.0 GB',
    ram: '4 GB+ RAM',
    capability: 'balanced',
    indianFriendly: true,
    description: 'Balanced Meta model for multi-step Windows & macOS task orchestration, letters, and study notes.',
    pullCommand: 'ollama pull llama3.2:3b'
  },
  {
    id: 'llama3.1:8b',
    name: 'Llama 3.1 8B',
    provider: 'ollama',
    size: '4.9 GB',
    ram: '8 GB+ RAM',
    capability: 'reasoning',
    indianFriendly: false,
    description: 'Full 8B open-weights powerhouse for complex automation, writing, and deep analysis.',
    pullCommand: 'ollama pull llama3.1:8b'
  },
  {
    id: 'qwen2.5-coder:7b',
    name: 'Qwen 2.5 Coder 7B',
    provider: 'ollama',
    size: '4.7 GB',
    ram: '8 GB+ RAM',
    capability: 'code',
    indianFriendly: true,
    description: 'Top-tier free coding & shell scripting model for VS Code, placements, terminals, and debugging.',
    pullCommand: 'ollama pull qwen2.5-coder:7b'
  },
  {
    id: 'qwen2.5:3b',
    name: 'Qwen 2.5 3B (Multilingual)',
    provider: 'ollama',
    size: '1.9 GB',
    ram: '4 GB+ RAM',
    capability: 'fast',
    indianFriendly: true,
    description: 'Compact multilingual model with strong English, Hindi & Indian language comprehension.',
    pullCommand: 'ollama pull qwen2.5:3b'
  },
  {
    id: 'deepseek-r1:1.5b',
    name: 'DeepSeek R1 1.5B Distill',
    provider: 'ollama',
    size: '1.1 GB',
    ram: '2 GB+ RAM',
    capability: 'reasoning',
    indianFriendly: true,
    description: 'Fast step-by-step chain-of-thought reasoning model for JEE/GATE/coding prep on modest laptops.',
    pullCommand: 'ollama pull deepseek-r1:1.5b'
  },
  {
    id: 'deepseek-r1:7b',
    name: 'DeepSeek R1 7B Distill',
    provider: 'ollama',
    size: '4.7 GB',
    ram: '8 GB+ RAM',
    capability: 'reasoning',
    indianFriendly: false,
    description: 'Deep reasoning open model for system troubleshooting & complex multi-app workflows.',
    pullCommand: 'ollama pull deepseek-r1:7b'
  },
  {
    id: 'gemma3:4b',
    name: 'Google Gemma 3 4B (Vision)',
    provider: 'ollama',
    size: '3.3 GB',
    ram: '6 GB+ RAM',
    capability: 'vision',
    indianFriendly: true,
    description: 'Google open multimodal VLM supporting live screen frames, Indian languages, and visual UI reasoning.',
    pullCommand: 'ollama pull gemma3:4b'
  },
  {
    id: 'phi3.5:3.8b',
    name: 'Microsoft Phi-3.5 Mini',
    provider: 'ollama',
    size: '2.2 GB',
    ram: '4 GB+ RAM',
    capability: 'fast',
    indianFriendly: true,
    description: 'High-efficiency Microsoft open model tailored for Windows & macOS student laptops.',
    pullCommand: 'ollama pull phi3.5:3.8b'
  },
  {
    id: 'mistral:7b',
    name: 'Mistral 7B Instruct',
    provider: 'ollama',
    size: '4.1 GB',
    ram: '8 GB+ RAM',
    capability: 'balanced',
    indianFriendly: false,
    description: 'Proven Apache-2.0 open instruction model for general productivity and drafting.',
    pullCommand: 'ollama pull mistral:7b'
  },
  {
    id: 'llava:7b',
    name: 'LLaVA 7B Vision',
    provider: 'ollama',
    size: '4.7 GB',
    ram: '8 GB+ RAM',
    capability: 'vision',
    indianFriendly: false,
    description: 'Free local vision-language model to analyze desktop screenshots, forms, and UI elements.',
    pullCommand: 'ollama pull llava:7b'
  },
  {
    id: 'moondream:latest',
    name: 'Moondream 2 Vision',
    provider: 'ollama',
    size: '1.7 GB',
    ram: '3 GB+ RAM',
    capability: 'vision',
    indianFriendly: true,
    description: 'Tiny 1.7 GB computer-use VLM for low-latency local screen inspection on budget hardware.',
    pullCommand: 'ollama pull moondream:latest'
  }
];

const INDIA_PORTALS = [
  { keys: ['digilocker', 'digi locker'], url: 'https://www.digilocker.gov.in', label: 'DigiLocker India' },
  { keys: ['irctc', 'train ticket', 'rail'], url: 'https://www.irctc.co.in', label: 'IRCTC Rail Connect' },
  { keys: ['uidai', 'aadhaar', 'aadhar'], url: 'https://uidai.gov.in', label: 'UIDAI Aadhaar Portal' },
  { keys: ['income tax', 'itr', 'pan card', 'efiling'], url: 'https://www.incometax.gov.in', label: 'Income Tax e-Filing' },
  { keys: ['epfo', 'pf balance', 'uan'], url: 'https://www.epfindia.gov.in', label: 'EPFO Member Portal' },
  { keys: ['parivahan', 'dl', 'driving licence', 'rc status', 'vahan'], url: 'https://parivahan.gov.in', label: 'Parivahan Sewa' },
  { keys: ['umang'], url: 'https://web.umang.gov.in', label: 'UMANG Gov Portal' },
  { keys: ['bhashini'], url: 'https://bhashini.gov.in', label: 'BHASHINI Indian AI' },
  { keys: ['swayam', 'nptel'], url: 'https://swayam.gov.in', label: 'SWAYAM Free Courses' },
  { keys: ['ncert', 'diksha'], url: 'https://ncert.nic.in', label: 'NCERT Textbooks' },
  { keys: ['nta', 'jee', 'neet', 'cuet'], url: 'https://www.nta.ac.in', label: 'NTA Exam Portal' },
  { keys: ['npci', 'upi'], url: 'https://www.npci.org.in', label: 'NPCI / UPI' },
  { keys: ['whatsapp', 'whatsapp web'], url: 'https://web.whatsapp.com', label: 'WhatsApp Web' },
  { keys: ['youtube'], url: 'https://www.youtube.com', label: 'YouTube' },
  { keys: ['github'], url: 'https://github.com', label: 'GitHub' },
  { keys: ['gmail', 'email'], url: 'https://mail.google.com', label: 'Gmail' },
  { keys: ['google maps', 'google map', 'gmaps', 'maps'], url: 'https://www.google.com/maps', label: 'Google Maps' },
  { keys: ['google'], url: 'https://www.google.com', label: 'Google Search' },
  { keys: ['chatgpt'], url: 'https://chatgpt.com', label: 'ChatGPT Web' },
  { keys: ['stackoverflow', 'stack overflow'], url: 'https://stackoverflow.com', label: 'Stack Overflow' }
];

// Active Ollama pull jobs + Global Kill-Switch State + Cursor Priority State
const pullJobs = new Map();
let killSwitchState = {
  aborted: false,
  reason: '',
  triggeredAt: 0
};
let lastAgentCursorPos = null;

function spawnDetachedBrowser(exePath, url) {
  return new Promise((resolve, reject) => {
    try {
      const child = spawn(exePath, [url], { detached: true, stdio: 'ignore', windowsHide: false });
      let settled = false;
      child.once('error', (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      });
      setTimeout(() => {
        if (!settled) {
          settled = true;
          child.unref();
          resolve(true);
        }
      }, 120);
    } catch (err) {
      reject(err);
    }
  });
}

async function openUrlOnWindows(url) {
  // Tier 1: Direct installed browser launch (fast, zero shell escaping/timeout bugs on ?, &, %)
  const browserCandidates = [
    path.join('C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'),
    path.join('C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'),
    path.join(os.homedir(), 'AppData\\Local\\Google\\Chrome\\Application\\chrome.exe'),
    path.join('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'),
    path.join('C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'),
    path.join('C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'),
    path.join('C:\\Program Files\\Mozilla Firefox\\firefox.exe')
  ];
  for (const exe of browserCandidates) {
    if (fs.existsSync(exe)) {
      try {
        await spawnDetachedBrowser(exe, url);
        return path.basename(exe);
      } catch {
        // try next
      }
    }
  }

  // Tier 2: PowerShell ShellExecute default browser (12s timeout)
  try {
    await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process '${url.replace(/'/g, "''")}'`], 12000);
    return 'default Windows browser';
  } catch {
    // Tier 3: Windows native URL handler fallback (rundll32 accepts raw URL with & safely)
    await execFileAsync('rundll32.exe', ['url.dll,FileProtocolHandler', url], 10000);
    return 'Windows URL handler';
  }
}

function execFileAsync(bin, args, timeoutMs = 9000) {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { timeout: timeoutMs, windowsHide: true, maxBuffer: 20 * 1024 * 1024 }, (err, stdout, stderr) => {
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

// ============================================================================
// LAYER 5: SAFETY & INTERRUPT LAYER (Local Fast Classifier + Kill-Switch)
// ============================================================================
const DESTRUCTIVE_PATTERNS = [
  /\b(?:rm\s+-rf|del\s+\/[sfq]|rmdir\s+\/s|remove-item\s+.*-recurse|format\s+[a-z]:|diskpart\b|cipher\s+\/w)/i,
  /\b(?:delete\s+(?:all\s+)?files|wipe\s+(?:disk|drive|system)|erase\s+(?:folder|drive)|shred)\b/i,
  /\b(?:shutdown|restart-computer|stop-computer|reboot|logoff)\b/i,
  /\b(?:reg\s+delete|bcdedit|net\s+user\s+.*\/delete|taskkill\s+\/f\s+\/im\s+(?:explorer|csrss|winlogon|lsass))\b/i
];

function classifyActionSafety(step, rawCommand = '') {
  const combined = `${rawCommand || ''} ${step?.title || ''} ${JSON.stringify(step?.params || {})}`;
  for (const pat of DESTRUCTIVE_PATTERNS) {
    if (pat.test(combined)) {
      return {
        verdict: 'BLOCKED',
        reason: 'Safety Classifier blocked potentially destructive OS/file-deletion action.',
        rule: pat.source
      };
    }
  }

  const type = step?.type || '';
  if (type === 'click_xy' || type === 'type_text' || type === 'press_hotkey' || type === 'lock_screen' || (type === 'window_action' && step?.params?.action === 'close')) {
    return {
      verdict: 'CAUTION',
      reason: 'State-changing OS input — monitored by Mouse Priority Guard & 2× Esc Kill-Switch.'
    };
  }

  return {
    verdict: 'SAFE',
    reason: 'Read-only or non-destructive local desktop action.'
  };
}

function triggerKillSwitch(reason = 'Double-Tap Esc Kill-Switch activated') {
  killSwitchState = {
    aborted: true,
    reason,
    triggeredAt: Date.now()
  };
  return killSwitchState;
}

function resetKillSwitch() {
  killSwitchState = {
    aborted: false,
    reason: '',
    triggeredAt: 0
  };
  return killSwitchState;
}

function getKillSwitchStatus() {
  return killSwitchState;
}

// ============================================================================
// LAYER 4: CURSOR PRIORITY HOOK & ACCESSIBILITY UI TREE
// ============================================================================
async function getSystemCursorPosition() {
  if (process.platform === 'win32') {
    const ps = 'Add-Type -MemberDefinition "[DllImport(\\"user32.dll\\")] public static extern bool SetProcessDPIAware();" -Name WinCurDpi -Namespace Vayun; [Vayun.WinCurDpi]::SetProcessDPIAware() | Out-Null; Add-Type -AssemblyName System.Windows.Forms; $p = [System.Windows.Forms.Cursor]::Position; Write-Output "$($p.X),$($p.Y)"';
    const res = await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 3000);
    const [x, y] = res.stdout.split(',').map(Number);
    return { x: x || 0, y: y || 0 };
  }
  return { x: 0, y: 0 };
}

async function readUiAutomationTree() {
  if (process.platform === 'win32') {
    const ps = [
      'Add-Type -AssemblyName UIAutomationClient,UIAutomationTypes;',
      '$root = [System.Windows.Automation.AutomationElement]::FocusedElement;',
      'if (-not $root) { $root = [System.Windows.Automation.AutomationElement]::RootElement };',
      '$walker = [System.Windows.Automation.TreeWalker]::ControlViewWalker;',
      '$win = $root;',
      'while ($win -and $win.Current.ControlType.ProgrammaticName -ne "ControlType.Window") { $p = $walker.GetParent($win); if (-not $p -or $p -eq [System.Windows.Automation.AutomationElement]::RootElement) { break }; $win = $p };',
      '$cond = [System.Windows.Automation.Condition]::TrueCondition;',
      '$nodes = $win.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond) | Select-Object -First 32;',
      '$out = @();',
      'foreach ($n in $nodes) {',
      '  $r = $n.Current.BoundingRectangle;',
      '  if ($n.Current.Name -and -not $r.IsEmpty -and $r.Width -gt 0 -and $r.Height -gt 0) {',
      '    $out += [PSCustomObject]@{ name=$n.Current.Name; type=($n.Current.ControlType.ProgrammaticName -replace "ControlType\\.",""); x=[int]$r.X; y=[int]$r.Y; w=[int]$r.Width; h=[int]$r.Height }',
      '  }',
      '}',
      '[PSCustomObject]@{ window=$win.Current.Name; elements=$out } | ConvertTo-Json -Compress -Depth 4'
    ].join(' ');
    const res = await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 7000);
    return JSON.parse(res.stdout || '{"window":"Desktop","elements":[]}');
  }

  if (process.platform === 'darwin') {
    const res = await execFileAsync(
      'osascript',
      ['-e', 'tell application "System Events" to get name of UI elements of front window of (first application process whose frontmost is true)'],
      6000
    );
    const items = (res.stdout || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 25)
      .map((name, i) => ({ name, type: 'AXUIElement', x: 100, y: 80 + i * 24, w: 220, h: 24 }));
    return { window: 'macOS Front Window', elements: items };
  }

  return { window: process.platform, elements: [] };
}

// ============================================================================
// LAYER 1: NATIVE TRANSPARENT CLICK-THROUGH OS OVERLAY FLASH (Windows WPF)
// ============================================================================
async function showNativeDesktopHighlight({ x = 200, y = 200, w = 320, h = 160, label = 'SKYDIVE TARGET', durationMs = 2200 }) {
  if (process.platform !== 'win32') {
    return { ok: true, output: `Simulated overlay [${label}] (${x},${y} ${w}x${h}) on ${process.platform}` };
  }
  const safeLabel = String(label || 'SKYDIVE').replace(/[^a-zA-Z0-9 .:/_-]/g, '').slice(0, 48);
  const ps = [
    'Add-Type -AssemblyName PresentationFramework,PresentationCore,WindowsBase;',
    'Add-Type -MemberDefinition "[DllImport(\\"user32.dll\\")] public static extern int GetWindowLong(IntPtr h, int idx); [DllImport(\\"user32.dll\\")] public static extern int SetWindowLong(IntPtr h, int idx, int val);" -Name WinEx -Namespace Vayun;',
    `$win = New-Object System.Windows.Window;`,
    `$win.WindowStyle = 'None'; $win.AllowsTransparency = $true; $win.Background = 'Transparent'; $win.Topmost = $true; $win.ShowInTaskbar = $false;`,
    `$win.Left = ${Math.max(0, Math.round(x))}; $win.Top = ${Math.max(0, Math.round(y))}; $win.Width = ${Math.max(80, Math.round(w))}; $win.Height = ${Math.max(48, Math.round(h))};`,
    `$border = New-Object System.Windows.Controls.Border; $border.BorderBrush = '#1CC8FF'; $border.BorderThickness = '3'; $border.CornerRadius = '8'; $border.Background = '#141CC8FF';`,
    `$txt = New-Object System.Windows.Controls.TextBlock; $txt.Text = '${safeLabel}'; $txt.Foreground = '#1CC8FF'; $txt.Background = '#CC0B0D12'; $txt.FontFamily = 'Consolas'; $txt.FontSize = 11; $txt.Padding = '6,2,6,2'; $txt.HorizontalAlignment = 'Left'; $txt.VerticalAlignment = 'Top';`,
    `$border.Child = $txt; $win.Content = $border;`,
    `$win.Add_SourceInitialized({ $h = (New-Object System.Windows.Interop.WindowInteropHelper($win)).Handle; $ex = [Vayun.WinEx]::GetWindowLong($h, -20); [Vayun.WinEx]::SetWindowLong($h, -20, $ex -bor 0x20 -bor 0x80000) | Out-Null });`,
    `$timer = New-Object System.Windows.Threading.DispatcherTimer; $timer.Interval = [TimeSpan]::FromMilliseconds(${Math.min(4000, Math.max(800, Number(durationMs) || 2000))}); $timer.Add_Tick({ $timer.Stop(); $win.Close() }); $timer.Start();`,
    `$win.ShowDialog() | Out-Null`
  ].join(' ');
  // Run non-blocking so API returns immediately while native HUD glows on desktop
  execFile('powershell', ['-NoProfile', '-STA', '-Command', ps], { windowsHide: true, timeout: 6000 }, () => {});
  return { ok: true, output: `Rendered native transparent click-through HUD overlay: ${safeLabel}` };
}

// ============================================================================
// MODEL DISCOVERY, STREAMING PULL & MULTIMODAL CHAT
// ============================================================================
async function discoverLocalRuntimes() {
  const [ollamaRes, lmStudioRes, llamaCppRes, janRes] = await Promise.all([
    localHttpRequest(11434, '/api/tags', 'GET', null, 600),
    localHttpRequest(1234, '/v1/models', 'GET', null, 600),
    localHttpRequest(8080, '/v1/models', 'GET', null, 600),
    localHttpRequest(1337, '/v1/models', 'GET', null, 600)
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
    username: os.userInfo().username,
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

function startOllamaPull(modelId) {
  const clean = String(modelId || '').trim();
  if (!/^[a-zA-Z0-9._:-]+$/.test(clean) || clean === 'vayun-skydive-core') {
    throw new Error('Invalid Ollama model identifier');
  }

  const existing = pullJobs.get(clean);
  if (existing && existing.status === 'pulling') {
    return existing;
  }

  const job = {
    modelId: clean,
    status: 'pulling',
    percent: 0,
    detail: 'Connecting to local Ollama daemon on :11434...',
    startedAt: Date.now()
  };
  pullJobs.set(clean, job);

  const payload = JSON.stringify({ name: clean, stream: true });
  const req = http.request(
    {
      hostname: '127.0.0.1',
      port: 11434,
      path: '/api/pull',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    },
    (res) => {
      let buffer = '';
      res.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const evt = JSON.parse(line);
            if (evt.error) {
              job.status = 'error';
              job.detail = evt.error;
            } else {
              job.detail = evt.status || job.detail;
              if (evt.total && evt.completed) {
                job.percent = Math.min(100, Math.round((evt.completed / evt.total) * 100));
              }
              if (evt.status === 'success') {
                job.status = 'done';
                job.percent = 100;
                job.detail = `${clean} pulled and ready locally!`;
              }
            }
          } catch {
            // ignore partial line
          }
        }
      });
      res.on('end', () => {
        if (job.status === 'pulling') {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            job.status = 'done';
            job.percent = 100;
            job.detail = `${clean} ready`;
          } else {
            job.status = 'error';
            job.detail = `Ollama returned HTTP ${res.statusCode}`;
          }
        }
      });
    }
  );

  req.on('error', () => {
    job.status = 'error';
    job.detail = 'Ollama is not running on 127.0.0.1:11434. Start Ollama or use the Windows/macOS companion script.';
  });

  req.write(payload);
  req.end();

  return job;
}

function getOllamaPullStatus(modelId) {
  return pullJobs.get(String(modelId || '').trim()) || null;
}

function isVisionModel(modelId) {
  const lower = String(modelId || '').toLowerCase();
  return /llava|moondream|gemma3|vision|vl\b|minicpm/.test(lower);
}

function stripThinkTags(text) {
  return String(text || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function httpsJsonRequest(urlStr, headers = {}, bodyObj = null, timeoutMs = 25000) {
  return new Promise((resolve) => {
    const u = new URL(urlStr);
    const payload = bodyObj ? JSON.stringify(bodyObj) : null;
    const req = https.request(
      {
        hostname: u.hostname,
        port: u.port || 443,
        path: u.pathname + u.search,
        method: bodyObj ? 'POST' : 'GET',
        timeout: timeoutMs,
        headers: {
          ...headers,
          ...(payload
            ? {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(payload)
              }
            : {})
        }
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
      resolve({ ok: false, timeout: true, error: 'Request timed out' });
    });
    req.on('error', (err) => {
      resolve({ ok: false, error: err.message });
    });
    if (payload) req.write(payload);
    req.end();
  });
}

async function callGeminiApi({ modelName, apiKey, prompt, systemPrompt, imageBase64, formatJson = false }) {
  const cleanKey = String(apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!cleanKey) {
    return { ok: false, error: 'Missing Gemini API key' };
  }
  const parts = [{ text: prompt }];
  if (imageBase64) {
    parts.push({
      inlineData: {
        mimeType: 'image/png',
        data: String(imageBase64).replace(/^data:image\/\w+;base64,/, '')
      }
    });
  }
  const body = {
    contents: [{ role: 'user', parts }],
    generationConfig: {
      temperature: 0.2,
      ...(formatJson ? { responseMimeType: 'application/json' } : {})
    }
  };
  if (systemPrompt) {
    body.systemInstruction = { parts: [{ text: systemPrompt }] };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
  const res = await httpsJsonRequest(url, {}, body, 25000);
  const replyText = res.json?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (res.ok && replyText) {
    return { ok: true, engine: 'gemini', model: modelName, reply: replyText };
  }
  return { ok: false, error: res.json?.error?.message || res.error || `Gemini HTTP ${res.status || 'ERR'}` };
}

async function callOpenAiApi({ modelName, apiKey, prompt, systemPrompt, imageBase64, formatJson = false }) {
  const cleanKey = String(apiKey || process.env.OPENAI_API_KEY || '').trim();
  if (!cleanKey) {
    return { ok: false, error: 'Missing OpenAI API key' };
  }
  const cleanImg = imageBase64 ? String(imageBase64).replace(/^data:image\/\w+;base64,/, '') : null;
  const userContent = cleanImg
    ? [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:image/png;base64,${cleanImg}` } }
      ]
    : prompt;

  const body = {
    model: modelName,
    temperature: 0.2,
    messages: [
      ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
      { role: 'user', content: userContent }
    ],
    ...(formatJson ? { response_format: { type: 'json_object' } } : {})
  };

  const res = await httpsJsonRequest(
    'https://api.openai.com/v1/chat/completions',
    { Authorization: `Bearer ${cleanKey}` },
    body,
    25000
  );
  const replyText = res.json?.choices?.[0]?.message?.content || '';
  if (res.ok && replyText) {
    return { ok: true, engine: 'chatgpt', model: modelName, reply: replyText };
  }
  return { ok: false, error: res.json?.error?.message || res.error || `OpenAI HTTP ${res.status || 'ERR'}` };
}

async function chatWithLocalModel({ modelId, prompt, systemPrompt, imageBase64, formatJson = false, apiKeys = {} }) {
  let cleanModel = (modelId || 'auto-smart').trim();
  const cleanImage = imageBase64 ? String(imageBase64).replace(/^data:image\/\w+;base64,/, '') : null;
  const geminiKey = apiKeys?.geminiKey || process.env.GEMINI_API_KEY || '';
  const openaiKey = apiKeys?.openaiKey || process.env.OPENAI_API_KEY || '';

  if (cleanModel === 'auto-smart') {
    if (geminiKey) cleanModel = 'gemini:gemini-2.5-flash';
    else if (openaiKey) cleanModel = 'openai:gpt-4o-mini';
    else cleanModel = 'vayun-skydive-core';
  }

  let cloudError = '';
  if (cleanModel.startsWith('gemini:')) {
    const gemModel = cleanModel.replace('gemini:', '') || 'gemini-2.5-flash';
    const gemRes = await callGeminiApi({
      modelName: gemModel,
      apiKey: geminiKey,
      prompt,
      systemPrompt,
      imageBase64: cleanImage,
      formatJson
    });
    if (gemRes.ok) return gemRes;
    cloudError = gemRes.error || 'Gemini call failed';
  }

  if (cleanModel.startsWith('openai:')) {
    const oaModel = cleanModel.replace('openai:', '') || 'gpt-4o-mini';
    const oaRes = await callOpenAiApi({
      modelName: oaModel,
      apiKey: openaiKey,
      prompt,
      systemPrompt,
      imageBase64: cleanImage,
      formatJson
    });
    if (oaRes.ok) return oaRes;
    cloudError = oaRes.error || 'OpenAI call failed';
  }

  if (cleanModel.startsWith('lmstudio:') || cleanModel.startsWith('llamacpp:') || cleanModel.startsWith('jan:')) {
    const port = cleanModel.startsWith('lmstudio:') ? 1234 : cleanModel.startsWith('llamacpp:') ? 8080 : 1337;
    const engine = cleanModel.startsWith('lmstudio:') ? 'lmstudio' : cleanModel.startsWith('llamacpp:') ? 'llamacpp' : 'jan';
    const rawId = cleanModel.replace(/^(lmstudio:|llamacpp:|jan:)/, '');

    const userContent = cleanImage
      ? [
          { type: 'text', text: prompt },
          { type: 'image_url', image_url: { url: `data:image/png;base64,${cleanImage}` } }
        ]
      : prompt;

    const res = await localHttpRequest(
      port,
      '/v1/chat/completions',
      'POST',
      {
        model: rawId,
        messages: [
          ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
          { role: 'user', content: userContent }
        ],
        temperature: 0.25
      },
      35000
    );
    if (res.ok && res.json?.choices?.[0]?.message?.content) {
      return {
        engine,
        model: rawId,
        reply: stripThinkTags(res.json.choices[0].message.content)
      };
    }
  }

  if (cleanModel !== 'vayun-skydive-core' && !cleanModel.startsWith('gemini:') && !cleanModel.startsWith('openai:')) {
    const userMsg = { role: 'user', content: prompt };
    if (cleanImage && isVisionModel(cleanModel)) {
      userMsg.images = [cleanImage];
    }

    const body = {
      model: cleanModel,
      stream: false,
      messages: [
        ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
        userMsg
      ]
    };
    if (formatJson && !cleanModel.includes('deepseek-r1')) {
      body.format = 'json';
    }

    const res = await localHttpRequest(11434, '/api/chat', 'POST', body, 45000);
    if (res.ok && res.json?.message?.content) {
      return {
        engine: 'ollama',
        model: cleanModel,
        reply: stripThinkTags(res.json.message.content)
      };
    }
  }

  const lower = (prompt || '').toLowerCase();
  let reply = `Skydive Instant Core (₹0 / 100% Local):\n`;
  if (cloudError) {
    reply += `[Note: ${cloudError} — fell back to local core]\n`;
  }
  if (lower.includes('hindi') || lower.includes('hinglish') || lower.includes('india')) {
    reply += `Namaste! Skydive bina kisi subscription ke aapke Windows/macOS computer par chalta hai. Aap Hinglish ya English mein bol sakte hain — jaise "Calculator kholo", "DigiLocker kholo", "UI tree dekho", ya "Volume 50 karo".`;
  } else if (cleanImage) {
    reply += `Live frame received! To let an AI Vision model read buttons/text directly from your video frame, select \`moondream:latest\` (1.7 GB) or \`gemma3:4b\` (3.3 GB) in Free Models. Meanwhile, Skydive can inspect your native OS Accessibility UI Tree right now!`;
  } else {
    reply += `Ready for "${prompt}". Pull any free open-weight model (Llama 3.2, Qwen 2.5, DeepSeek R1, Gemma 3, Moondream) in Free Models for open-ended reasoning — zero subscription ever.`;
  }

  return {
    engine: 'vayun-skydive-core',
    model: 'vayun-skydive-core',
    fallbackUsed: cleanModel !== 'vayun-skydive-core',
    reply
  };
}

// Cached Installed Applications List (Windows Get-StartApps / macOS /Applications)
let installedAppsCache = { at: 0, apps: [] };

async function listInstalledApps(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && installedAppsCache.apps.length > 0 && now - installedAppsCache.at < 60000) {
    return installedAppsCache.apps;
  }

  let apps = [];
  if (process.platform === 'win32') {
    try {
      const ps = 'Get-StartApps | Select-Object Name, AppID | Sort-Object Name -Unique | ConvertTo-Json -Compress';
      const res = await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 9000);
      const parsed = JSON.parse(res.stdout || '[]');
      const list = Array.isArray(parsed) ? parsed : [parsed];
      apps = list
        .filter((a) => a && a.Name && a.AppID)
        .map((a) => ({ name: String(a.Name).trim(), appId: String(a.AppID).trim(), kind: 'win32' }));
    } catch {
      apps = [];
    }
  } else if (process.platform === 'darwin') {
    try {
      const dirs = ['/Applications', '/System/Applications', path.join(os.homedir(), 'Applications')];
      for (const d of dirs) {
        if (!fs.existsSync(d)) continue;
        for (const entry of fs.readdirSync(d)) {
          if (entry.endsWith('.app')) {
            const name = entry.replace(/\.app$/, '');
            apps.push({ name, appId: name, kind: 'darwin' });
          }
        }
      }
    } catch {
      apps = [];
    }
  }

  installedAppsCache = { at: now, apps };
  return apps;
}

const WIN_FAST_APPS = {
  vscode: 'code',
  'vs code': 'code',
  'visual studio code': 'code',
  chrome: 'chrome',
  'google chrome': 'chrome',
  edge: 'msedge',
  'microsoft edge': 'msedge',
  firefox: 'firefox',
  brave: 'brave',
  notepad: 'notepad',
  calculator: 'calc',
  calc: 'calc',
  terminal: 'wt',
  'windows terminal': 'wt',
  powershell: 'powershell',
  cmd: 'cmd',
  'command prompt': 'cmd',
  files: 'explorer',
  explorer: 'explorer',
  'file explorer': 'explorer',
  settings: 'ms-settings:',
  'wifi settings': 'ms-settings:network-wifi',
  'wi-fi settings': 'ms-settings:network-wifi',
  'bluetooth settings': 'ms-settings:bluetooth',
  'display settings': 'ms-settings:display',
  'sound settings': 'ms-settings:sound',
  'battery settings': 'ms-settings:batterysaver',
  'apps settings': 'ms-settings:appsfeatures',
  'update settings': 'ms-settings:windowsupdate',
  'windows update': 'ms-settings:windowsupdate',
  taskmgr: 'taskmgr',
  'task manager': 'taskmgr',
  paint: 'mspaint',
  mspaint: 'mspaint',
  snipping: 'snippingtool',
  'snipping tool': 'snippingtool',
  'control panel': 'control',
  control: 'control',
  'device manager': 'devmgmt.msc',
  word: 'winword',
  excel: 'excel',
  powerpoint: 'powerpnt',
  outlook: 'outlook'
};

function extractGoogleMapsQuery(rawClause) {
  let q = String(rawClause || '').trim();
  q = q
    .replace(/\b(?:on|in|using|via|with)\s+(?:google\s*maps?|gmaps?|maps?)\b/gi, ' ')
    .replace(/^(?:please\s+)?(?:open|launch|start|show|go\s+to)\s+(?:the\s+)?(?:google\s*maps?|gmaps?|maps?)\s*/i, '')
    .replace(/\b(?:google\s*maps?|gmaps?|maps?\s+search|map)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:search|find|locate|look\s+up|khojo|dhundo|for|on|in)\s+/i, '')
    .replace(/^(?:for|on|in)\s+/i, '')
    .trim();
  if (/^(?:the|my|app|here|it)$/i.test(q)) return '';
  return q;
}

function buildGoogleMapsUrlAndTitle(rawQuery) {
  const cleaned = String(rawQuery || '')
    .replace(/\b(?:distance|directions?|route|map)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const dirMatch = (cleaned || rawQuery).match(/^(?:from\s+)?(.+?)\s+(?:to|se)\s+(.+)$/i);
  if (dirMatch) {
    const origin = dirMatch[1].trim();
    const destination = dirMatch[2].trim();
    return {
      title: `Google Maps Directions: ${origin} → ${destination}`,
      url: `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`
    };
  }

  const place = (cleaned || rawQuery).trim();
  return {
    title: `Search Google Maps for "${place}"`,
    url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
  };
}

function splitCompoundCommand(rawCommand) {
  const text = String(rawCommand || '').trim();
  if (!text) return [];
  const protectedStrings = [];
  const masked = text.replace(/(['"])(.*?)\1/g, (m) => {
    const idx = protectedStrings.length;
    protectedStrings.push(m);
    return `__Q${idx}__`;
  });
  const parts = masked
    .split(/\s*(?:,|;|\band\b|\bthen\b|\baur\b|\bphir\b)\s*/i)
    .map((p) => p.replace(/__Q(\d+)__/g, (_, i) => protectedStrings[Number(i)]).trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text];
}

function deterministicPlan(command) {
  const fullLower = (command || '').toLowerCase();
  const clauses = splitCompoundCommand(command);
  const steps = [];
  let idxCounter = 1;
  const nextId = (prefix) => `${prefix}-${idxCounter++}`;

  const saveScreenRequested =
    fullLower.includes('save') && (fullLower.includes('screen') || fullLower.includes('screenshot'));
  let inOpenChain = false;
  let lastAppTarget = '';

  for (const clause of clauses) {
    const lower = clause.toLowerCase().trim();
    if (!lower) continue;

    // 1. UI Accessibility Tree
    if (
      lower.includes('ui tree') ||
      lower.includes('accessibility') ||
      lower.includes('ui elements') ||
      lower.includes('inspect ui')
    ) {
      steps.push({
        id: nextId('step-ui'),
        type: 'read_ui_tree',
        title: 'Inspect OS Accessibility UI Element Tree',
        params: {},
        overlay: { label: 'AXUI // ACCESSIBILITY TREE', x: 50, y: 46, w: 66, h: 52 }
      });
      continue;
    }

    // 2. Installed Apps List
    if (lower.includes('installed apps') || lower.includes('all apps') || lower.includes('list apps')) {
      steps.push({
        id: nextId('step-apps'),
        type: 'list_installed_apps',
        title: 'List all installed applications on computer',
        params: {},
        overlay: { label: 'SCAN // INSTALLED APPS', x: 50, y: 48, w: 64, h: 54 }
      });
      continue;
    }

    // 3. Screen Capture (skip standalone "save to desktop" or "lock screen")
    if (
      !lower.includes('lock screen') &&
      (lower.includes('screen') ||
        lower.includes('screenshot') ||
        lower.includes('capture') ||
        lower.includes('see my') ||
        lower.includes('look at') ||
        lower.includes('dekho') ||
        lower.includes('photo lo'))
    ) {
      steps.push({
        id: nextId('step-screen'),
        type: 'capture_screen',
        title: saveScreenRequested ? 'Capture screen & save PNG to Desktop' : 'Capture live desktop frame',
        params: { saveToDesktop: saveScreenRequested },
        overlay: { label: 'LIVE VISION FRAME', x: 50, y: 50, w: 72, h: 64 }
      });
      continue;
    }
    if (saveScreenRequested && (lower === 'save to desktop' || lower === 'save desktop')) {
      continue;
    }

    // 4. System Telemetry
    if (
      lower.includes('battery') ||
      lower.includes('cpu') ||
      lower.includes('ram') ||
      lower.includes('memory') ||
      lower.includes('telemetry') ||
      lower.includes('wifi') ||
      lower.includes('system stats') ||
      lower.includes('system health')
    ) {
      steps.push({
        id: nextId('step-tel'),
        type: 'get_telemetry',
        title: 'Read CPU, RAM, Battery & Wi-Fi telemetry',
        params: {},
        overlay: { label: 'SYSTEM TELEMETRY READOUT', x: 74, y: 24, w: 38, h: 28 }
      });
      continue;
    }

    // 4b. Top RAM/CPU Processes
    if (lower.includes('top process') || lower.includes('ram hog') || lower.includes('heavy apps') || lower.includes('memory usage')) {
      steps.push({
        id: nextId('step-procs'),
        type: 'top_processes',
        title: 'Inspect top RAM-consuming processes',
        params: {},
        overlay: { label: 'PROCESS // TOP RAM', x: 50, y: 45, w: 60, h: 48 }
      });
      continue;
    }

    // 4c. Lock Screen
    if (lower.includes('lock screen') || lower.includes('lock pc') || lower.includes('lock laptop') || lower.includes('lock computer')) {
      steps.push({
        id: nextId('step-lock'),
        type: 'lock_screen',
        title: 'Lock Windows Workstation',
        params: {},
        overlay: { label: 'SECURITY // LOCK SCREEN', x: 50, y: 50, w: 46, h: 24 }
      });
      continue;
    }

    // 4d. Window Snapping, Task View, Virtual Desktops & Chrome Hotkeys
    if (lower.includes('snap left') || lower.includes('tile left') || lower.includes('left half')) {
      steps.push({ id: nextId('step-snapl'), type: 'press_hotkey', title: 'Snap active window left', params: { hotkey: 'win+left' }, overlay: { label: 'SNAP // LEFT HALF', x: 25, y: 50, w: 46, h: 86 } });
      continue;
    }
    if (lower.includes('snap right') || lower.includes('tile right') || lower.includes('right half')) {
      steps.push({ id: nextId('step-snapr'), type: 'press_hotkey', title: 'Snap active window right', params: { hotkey: 'win+right' }, overlay: { label: 'SNAP // RIGHT HALF', x: 75, y: 50, w: 46, h: 86 } });
      continue;
    }
    if (lower.includes('task view')) {
      steps.push({ id: nextId('step-tv'), type: 'press_hotkey', title: 'Open Windows Task View', params: { hotkey: 'win+tab' }, overlay: { label: 'WINDOWS // TASK VIEW', x: 50, y: 50, w: 72, h: 64 } });
      continue;
    }
    if (lower.includes('incognito')) {
      steps.push({ id: nextId('step-incog'), type: 'chrome_incognito', title: 'Open Chrome Incognito window', params: {}, overlay: { label: 'CHROME // INCOGNITO', x: 50, y: 45, w: 56, h: 42 } });
      continue;
    }
    if (lower === 'new tab' || lower.includes('open new tab') || lower.includes('naya tab')) {
      steps.push({ id: nextId('step-newtab'), type: 'press_hotkey', title: 'Open new browser tab (Ctrl+T)', params: { hotkey: 'ctrl+t' }, overlay: { label: 'CHROME // NEW TAB', x: 35, y: 12, w: 32, h: 12 } });
      continue;
    }
    if (lower.includes('reopen closed tab') || lower.includes('reopen tab')) {
      steps.push({ id: nextId('step-reopen'), type: 'press_hotkey', title: 'Reopen last closed tab (Ctrl+Shift+T)', params: { hotkey: 'ctrl+shift+t' }, overlay: { label: 'CHROME // REOPEN TAB', x: 40, y: 12, w: 36, h: 12 } });
      continue;
    }
    if (lower.includes('chrome history') || lower === 'history') {
      steps.push({ id: nextId('step-hist'), type: 'press_hotkey', title: 'Open Chrome History (Ctrl+H)', params: { hotkey: 'ctrl+h' }, overlay: { label: 'CHROME // HISTORY', x: 50, y: 20, w: 50, h: 18 } });
      continue;
    }
    if (lower.includes('chrome downloads')) {
      steps.push({ id: nextId('step-cdl'), type: 'press_hotkey', title: 'Open Chrome Downloads (Ctrl+J)', params: { hotkey: 'ctrl+j' }, overlay: { label: 'CHROME // DOWNLOADS', x: 50, y: 20, w: 50, h: 18 } });
      continue;
    }
    if (lower === 'reload' || lower.includes('reload page') || lower.includes('refresh page')) {
      steps.push({ id: nextId('step-rel'), type: 'press_hotkey', title: 'Reload active tab (F5)', params: { hotkey: 'f5' }, overlay: { label: 'CHROME // RELOAD', x: 50, y: 20, w: 40, h: 16 } });
      continue;
    }
    if (lower === 'go back' || lower === 'back') {
      steps.push({ id: nextId('step-back'), type: 'press_hotkey', title: 'Browser Back (Alt+Left)', params: { hotkey: 'alt+left' }, overlay: { label: 'CHROME // BACK', x: 18, y: 14, w: 22, h: 12 } });
      continue;
    }
    if (lower === 'go forward' || lower === 'forward') {
      steps.push({ id: nextId('step-fwd'), type: 'press_hotkey', title: 'Browser Forward (Alt+Right)', params: { hotkey: 'alt+right' }, overlay: { label: 'CHROME // FORWARD', x: 24, y: 14, w: 22, h: 12 } });
      continue;
    }
    if (lower.includes('zoom in')) {
      steps.push({ id: nextId('step-zin'), type: 'press_hotkey', title: 'Zoom In (Ctrl++)', params: { hotkey: 'ctrl+plus' }, overlay: { label: 'ZOOM // IN', x: 50, y: 50, w: 32, h: 16 } });
      continue;
    }
    if (lower.includes('zoom out')) {
      steps.push({ id: nextId('step-zout'), type: 'press_hotkey', title: 'Zoom Out (Ctrl+-)', params: { hotkey: 'ctrl+minus' }, overlay: { label: 'ZOOM // OUT', x: 50, y: 50, w: 32, h: 16 } });
      continue;
    }
    if (lower.includes('scroll down') || lower.includes('niche scroll')) {
      steps.push({ id: nextId('step-scdn'), type: 'scroll_wheel', title: 'Scroll active window down', params: { direction: 'down', ticks: 4 }, overlay: { label: 'MOUSE // SCROLL DOWN', x: 50, y: 72, w: 34, h: 18 } });
      continue;
    }
    if (lower.includes('scroll up') || lower.includes('upar scroll')) {
      steps.push({ id: nextId('step-scup'), type: 'scroll_wheel', title: 'Scroll active window up', params: { direction: 'up', ticks: 4 }, overlay: { label: 'MOUSE // SCROLL UP', x: 50, y: 28, w: 34, h: 18 } });
      continue;
    }

    // 5. List Running Windows
    if (
      lower.includes('running') ||
      lower.includes('open windows') ||
      lower.includes('list windows') ||
      lower.includes('active windows') ||
      lower.includes('kya chal raha')
    ) {
      steps.push({
        id: nextId('step-win'),
        type: 'list_windows',
        title: 'Inspect active desktop windows',
        params: {},
        overlay: { label: 'ENUMERATING WINDOWS', x: 24, y: 32, w: 42, h: 35 }
      });
      continue;
    }

    // 6. Window Actions (Focus / Minimize / Maximize / Restore / Close)
    const winActMatch = clause.match(/^(focus|switch to|activate|minimize|minimise|maximize|maximise|restore|close|band karo)\s+(.+)$/i);
    if (winActMatch) {
      const verb = winActMatch[1].toLowerCase();
      let target = winActMatch[2].replace(/\b(window|app)\b/gi, '').trim();
      const actionMap = {
        focus: 'focus',
        'switch to': 'focus',
        activate: 'focus',
        minimize: 'minimize',
        minimise: 'minimize',
        maximize: 'maximize',
        maximise: 'maximize',
        restore: 'restore',
        close: 'close',
        'band karo': 'close'
      };
      const act = actionMap[verb] || 'focus';
      if (target === 'active' || target === 'current' || target === 'this') target = '';
      if ((target === 'it' || target === 'that' || target === 'same') && lastAppTarget) {
        target = lastAppTarget;
      }
      if (steps.some((s) => s.type === 'launch_app')) {
        steps.push({
          id: nextId('step-waitwin'),
          type: 'wait',
          title: 'Wait for window startup (700ms)',
          params: { ms: 700 }
        });
      }
      steps.push({
        id: nextId('step-winact'),
        type: 'window_action',
        title: `${act.charAt(0).toUpperCase() + act.slice(1)} ${target || 'active'} window`,
        params: { action: act, target },
        overlay: { label: `WINDOW // ${act.toUpperCase()} ${target.toUpperCase()}`, x: 50, y: 45, w: 54, h: 40 }
      });
      continue;
    }

    // 7. Volume & Audio Controls
    const volMatch = lower.match(/volume\s*(?:to|at|set|karo)?\s*(\d{1,3})/);
    if (volMatch) {
      const level = Math.max(0, Math.min(100, parseInt(volMatch[1], 10)));
      steps.push({
        id: nextId('step-vol'),
        type: 'set_volume',
        title: `Set system volume to ${level}%`,
        params: { level },
        overlay: { label: `AUDIO // ${level}%`, x: 82, y: 82, w: 28, h: 14 }
      });
      continue;
    } else if (lower.includes('toggle mute')) {
      steps.push({
        id: nextId('step-togglemute'),
        type: 'press_hotkey',
        title: 'Toggle system audio mute',
        params: { hotkey: 'volume_mute' },
        overlay: { label: 'AUDIO // TOGGLE MUTE', x: 82, y: 82, w: 28, h: 14 }
      });
      continue;
    } else if (lower.includes('unmute') || lower.includes('awaaz chalu')) {
      steps.push({
        id: nextId('step-unmute'),
        type: 'set_volume',
        title: 'Unmute system audio',
        params: { mute: false },
        overlay: { label: 'AUDIO // UNMUTED', x: 82, y: 82, w: 28, h: 14 }
      });
      continue;
    } else if (lower.includes('mute') || lower.includes('silent') || lower.includes('awaaz band')) {
      steps.push({
        id: nextId('step-mute'),
        type: 'set_volume',
        title: 'Mute system audio',
        params: { mute: true },
        overlay: { label: 'AUDIO // MUTED', x: 82, y: 82, w: 28, h: 14 }
      });
      continue;
    } else if (lower.includes('volume up') || lower.includes('increase volume') || lower.includes('volume badhao')) {
      steps.push({
        id: nextId('step-volup'),
        type: 'press_hotkey',
        title: 'Increase system volume',
        params: { hotkey: 'volume_up' },
        overlay: { label: 'AUDIO // VOLUME +', x: 82, y: 82, w: 28, h: 14 }
      });
      continue;
    } else if (lower.includes('volume down') || lower.includes('decrease volume') || lower.includes('volume kam')) {
      steps.push({
        id: nextId('step-voldown'),
        type: 'press_hotkey',
        title: 'Decrease system volume',
        params: { hotkey: 'volume_down' },
        overlay: { label: 'AUDIO // VOLUME -', x: 82, y: 82, w: 28, h: 14 }
      });
      continue;
    }

    // 7b. Screen Brightness (Windows laptop displays)
    const brightMatch = lower.match(/brightness\s*(?:to|at|set|karo)?\s*(\d{1,3})/);
    if (brightMatch) {
      const level = Math.max(10, Math.min(100, parseInt(brightMatch[1], 10)));
      steps.push({
        id: nextId('step-bright'),
        type: 'set_brightness',
        title: `Set laptop screen brightness to ${level}%`,
        params: { level },
        overlay: { label: `DISPLAY // BRIGHTNESS ${level}%`, x: 82, y: 74, w: 30, h: 14 }
      });
      continue;
    } else if (lower.includes('brightness up') || lower.includes('brightness badhao') || lower.includes('increase brightness')) {
      steps.push({
        id: nextId('step-bright-up'),
        type: 'set_brightness',
        title: 'Increase laptop brightness to 85%',
        params: { level: 85 },
        overlay: { label: 'DISPLAY // BRIGHTNESS 85%', x: 82, y: 74, w: 30, h: 14 }
      });
      continue;
    } else if (lower.includes('brightness down') || lower.includes('brightness kam') || lower.includes('decrease brightness')) {
      steps.push({
        id: nextId('step-bright-dn'),
        type: 'set_brightness',
        title: 'Lower laptop brightness to 35%',
        params: { level: 35 },
        overlay: { label: 'DISPLAY // BRIGHTNESS 35%', x: 82, y: 74, w: 30, h: 14 }
      });
      continue;
    }

    // 8. Hotkeys & Media
    if (lower.includes('minimize all') || lower.includes('show desktop') || lower.includes('desktop dikhao')) {
      steps.push({
        id: nextId('step-desk'),
        type: 'press_hotkey',
        title: 'Minimize all windows & show desktop',
        params: { hotkey: 'win+d' },
        overlay: { label: 'HOTKEY // SHOW DESKTOP', x: 50, y: 50, w: 40, h: 20 }
      });
      continue;
    } else if (lower.includes('alt tab') || lower.includes('next window')) {
      steps.push({
        id: nextId('step-alttab'),
        type: 'press_hotkey',
        title: 'Switch active window (Alt+Tab)',
        params: { hotkey: 'alt+tab' },
        overlay: { label: 'HOTKEY // ALT+TAB', x: 50, y: 50, w: 44, h: 24 }
      });
      continue;
    } else if (lower.includes('play pause') || lower.includes('pause music') || lower.includes('resume music')) {
      steps.push({
        id: nextId('step-media'),
        type: 'press_hotkey',
        title: 'Toggle Media Play / Pause',
        params: { hotkey: 'media_play_pause' },
        overlay: { label: 'MEDIA // PLAY-PAUSE', x: 50, y: 82, w: 32, h: 14 }
      });
      continue;
    }

    // 9. Typing Text (insert short wait if an app was just launched in an earlier step!)
    const typeMatch = clause.match(/(?:type|write|likho)\s+["']([^"']+)["']/i) || clause.match(/^(?:type|write)\s+(.+)$/i);
    if (typeMatch && !lower.includes('note')) {
      if (steps.some((s) => s.type === 'launch_app' || s.type === 'window_action')) {
        steps.push({
          id: nextId('step-wait'),
          type: 'wait',
          title: 'Wait for app window focus (750ms)',
          params: { ms: 750 }
        });
      }
      steps.push({
        id: nextId('step-type'),
        type: 'type_text',
        title: `Type "${typeMatch[1]}" into active window`,
        params: { text: typeMatch[1] },
        overlay: { label: `KEYSTROKE: "${typeMatch[1].slice(0, 28)}"`, x: 50, y: 62, w: 54, h: 18 }
      });
      continue;
    }

    // 10. Create Folder on Desktop
    const folderCreateMatch = clause.match(/create\s+folder\s+["']?([a-zA-Z0-9 _.-]+?)["']?(?:\s+on\s+(desktop|downloads|documents))?$/i);
    if (folderCreateMatch) {
      steps.push({
        id: nextId('step-mkdir'),
        type: 'create_folder',
        title: `Create folder "${folderCreateMatch[1].trim()}" on ${folderCreateMatch[2] || 'Desktop'}`,
        params: { name: folderCreateMatch[1].trim(), location: (folderCreateMatch[2] || 'desktop').toLowerCase() },
        overlay: { label: `MKDIR // ${folderCreateMatch[1].trim().toUpperCase()}`, x: 35, y: 35, w: 40, h: 24 }
      });
      continue;
    }

    // 10b. Google Maps Search & Directions (e.g. "Google Map search Delhi", "Map search Delhi to Bhubaneswar distance")
    const isMapsClause =
      /\b(?:google\s*maps?|gmaps?)\b/i.test(lower) ||
      /\bmap\s+search\b/i.test(lower) ||
      /\b(?:on|in)\s+maps?\b/i.test(lower) ||
      /^(?:directions?|route|distance)\s+(?:from|to|between)\b/i.test(lower);

    if (isMapsClause) {
      inOpenChain = false;
      const cleanedMapQuery = extractGoogleMapsQuery(clause);
      if (cleanedMapQuery) {
        const mapsTarget = buildGoogleMapsUrlAndTitle(cleanedMapQuery);
        steps.push({
          id: nextId('step-maps'),
          type: 'open_url',
          title: mapsTarget.title,
          params: { url: mapsTarget.url },
          overlay: { label: `MAPS // ${cleanedMapQuery.toUpperCase().slice(0, 26)}`, x: 50, y: 20, w: 66, h: 16 }
        });
      } else {
        steps.push({
          id: nextId('step-maps'),
          type: 'open_url',
          title: 'Open Google Maps',
          params: { url: 'https://www.google.com/maps' },
          overlay: { label: 'PORTAL // GOOGLE MAPS', x: 50, y: 18, w: 68, h: 14 }
        });
      }
      continue;
    }

    // 11. Search Web (or YouTube / Google Maps if just opened in previous clause)
    const searchMatch = clause.match(/(?:search|google|khojo|dhundo)\s+(?:for\s+)?["']?([^"'\n]+)["']?/i);
    if (searchMatch) {
      inOpenChain = false;
      const queryText = searchMatch[1].trim();
      const prevUrl = steps.length > 0 ? String(steps[steps.length - 1]?.params?.url || '') : '';
      const prevYoutube = prevUrl.includes('youtube.com');
      const prevMaps = prevUrl.includes('google.com/maps');

      if (prevMaps) {
        steps.pop();
        const mapsTarget = buildGoogleMapsUrlAndTitle(queryText);
        steps.push({
          id: nextId('step-maps'),
          type: 'open_url',
          title: mapsTarget.title,
          params: { url: mapsTarget.url },
          overlay: { label: `MAPS // ${queryText.toUpperCase().slice(0, 26)}`, x: 50, y: 20, w: 66, h: 16 }
        });
        continue;
      }

      const searchUrl = prevYoutube
        ? `https://www.youtube.com/results?search_query=${encodeURIComponent(queryText)}`
        : `https://www.google.com/search?q=${encodeURIComponent(queryText)}`;
      if (prevYoutube) steps.pop();
      steps.push({
        id: nextId('step-search'),
        type: 'open_url',
        title: `${prevYoutube ? 'Search YouTube' : 'Search Google'} for "${queryText}"`,
        params: { url: searchUrl },
        overlay: { label: `WEB SEARCH // ${queryText.toUpperCase().slice(0, 26)}`, x: 50, y: 20, w: 64, h: 16 }
      });
      continue;
    }

    // Handle bare follow-up place/route after "open google map and <place>" without keyword "search"
    if (steps.length > 0 && String(steps[steps.length - 1]?.params?.url || '') === 'https://www.google.com/maps') {
      const bareQuery = extractGoogleMapsQuery(clause);
      if (bareQuery) {
        steps.pop();
        const mapsTarget = buildGoogleMapsUrlAndTitle(bareQuery);
        steps.push({
          id: nextId('step-maps'),
          type: 'open_url',
          title: mapsTarget.title,
          params: { url: mapsTarget.url },
          overlay: { label: `MAPS // ${bareQuery.toUpperCase().slice(0, 26)}`, x: 50, y: 20, w: 66, h: 16 }
        });
        continue;
      }
    }

    // 12. Direct URL
    const urlMatch = clause.match(/(https?:\/\/[^\s]+|(?:github\.com|google\.com|youtube\.com|chatgpt\.com|digilocker\.gov\.in|irctc\.co\.in|localhost:\d+)[^\s]*)/i);
    if (urlMatch) {
      const rawUrl = urlMatch[0].startsWith('http') ? urlMatch[0] : `https://${urlMatch[0]}`;
      steps.push({
        id: nextId('step-url'),
        type: 'open_url',
        title: `Open ${rawUrl}`,
        params: { url: rawUrl },
        overlay: { label: `NAVIGATE // ${rawUrl}`, x: 50, y: 18, w: 68, h: 14 }
      });
      continue;
    }

    // 13. Indian & Popular Portals
    let matchedPortal = false;
    for (const portal of INDIA_PORTALS) {
      if (portal.keys.some((k) => lower.includes(k))) {
        steps.push({
          id: nextId('step-portal'),
          type: 'open_url',
          title: `Open ${portal.label}`,
          params: { url: portal.url },
          overlay: { label: `PORTAL // ${portal.label.toUpperCase()}`, x: 50, y: 18, w: 68, h: 14 }
        });
        matchedPortal = true;
        break;
      }
    }
    if (matchedPortal) continue;

    // 14. List Files in Folders
    if (lower.includes('list desktop') || lower.includes('desktop files')) {
      steps.push({
        id: nextId('step-dir-d'),
        type: 'list_folder',
        title: 'List files on Desktop',
        params: { folder: 'desktop' },
        overlay: { label: 'FILES // DESKTOP', x: 30, y: 40, w: 40, h: 36 }
      });
      continue;
    }
    if (lower.includes('list downloads') || (lower.includes('downloads') && (lower.includes('list') || lower.includes('show')))) {
      steps.push({
        id: nextId('step-dir-dl'),
        type: 'list_folder',
        title: 'List files in Downloads',
        params: { folder: 'downloads' },
        overlay: { label: 'FILES // DOWNLOADS', x: 30, y: 40, w: 40, h: 36 }
      });
      continue;
    }

    // 15. Open ANY Folder, Drive, Settings Page, or Installed Computer App!
    const openMatch =
      clause.match(/^(?:open|launch|start|run|show)\s+(.+)$/i) ||
      clause.match(/^(.+?)\s+(?:kholo|chalu karo|chalao|open karo)$/i);

    const effectiveOpenTarget = openMatch
      ? openMatch[1]
      : inOpenChain && !lower.includes('note') && !lower.includes('clipboard') && !lower.includes('paste')
      ? clause
      : null;

    if (effectiveOpenTarget) {
      inOpenChain = true;
      let targetRaw = effectiveOpenTarget.replace(/^(?:the|my|app|application|folder|window)\s+/i, '').trim();
      const targetLower = targetRaw.toLowerCase();

      // Folders & Drives
      const driveMatch = targetLower.match(/^([c-z])(?:\s*drive|\s*:)?$/i);
      if (driveMatch) {
        const letter = driveMatch[1].toUpperCase();
        steps.push({
          id: nextId('step-drive'),
          type: 'open_path',
          title: `Open ${letter}:\\ Drive in File Explorer`,
          params: { folder: `${letter}:\\` },
          overlay: { label: `EXPLORER // ${letter}:\\`, x: 42, y: 42, w: 50, h: 40 }
        });
        continue;
      }

      const folderAliases = {
        desktop: 'desktop',
        'desktop folder': 'desktop',
        downloads: 'downloads',
        'downloads folder': 'downloads',
        documents: 'documents',
        'documents folder': 'documents',
        pictures: 'pictures',
        photos: 'pictures',
        videos: 'videos',
        music: 'music',
        'home folder': 'home',
        'recycle bin': 'recyclebin',
        trash: 'recyclebin'
      };
      if (folderAliases[targetLower] && targetLower !== 'photos') {
        steps.push({
          id: nextId('step-folder'),
          type: 'open_path',
          title: `Open ${targetRaw} in File Manager`,
          params: { folder: folderAliases[targetLower] },
          overlay: { label: `FOLDER // ${targetRaw.toUpperCase()}`, x: 42, y: 42, w: 50, h: 40 }
        });
        continue;
      }

      // Dynamic Computer App Launch (Aliases + Get-StartApps / macOS /Applications)
      lastAppTarget = targetRaw;
      steps.push({
        id: nextId('step-launch'),
        type: 'launch_app',
        title: `Open ${targetRaw}`,
        params: { app: targetRaw },
        overlay: { label: `LAUNCH // ${targetRaw.toUpperCase()}`, x: 48, y: 45, w: 48, h: 42 }
      });
      continue;
    }

    // 16. Create Note on Desktop
    if (lower.includes('note') || lower.includes('banao')) {
      steps.push({
        id: nextId('step-note'),
        type: 'write_desktop_note',
        title: 'Create Desktop note file',
        params: {
          filename: 'vayun_skydive_note.md',
          content: `# Vayun Skydive Note\nCreated locally on ${new Date().toLocaleString('en-IN')}\n\nPrompt: ${command}\n`
        },
        overlay: { label: 'WRITE // ~/Desktop/vayun_skydive_note.md', x: 75, y: 28, w: 36, h: 22 }
      });
      continue;
    }

    // 17. Clipboard
    if (lower.includes('clipboard') && lower.includes('copy')) {
      steps.push({
        id: nextId('step-clipset'),
        type: 'set_clipboard',
        title: 'Copy summary to system clipboard',
        params: { text: `Vayun Skydive Local Action (${os.platform()} ${os.arch()}): ${command}` },
        overlay: { label: 'CLIPBOARD SYNCED', x: 50, y: 80, w: 40, h: 12 }
      });
      continue;
    } else if (lower.includes('clipboard') || lower.includes('paste')) {
      steps.push({
        id: nextId('step-clipget'),
        type: 'get_clipboard',
        title: 'Read system clipboard text',
        params: {},
        overlay: { label: 'READ SYSTEM CLIPBOARD', x: 50, y: 80, w: 40, h: 12 }
      });
      continue;
    }
  }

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

  return steps.map((s) => ({
    ...s,
    safety: classifyActionSafety(s, command)
  }));
}

const VALID_STEP_TYPES = new Set([
  'capture_screen',
  'read_ui_tree',
  'list_windows',
  'window_action',
  'focus_window',
  'list_installed_apps',
  'launch_app',
  'open_url',
  'open_path',
  'open_file',
  'create_folder',
  'wait',
  'type_text',
  'press_hotkey',
  'click_xy',
  'scroll_wheel',
  'set_volume',
  'set_brightness',
  'get_telemetry',
  'top_processes',
  'lock_screen',
  'chrome_incognito',
  'list_folder',
  'set_clipboard',
  'get_clipboard',
  'write_desktop_note',
  'native_overlay'
]);

async function planSkydiveActions(command, modelId = 'auto-smart', imageBase64 = null, apiKeys = {}) {
  resetKillSwitch();
  const trimmedCmd = String(command || '').trim();
  if (!trimmedCmd) {
    return {
      summary: 'Enter a desktop or browser command to begin',
      modelUsed: modelId || 'vayun-skydive-core',
      engine: 'vayun-skydive-core',
      steps: []
    };
  }
  const basePlan = deterministicPlan(trimmedCmd);

  const commandSafety = classifyActionSafety({ type: 'command', title: command, params: {} }, command);
  if (commandSafety.verdict === 'BLOCKED') {
    return {
      summary: `Blocked by Safety Layer: ${commandSafety.reason}`,
      blocked: true,
      safety: commandSafety,
      modelUsed: modelId || 'vayun-skydive-core',
      engine: 'safety-classifier',
      steps: [
        {
          id: 'step-blocked',
          type: 'blocked',
          title: 'Action Blocked by Local Fast Safety Classifier',
          params: {},
          safety: commandSafety
        }
      ]
    };
  }

  let effectiveModel = modelId || 'auto-smart';
  const hasGemini = Boolean(apiKeys?.geminiKey || process.env.GEMINI_API_KEY);
  const hasOpenAi = Boolean(apiKeys?.openaiKey || process.env.OPENAI_API_KEY);
  if (effectiveModel === 'auto-smart') {
    if (hasGemini) effectiveModel = 'gemini:gemini-2.5-flash';
    else if (hasOpenAi) effectiveModel = 'openai:gpt-4o-mini';
    else {
      const rt = await discoverLocalRuntimes();
      if (rt.installedModels.length > 0) effectiveModel = rt.installedModels[0].id;
      else effectiveModel = 'vayun-skydive-core';
    }
  }

  let llmNotes = '';
  let usedEngine = 'vayun-skydive-core';

  if (effectiveModel && effectiveModel !== 'vayun-skydive-core') {
    const apps = await listInstalledApps();
    const appSample = apps.slice(0, 45).map((a) => a.name).join(', ');
    const sys = [
      `You are Vayun Skydive, an efficient Windows/macOS laptop AI agent (${process.platform === 'darwin' ? 'macOS' : 'Windows'}).`,
      'Convert the user voice/text command (English or Hinglish) into a sequence of SMALL, ATOMIC, EFFICIENT steps.',
      'Return ONLY valid JSON: {"summary":"short plan summary","steps":[{"type":"...","title":"short step","params":{}}]}.',
      'Allowed step types: capture_screen, read_ui_tree, list_windows, window_action, focus_window, list_installed_apps, launch_app, open_url, open_path, create_folder, wait, type_text, press_hotkey, scroll_wheel, set_volume, set_brightness, get_telemetry, top_processes, lock_screen, chrome_incognito, list_folder, set_clipboard, get_clipboard, write_desktop_note.',
      'Rules: (1) If launching an app and then typing/pressing hotkeys, insert {"type":"wait","title":"Wait for window","params":{"ms":800}} between launch_app and type_text. (2) For web searches use open_url with https://www.google.com/search?q=... or YouTube search; for Google Maps place searches use https://www.google.com/maps/search/?api=1&query=... and for routes/distance use https://www.google.com/maps/dir/?api=1&origin=...&destination=... (3) For window_action use {"action":"focus|minimize|maximize|restore|close","target":"app name"}. (4) For set_volume/set_brightness use {"level":0-100}. (5) Never output destructive delete/format commands.',
      appSample ? `Installed apps on this laptop include: ${appSample}.` : ''
    ].filter(Boolean).join(' ');

    const modelRes = await chatWithLocalModel({
      modelId: effectiveModel,
      prompt: command,
      systemPrompt: sys,
      imageBase64,
      formatJson: true,
      apiKeys
    });
    usedEngine = modelRes.engine;
    llmNotes = modelRes.reply || '';

    try {
      const cleaned = stripThinkTags(llmNotes);
      const jsonMatches = cleaned.match(/\{[\s\S]*\}/g);
      if (jsonMatches && jsonMatches.length > 0) {
        const parsed = JSON.parse(jsonMatches[jsonMatches.length - 1]);
        if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
          const filtered = parsed.steps.filter((s) => s && VALID_STEP_TYPES.has(s.type)).slice(0, 10);
          const expanded = [];
          for (let i = 0; i < filtered.length; i++) {
            const curr = filtered[i];
            const prev = expanded[expanded.length - 1];
            if (prev && (prev.type === 'launch_app' || prev.type === 'window_action') && (curr.type === 'type_text' || curr.type === 'press_hotkey')) {
              expanded.push({
                id: `llm-wait-${i}`,
                type: 'wait',
                title: 'Wait for window focus (750ms)',
                params: { ms: 750 },
                safety: { verdict: 'SAFE', reason: 'Timing step' }
              });
            }
            const built = {
              id: `llm-step-${expanded.length + 1}`,
              type: curr.type,
              title: curr.title || curr.type,
              params: curr.params || {},
              overlay: {
                label: String(curr.title || curr.type).toUpperCase().slice(0, 36),
                x: 32 + (expanded.length % 3) * 18,
                y: 28 + (expanded.length % 3) * 16,
                w: 44,
                h: 24
              }
            };
            expanded.push({ ...built, safety: classifyActionSafety(built, command) });
          }

          if (expanded.length > 0) {
            return {
              summary: parsed.summary || `Planned ${expanded.length} small step(s) via ${effectiveModel}`,
              modelUsed: effectiveModel,
              engine: usedEngine,
              steps: expanded
            };
          }
        }
      }
    } catch {
      // Fall back cleanly to deterministic planner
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
        'Add-Type -MemberDefinition "[DllImport(\\"user32.dll\\")] public static extern bool SetProcessDPIAware();" -Name WinDpi -Namespace Vayun;',
        '[Vayun.WinDpi]::SetProcessDPIAware() | Out-Null;',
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
      const [w, h] = (res.stdout || '1280x720').split('x').map(Number);
      return {
        imageDataUrl: `data:image/png;base64,${buf.toString('base64')}`,
        resolution: res.stdout || 'Primary Screen',
        width: w || 1280,
        height: h || 720,
        platform: 'win32'
      };
    }

    if (process.platform === 'darwin') {
      await execFileAsync('screencapture', ['-x', '-t', 'png', tmpFile], 8000);
      const buf = fs.readFileSync(tmpFile);
      return {
        imageDataUrl: `data:image/png;base64,${buf.toString('base64')}`,
        resolution: 'macOS Display',
        width: 1440,
        height: 900,
        platform: 'darwin'
      };
    }

    throw new Error(`Screen capture is supported on Windows and macOS (detected ${process.platform}).`);
  } finally {
    try {
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
    } catch {
      // Ignore cleanup error
    }
  }
}

async function getSystemTelemetry() {
  const cpus = os.cpus();
  const totalMemGb = +(os.totalmem() / (1024 ** 3)).toFixed(1);
  const freeMemGb = +(os.freemem() / (1024 ** 3)).toFixed(1);
  const usedMemGb = +(totalMemGb - freeMemGb).toFixed(1);
  const memPercent = Math.round((usedMemGb / totalMemGb) * 100);

  const interfaces = os.networkInterfaces();
  let localIp = '127.0.0.1';
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === 'IPv4' && !iface.internal) {
        localIp = iface.address;
        break;
      }
    }
  }

  let battery = null;
  let diskFreeGb = null;
  let diskTotalGb = null;
  let cpuLoadPercent = null;
  let wifiSsid = null;

  if (process.platform === 'win32') {
    try {
      const ps = [
        '$cpu = (Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average;',
        '$bat = Get-CimInstance Win32_Battery -ErrorAction SilentlyContinue | Select-Object -First 1 EstimatedChargeRemaining, BatteryStatus;',
        '$disk = Get-CimInstance Win32_LogicalDisk -Filter "DeviceID=\'C:\'" | Select-Object FreeSpace, Size;',
        '$wifi = (netsh wlan show interfaces 2>$null | Select-String "^\s*SSID\s*:\s*(.+)$" | ForEach-Object { $_.Matches[0].Groups[1].Value.Trim() } | Select-Object -First 1);',
        '[PSCustomObject]@{cpu=$cpu;batPct=$bat.EstimatedChargeRemaining;batStatus=$bat.BatteryStatus;diskFree=$disk.FreeSpace;diskSize=$disk.Size;wifi=$wifi} | ConvertTo-Json -Compress'
      ].join(' ');
      const res = await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 6000);
      const parsed = JSON.parse(res.stdout || '{}');
      if (typeof parsed.cpu === 'number') cpuLoadPercent = Math.round(parsed.cpu);
      if (typeof parsed.batPct === 'number') {
        battery = { percent: parsed.batPct, charging: parsed.batStatus === 2 || parsed.batStatus === 6 };
      }
      if (parsed.diskFree && parsed.diskSize) {
        diskFreeGb = +(parsed.diskFree / (1024 ** 3)).toFixed(1);
        diskTotalGb = +(parsed.diskSize / (1024 ** 3)).toFixed(1);
      }
      if (parsed.wifi) wifiSsid = parsed.wifi;
    } catch {
      // ignore partial telemetry errors
    }
  } else if (process.platform === 'darwin') {
    try {
      const batRes = await execFileAsync('pmset', ['-g', 'batt'], 4000);
      const m = batRes.stdout.match(/(\d+)%/);
      if (m) {
        battery = { percent: parseInt(m[1], 10), charging: batRes.stdout.includes('AC Power') };
      }
    } catch {
      // ignore
    }
  }

  return {
    platform: process.platform,
    osLabel: process.platform === 'win32' ? 'Windows' : process.platform === 'darwin' ? 'macOS' : 'Linux',
    hostname: os.hostname(),
    username: os.userInfo().username,
    uptimeHours: +(os.uptime() / 3600).toFixed(1),
    cpuModel: cpus?.[0]?.model || 'Local CPU',
    cpuCores: cpus?.length || 1,
    cpuLoadPercent,
    ram: { usedGb: usedMemGb, totalGb: totalMemGb, percent: memPercent },
    disk: diskTotalGb ? { freeGb: diskFreeGb, totalGb: diskTotalGb } : null,
    battery,
    wifiSsid,
    localIp
  };
}

async function listUserFolder(folderKey = 'desktop') {
  const map = {
    desktop: path.join(os.homedir(), 'Desktop'),
    downloads: path.join(os.homedir(), 'Downloads'),
    documents: path.join(os.homedir(), 'Documents'),
    home: os.homedir()
  };
  const dirPath = map[String(folderKey).toLowerCase()] || map.desktop;
  if (!fs.existsSync(dirPath)) {
    return { folder: dirPath, items: [] };
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true }).slice(0, 60);
  const items = entries.map((e) => {
    const full = path.join(dirPath, e.name);
    let sizeBytes = 0;
    let mtime = null;
    try {
      const st = fs.statSync(full);
      sizeBytes = st.size;
      mtime = st.mtime.toISOString();
    } catch {
      // ignore locked files
    }
    return {
      name: e.name,
      isDir: e.isDirectory(),
      sizeBytes,
      mtime,
      path: full
    };
  });
  items.sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name));
  return { folder: dirPath, items };
}

async function executeSkydiveStep(step) {
  const started = Date.now();
  const type = step?.type;
  const params = step?.params || {};
  const isWin = process.platform === 'win32';
  const isMac = process.platform === 'darwin';

  // Layer 5: Interrupt Check
  if (killSwitchState.aborted) {
    return {
      ok: false,
      aborted: true,
      durationMs: 0,
      error: killSwitchState.reason || 'Aborted by Kill-Switch'
    };
  }

  // Layer 5: Safety Classifier Guard
  const safety = classifyActionSafety(step);
  if (safety.verdict === 'BLOCKED') {
    return {
      ok: false,
      blocked: true,
      safety,
      durationMs: Date.now() - started,
      error: safety.reason
    };
  }

  // Layer 4: User Mouse Priority Check before input injection
  if ((type === 'click_xy' || type === 'type_text') && params.mouseGuard && lastAgentCursorPos) {
    const cur = await getSystemCursorPosition();
    const dist = Math.hypot(cur.x - lastAgentCursorPos.x, cur.y - lastAgentCursorPos.y);
    if (dist > 45) {
      return {
        ok: false,
        pausedByUserMouse: true,
        durationMs: Date.now() - started,
        error: `Paused: User moved cursor (${Math.round(dist)}px) — user mouse has priority!`
      };
    }
  }

  if (type === 'capture_screen') {
    const shot = await captureDesktopScreenshot();
    let savedMsg = '';
    if (params.saveToDesktop) {
      const desktopDir = path.join(os.homedir(), 'Desktop');
      fs.mkdirSync(desktopDir, { recursive: true });
      const filePath = path.join(desktopDir, `skydive_screenshot_${Date.now()}.png`);
      const b64 = shot.imageDataUrl.replace(/^data:image\/png;base64,/, '');
      fs.writeFileSync(filePath, Buffer.from(b64, 'base64'));
      savedMsg = ` • Saved to ${filePath}`;
    }
    return {
      ok: true,
      durationMs: Date.now() - started,
      output: `Captured live ${shot.resolution} desktop frame${savedMsg}`,
      screenshot: shot.imageDataUrl,
      resolution: shot.resolution,
      width: shot.width,
      height: shot.height
    };
  }

  if (type === 'wait') {
    const ms = Math.max(100, Math.min(3000, Number(params.ms || 600)));
    await new Promise((r) => setTimeout(r, ms));
    return { ok: true, durationMs: Date.now() - started, output: `Waited ${ms}ms for window readiness` };
  }

  if (type === 'list_installed_apps') {
    const apps = await listInstalledApps(Boolean(params.refresh));
    const names = apps.slice(0, 30).map((a) => a.name).join(', ');
    return {
      ok: true,
      durationMs: Date.now() - started,
      apps,
      output: `Discovered ${apps.length} installed apps: ${names}${apps.length > 30 ? ' ...' : ''}`
    };
  }

  if (type === 'create_folder') {
    const baseMap = {
      desktop: path.join(os.homedir(), 'Desktop'),
      downloads: path.join(os.homedir(), 'Downloads'),
      documents: path.join(os.homedir(), 'Documents')
    };
    const baseDir = baseMap[String(params.location || 'desktop').toLowerCase()] || baseMap.desktop;
    const safeFolderName = String(params.name || 'Skydive_Folder').replace(/[^a-zA-Z0-9 ._-]/g, '_').trim();
    const targetPath = path.join(baseDir, safeFolderName);
    fs.mkdirSync(targetPath, { recursive: true });
    return { ok: true, durationMs: Date.now() - started, output: `Created folder: ${targetPath}` };
  }

  if (type === 'read_ui_tree') {
    const tree = await readUiAutomationTree();
    return {
      ok: true,
      durationMs: Date.now() - started,
      uiTree: tree,
      output: `Window: ${tree.window} | ${tree.elements.length} interactive UI elements mapped`
    };
  }

  if (type === 'native_overlay') {
    const res = await showNativeDesktopHighlight(params);
    return {
      ok: true,
      durationMs: Date.now() - started,
      output: res.output
    };
  }

  if (type === 'get_telemetry') {
    const t = await getSystemTelemetry();
    return {
      ok: true,
      durationMs: Date.now() - started,
      telemetry: t,
      output: `CPU ${t.cpuLoadPercent ?? '--'}% | RAM ${t.ram.usedGb}/${t.ram.totalGb} GB (${t.ram.percent}%)${t.battery ? ` | Battery ${t.battery.percent}%` : ''}${t.wifiSsid ? ` | Wi-Fi: ${t.wifiSsid}` : ''}`
    };
  }

  if (type === 'top_processes') {
    if (isWin) {
      const cmd = `Get-Process | Sort-Object WorkingSet64 -Descending | Select-Object -First 12 @{N='name';E={$_.ProcessName}}, @{N='pid';E={$_.Id}}, @{N='ramMb';E={[math]::Round($_.WorkingSet64/1MB,1)}}, @{N='hasWindow';E={[bool]$_.MainWindowTitle}} | ConvertTo-Json -Compress`;
      const res = await execFileAsync('powershell', ['-NoProfile', '-Command', cmd], 6000);
      const list = JSON.parse(res.stdout || '[]');
      const arr = Array.isArray(list) ? list : [list];
      return {
        ok: true,
        durationMs: Date.now() - started,
        processes: arr,
        output: arr.map((p) => `${p.name} (${p.ramMb} MB)`).join('\n')
      };
    }
    return { ok: true, durationMs: Date.now() - started, processes: [], output: 'Top processes supported on Windows' };
  }

  if (type === 'lock_screen') {
    if (isWin) {
      await execFileAsync('rundll32.exe', ['user32.dll,LockWorkStation'], 4000);
      return { ok: true, durationMs: Date.now() - started, output: 'Locked Windows workstation' };
    }
    if (isMac) {
      await execFileAsync('pmset', ['displaysleepnow'], 4000);
      return { ok: true, durationMs: Date.now() - started, output: 'Slept macOS display' };
    }
    throw new Error('Lock screen unsupported on this OS');
  }

  if (type === 'chrome_incognito') {
    if (isWin) {
      await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process chrome '--incognito'`], 6000);
      return { ok: true, durationMs: Date.now() - started, output: 'Launched Chrome Incognito window' };
    }
    if (isMac) {
      await execFileAsync('open', ['-na', 'Google Chrome', '--args', '--incognito'], 6000);
      return { ok: true, durationMs: Date.now() - started, output: 'Launched Chrome Incognito window' };
    }
    throw new Error('Unsupported OS for Chrome Incognito');
  }

  if (type === 'list_windows') {
    if (isWin) {
      const cmd = `Get-Process | Where-Object { $_.MainWindowTitle } | Select-Object -First 16 @{N='pid';E={$_.Id}}, @{N='app';E={$_.ProcessName}}, @{N='title';E={$_.MainWindowTitle}} | ConvertTo-Json -Compress`;
      const res = await execFileAsync('powershell', ['-NoProfile', '-Command', cmd], 6000);
      return { ok: true, durationMs: Date.now() - started, output: res.stdout || '[]' };
    }
    if (isMac) {
      const res = await execFileAsync('osascript', ['-e', 'tell application "System Events" to get name of every process whose visible is true'], 6000);
      return { ok: true, durationMs: Date.now() - started, output: res.stdout };
    }
    return { ok: true, durationMs: Date.now() - started, output: `Host platform: ${process.platform}` };
  }

  if (type === 'window_action' || type === 'focus_window') {
    const action = type === 'focus_window' ? 'focus' : String(params.action || 'focus').toLowerCase();
    const targetName = String(params.target || params.app || params.title || '').replace(/[^a-zA-Z0-9 ._-]/g, '').trim();

    if (isWin) {
      const winApi = `Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int nCmdShow); [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd); [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();' -Name WinCtrl -Namespace Vayun;`;
      const lookup = targetName
        ? `$p = Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and ($_.MainWindowTitle -like '*${targetName}*' -or $_.ProcessName -like '*${targetName}*') } | Select-Object -First 1; if (-not $p) { throw "Window matching '${targetName}' not found" }; $h = $p.MainWindowHandle; $label = "$($p.ProcessName): $($p.MainWindowTitle)"`
        : `$h = [Vayun.WinCtrl]::GetForegroundWindow(); $p = Get-Process | Where-Object { $_.MainWindowHandle -eq $h } | Select-Object -First 1; $label = if ($p) { "$($p.ProcessName): $($p.MainWindowTitle)" } else { "Active Window" }`;

      let actCode = `[Vayun.WinCtrl]::ShowWindowAsync($h, 9) | Out-Null; [Vayun.WinCtrl]::SetForegroundWindow($h) | Out-Null; Write-Output "Focused $label"`;
      if (action === 'minimize') {
        actCode = `[Vayun.WinCtrl]::ShowWindowAsync($h, 6) | Out-Null; Write-Output "Minimized $label"`;
      } else if (action === 'maximize') {
        actCode = `[Vayun.WinCtrl]::ShowWindowAsync($h, 3) | Out-Null; [Vayun.WinCtrl]::SetForegroundWindow($h) | Out-Null; Write-Output "Maximized $label"`;
      } else if (action === 'restore') {
        actCode = `[Vayun.WinCtrl]::ShowWindowAsync($h, 9) | Out-Null; Write-Output "Restored $label"`;
      } else if (action === 'close') {
        actCode = `if ($p) { $p.CloseMainWindow() | Out-Null; Write-Output "Closed $label" } else { throw "No target process to close" }`;
      }

      const res = await execFileAsync('powershell', ['-NoProfile', '-Command', `${winApi} ${lookup}; ${actCode}`], 6000);
      return { ok: true, durationMs: Date.now() - started, output: res.stdout };
    }

    if (isMac) {
      if (!targetName) throw new Error('Target app name required on macOS');
      if (action === 'close') {
        await execFileAsync('osascript', ['-e', `tell application "${targetName}" to quit`], 5000);
        return { ok: true, durationMs: Date.now() - started, output: `Closed ${targetName}` };
      }
      await execFileAsync('osascript', ['-e', `tell application "${targetName}" to activate`], 5000);
      return { ok: true, durationMs: Date.now() - started, output: `Focused ${targetName}` };
    }
    throw new Error('Unsupported OS for window control');
  }

  if (type === 'launch_app') {
    const rawQuery = String(params.app || params.query || '').trim();
    const appKey = rawQuery.toLowerCase();
    const directAppId = params.appId ? String(params.appId).trim() : '';

    if (isWin) {
      if (directAppId) {
        const safeId = directAppId.replace(/'/g, "''");
        await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process explorer.exe 'shell:AppsFolder\\${safeId}'`], 6000);
        return { ok: true, durationMs: Date.now() - started, output: `Launched Windows app: ${rawQuery || directAppId}` };
      }

      const fastTarget = WIN_FAST_APPS[appKey];
      if (fastTarget) {
        try {
          await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process '${fastTarget}'`], 6000);
          return { ok: true, durationMs: Date.now() - started, output: `Launched ${rawQuery} (${fastTarget})` };
        } catch {
          // Fall through to StartApps fuzzy search (e.g., if 'wt' isn't installed, try 'powershell' or StartApps)
          if (fastTarget === 'wt') {
            await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process 'powershell'`], 6000);
            return { ok: true, durationMs: Date.now() - started, output: 'Launched Windows PowerShell' };
          }
          const localFallbackBins = {
            code: path.join(os.homedir(), 'AppData', 'Local', 'Programs', 'Microsoft VS Code', 'Code.exe'),
            chrome: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
            brave: 'C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe'
          };
          const fallbackExe = localFallbackBins[fastTarget];
          if (fallbackExe && fs.existsSync(fallbackExe)) {
            await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process '${fallbackExe.replace(/'/g, "''")}'`], 6000);
            return { ok: true, durationMs: Date.now() - started, output: `Launched ${rawQuery} (${fallbackExe})` };
          }
        }
      }

      // Dynamic lookup across ALL installed Windows apps via Get-StartApps
      const installed = await listInstalledApps();
      const match =
        installed.find((a) => a.name.toLowerCase() === appKey) ||
        installed.find((a) => a.name.toLowerCase().startsWith(appKey)) ||
        installed.find((a) => a.name.toLowerCase().includes(appKey));

      if (match) {
        const safeId = match.appId.replace(/'/g, "''");
        await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process explorer.exe 'shell:AppsFolder\\${safeId}'`], 6000);
        return { ok: true, durationMs: Date.now() - started, output: `Launched installed app: ${match.name}` };
      }

      if (/^[a-zA-Z0-9.:_-]+$/.test(appKey)) {
        await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process '${appKey}'`], 6000);
        return { ok: true, durationMs: Date.now() - started, output: `Launched Windows executable: ${appKey}` };
      }

      throw new Error(`Could not find installed Windows app matching "${rawQuery}"`);
    }

    if (isMac) {
      const macMap = {
        vscode: 'Visual Studio Code',
        'vs code': 'Visual Studio Code',
        chrome: 'Google Chrome',
        safari: 'Safari',
        notepad: 'Notes',
        calculator: 'Calculator',
        terminal: 'Terminal',
        files: 'Finder',
        settings: 'System Settings',
        taskmgr: 'Activity Monitor'
      };
      const target = macMap[appKey] || rawQuery;
      await execFileAsync('open', ['-a', target], 6000);
      return { ok: true, durationMs: Date.now() - started, output: `Launched macOS app: ${target}` };
    }
    throw new Error(`Unsupported OS for launch_app: ${process.platform}`);
  }

  if (type === 'open_url') {
    const url = String(params.url || '').trim().slice(0, 2048);
    if (!/^https?:\/\/[^\s"'`]+$/i.test(url)) {
      throw new Error('Invalid URL (must begin with http:// or https://)');
    }
    if (isWin) {
      const openedVia = await openUrlOnWindows(url);
      return { ok: true, durationMs: Date.now() - started, output: `Opened ${url} (${openedVia})` };
    } else if (isMac) {
      await execFileAsync('open', [url], 6000);
    }
    return { ok: true, durationMs: Date.now() - started, output: `Opened ${url} in desktop browser` };
  }

  if (type === 'open_file') {
    const rawPath = String(params.path || params.filePath || '').trim();
    if (!rawPath) {
      throw new Error('File path is required');
    }
    const resolved = path.resolve(rawPath);
    const home = path.resolve(os.homedir());
    if (!(resolved === home || resolved.startsWith(home + path.sep)) || !fs.existsSync(resolved)) {
      throw new Error('File must exist inside your user home directory');
    }
    if (isWin) {
      await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process '${resolved.replace(/'/g, "''")}'`], 5000);
    } else if (isMac) {
      await execFileAsync('open', [resolved], 5000);
    }
    return { ok: true, durationMs: Date.now() - started, output: `Opened: ${resolved}` };
  }

  if (type === 'open_path') {
    const rawFolder = String(params.folder || 'desktop').trim();
    const folder = rawFolder.toLowerCase();
    const map = {
      desktop: path.join(os.homedir(), 'Desktop'),
      downloads: path.join(os.homedir(), 'Downloads'),
      documents: path.join(os.homedir(), 'Documents'),
      pictures: path.join(os.homedir(), 'Pictures'),
      videos: path.join(os.homedir(), 'Videos'),
      music: path.join(os.homedir(), 'Music'),
      home: os.homedir(),
      recyclebin: 'shell:RecycleBinFolder'
    };
    let target = map[folder];
    if (!target && /^[a-zA-Z]:\\?$/.test(rawFolder)) {
      target = rawFolder.endsWith('\\') ? rawFolder : `${rawFolder}\\`;
    }
    if (!target) target = map.desktop;
    if (isWin) {
      await execFileAsync('powershell', ['-NoProfile', '-Command', `Start-Process explorer.exe '${target.replace(/'/g, "''")}'`], 5000);
    } else if (isMac) {
      await execFileAsync('open', [target], 5000);
    }
    return { ok: true, durationMs: Date.now() - started, output: `Opened folder: ${target}` };
  }

  if (type === 'list_folder') {
    const res = await listUserFolder(params.folder || 'desktop');
    const fmtSize = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);
    const summary = res.items
      .slice(0, 14)
      .map((i) => (i.isDir ? `[DIR]  ${i.name}` : `[FILE] ${i.name} (${fmtSize(i.sizeBytes || 0)})`))
      .join('\n');
    return {
      ok: true,
      durationMs: Date.now() - started,
      folder: res.folder,
      items: res.items,
      output: summary || '(Folder is empty)'
    };
  }

  if (type === 'type_text') {
    const text = String(params.text || '').slice(0, 400);
    if (!text) {
      throw new Error('Cannot inject empty text string');
    }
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

  if (type === 'press_hotkey') {
    const key = String(params.hotkey || '').toLowerCase();
    if (isWin) {
      const winKeyMap = {
        'ctrl+c': '^c',
        'ctrl+v': '^v',
        'ctrl+a': '^a',
        'ctrl+z': '^z',
        'ctrl+s': '^s',
        'ctrl+t': '^t',
        'ctrl+w': '^w',
        'ctrl+l': '^l',
        'ctrl+n': '^n',
        'ctrl+h': '^h',
        'ctrl+j': '^j',
        'ctrl+d': '^d',
        'ctrl+f': '^f',
        'ctrl+shift+t': '^+t',
        'ctrl+plus': '^{+}',
        'ctrl+minus': '^-',
        'ctrl+0': '^0',
        'f5': '{F5}',
        'f12': '{F12}',
        'alt+left': '%{LEFT}',
        'alt+right': '%{RIGHT}',
        'alt+tab': '%{TAB}',
        'alt+f4': '%{F4}',
        'enter': '{ENTER}',
        'esc': '{ESC}',
        'tab': '{TAB}',
        'space': ' ',
        'win+d': 'win_d',
        'win+e': 'win_e',
        'win+left': 'win_vk:37',
        'win+up': 'win_vk:38',
        'win+right': 'win_vk:39',
        'win+down': 'win_vk:40',
        'win+tab': 'win_vk:9',
        'win+ctrl+d': 'win_ctrl_vk:68',
        'win+ctrl+left': 'win_ctrl_vk:37',
        'win+ctrl+right': 'win_ctrl_vk:39',
        'volume_up': 'vol_up',
        'volume_down': 'vol_down',
        'volume_mute': 'vol_mute',
        'media_play_pause': 'media_pp',
        'media_next': 'media_next',
        'media_prev': 'media_prev'
      };
      const mapped = winKeyMap[key];
      if (!mapped) throw new Error(`Unsupported hotkey: ${key}`);

      if (mapped === 'win_d') {
        await execFileAsync('powershell', ['-NoProfile', '-Command', '(New-Object -ComObject Shell.Application).MinimizeAll()'], 5000);
      } else if (mapped === 'win_e') {
        await execFileAsync('powershell', ['-NoProfile', '-Command', 'Start-Process explorer.exe'], 5000);
      } else if (mapped.startsWith('win_vk:') || mapped.startsWith('win_ctrl_vk:')) {
        const useCtrl = mapped.startsWith('win_ctrl_vk:');
        const vk = parseInt(mapped.split(':')[1], 10);
        const ps = [
          'Add-Type -MemberDefinition "[DllImport(\\"user32.dll\\")] public static extern void keybd_event(byte bVk, byte bScan, int dwFlags, int dwExtraInfo);" -Name WinKey -Namespace Vayun;',
          '[Vayun.WinKey]::keybd_event(0x5B, 0, 0, 0);',
          useCtrl ? '[Vayun.WinKey]::keybd_event(0x11, 0, 0, 0);' : '',
          `[Vayun.WinKey]::keybd_event(${vk}, 0, 0, 0); [Vayun.WinKey]::keybd_event(${vk}, 0, 2, 0);`,
          useCtrl ? '[Vayun.WinKey]::keybd_event(0x11, 0, 2, 0);' : '',
          '[Vayun.WinKey]::keybd_event(0x5B, 0, 2, 0);'
        ].filter(Boolean).join(' ');
        await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 5000);
      } else if (['vol_up', 'vol_down', 'vol_mute', 'media_pp', 'media_next', 'media_prev'].includes(mapped)) {
        const vkMap = { vol_up: 175, vol_down: 174, vol_mute: 173, media_pp: 179, media_next: 176, media_prev: 177 };
        const vk = vkMap[mapped];
        const ps = `$w = New-Object -ComObject WScript.Shell; $w.SendKeys([char]${vk})`;
        await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 5000);
      } else {
        const ps = `$w = New-Object -ComObject WScript.Shell; Start-Sleep -Milliseconds 80; $w.SendKeys('${mapped}')`;
        await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 5000);
      }
      return { ok: true, durationMs: Date.now() - started, output: `Sent Windows hotkey: ${key}` };
    }

    if (isMac) {
      const macMap = {
        'ctrl+c': 'tell application "System Events" to keystroke "c" using command down',
        'ctrl+v': 'tell application "System Events" to keystroke "v" using command down',
        'ctrl+s': 'tell application "System Events" to keystroke "s" using command down',
        'enter': 'tell application "System Events" to key code 36',
        'esc': 'tell application "System Events" to key code 53',
        'volume_up': 'set volume output volume ((output volume of (get volume settings)) + 10)',
        'volume_down': 'set volume output volume ((output volume of (get volume settings)) - 10)',
        'volume_mute': 'set volume with output muted'
      };
      const script = macMap[key];
      if (!script) throw new Error(`Unsupported macOS hotkey: ${key}`);
      await execFileAsync('osascript', ['-e', script], 5000);
      return { ok: true, durationMs: Date.now() - started, output: `Sent macOS action: ${key}` };
    }
    throw new Error('Hotkey requires Windows or macOS');
  }

  if (type === 'set_brightness') {
    const level = Math.max(10, Math.min(100, Number(params.level ?? 70)));
    if (isWin) {
      const ps = `(Get-WmiObject -Namespace root/WMI -Class WmiMonitorBrightnessMethods -ErrorAction Stop).WmiSetBrightness(1, ${level})`;
      try {
        await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 5000);
        return { ok: true, durationMs: Date.now() - started, output: `Laptop display brightness set to ${level}%` };
      } catch {
        return { ok: true, durationMs: Date.now() - started, output: `Brightness command (${level}%) sent — external monitors without DDC/WMI ignore software dimming` };
      }
    }
    return { ok: true, durationMs: Date.now() - started, output: `Brightness target ${level}%` };
  }

  if (type === 'set_volume') {
    if (isWin) {
      const psAudioHeader = `Add-Type -TypeDefinition 'using System.Runtime.InteropServices; [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IAudioEndpointVolume { int f(); int g(); int h(); int i(); int SetMasterVolumeLevelScalar(float fLevel, System.Guid pguidEventContext); int j(); int GetMasterVolumeLevelScalar(out float pfLevel); int k(); int l(); int m(); int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, System.Guid pguidEventContext); } [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDevice { int Activate(ref System.Guid id, int clsCtx, int activationParams, out IAudioEndpointVolume aev); } [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IMMDeviceEnumerator { int f(); int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint); } [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorComObject {} public class VayunAudio { public static void SetVol(float v) { var e = new MMDeviceEnumeratorComObject() as IMMDeviceEnumerator; IMMDevice d; e.GetDefaultAudioEndpoint(0, 1, out d); var g = typeof(IAudioEndpointVolume).GUID; IAudioEndpointVolume a; d.Activate(ref g, 1, 0, out a); a.SetMasterVolumeLevelScalar(v, System.Guid.Empty); } public static void SetMute(bool m) { var e = new MMDeviceEnumeratorComObject() as IMMDeviceEnumerator; IMMDevice d; e.GetDefaultAudioEndpoint(0, 1, out d); var g = typeof(IAudioEndpointVolume).GUID; IAudioEndpointVolume a; d.Activate(ref g, 1, 0, out a); a.SetMute(m, System.Guid.Empty); } }'`;
      if (typeof params.mute === 'boolean') {
        await execFileAsync('powershell', ['-NoProfile', '-Command', `${psAudioHeader}; [VayunAudio]::SetMute($${params.mute})`], 6000);
        return { ok: true, durationMs: Date.now() - started, output: params.mute ? 'System audio muted' : 'System audio unmuted' };
      }
      const level = Math.max(0, Math.min(100, Number(params.level ?? 50)));
      const scalar = (level / 100).toFixed(2);
      await execFileAsync('powershell', ['-NoProfile', '-Command', `${psAudioHeader}; [VayunAudio]::SetVol(${scalar})`], 6000);
      return { ok: true, durationMs: Date.now() - started, output: `System volume set to ${level}%` };
    }
    if (isMac) {
      if (typeof params.mute === 'boolean') {
        await execFileAsync('osascript', ['-e', `set volume ${params.mute ? 'with' : 'without'} output muted`], 5000);
        return { ok: true, durationMs: Date.now() - started, output: params.mute ? 'Audio muted' : 'Audio unmuted' };
      }
      const level = Math.max(0, Math.min(100, Number(params.level ?? 50)));
      await execFileAsync('osascript', ['-e', `set volume output volume ${level}`], 5000);
      return { ok: true, durationMs: Date.now() - started, output: `macOS volume set to ${level}%` };
    }
    throw new Error('Volume control requires Windows or macOS');
  }

  if (type === 'click_xy') {
    const x = Math.max(0, Math.round(Number(params.x || 0)));
    const y = Math.max(0, Math.round(Number(params.y || 0)));
    lastAgentCursorPos = { x, y };
    if (isWin) {
      const ps = [
        'Add-Type -MemberDefinition "[DllImport(\\"user32.dll\\")] public static extern bool SetProcessDPIAware(); [DllImport(\\"user32.dll\\")] public static extern bool SetCursorPos(int X, int Y); [DllImport(\\"user32.dll\\")] public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);" -Name WinMouse -Namespace Vayun;',
        '[Vayun.WinMouse]::SetProcessDPIAware() | Out-Null;',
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

  if (type === 'scroll_wheel') {
    const dir = String(params.direction || 'down').toLowerCase();
    const ticks = Math.max(1, Math.min(12, Number(params.ticks || 4)));
    const delta = (dir === 'up' ? 120 : -120) * ticks;
    if (isWin) {
      const ps = [
        'Add-Type -MemberDefinition "[DllImport(\\"user32.dll\\")] public static extern void mouse_event(int dwFlags, int dx, int dy, int cButtons, int dwExtraInfo);" -Name WinScroll -Namespace Vayun;',
        `[Vayun.WinScroll]::mouse_event(0x0800, 0, 0, ${delta}, 0);`
      ].join(' ');
      await execFileAsync('powershell', ['-NoProfile', '-Command', ps], 5000);
      return { ok: true, durationMs: Date.now() - started, output: `Scrolled ${dir} (${ticks} ticks)` };
    }
    if (isMac) {
      const code = dir === 'up' ? 116 : 121;
      await execFileAsync('osascript', ['-e', `tell application "System Events" to key code ${code}`], 5000);
      return { ok: true, durationMs: Date.now() - started, output: `Scrolled ${dir} on macOS` };
    }
    throw new Error('Scroll requires Windows or macOS');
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
    let safeName = String(params.filename || 'vayun_skydive_note.md').replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '');
    if (!/\.(md|txt)$/i.test(safeName)) safeName += '.md';
    const targetPath = path.join(desktopDir, safeName || 'vayun_skydive_note.md');
    const body = String(params.content || '# Vayun Skydive Note\n');
    fs.mkdirSync(desktopDir, { recursive: true });
    fs.writeFileSync(targetPath, body, 'utf8');
    return { ok: true, durationMs: Date.now() - started, output: `Saved local note: ${targetPath}` };
  }

  throw new Error(`Unknown Skydive step type: ${type}`);
}

function getCompanionInstallerScript(targetOs, modelsToPull = ['llama3.2:1b', 'qwen2.5:3b', 'moondream:latest']) {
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
echo " Vayun Skydive — 5-Layer Local Desktop AI (macOS)"
echo " 100% Free • Zero Subscription • Runs Locally"
echo "================================================="

if ! command -v ollama >/dev/null 2>&1; then
  echo "Installing Ollama via Homebrew..."
  brew install ollama || echo "Install Ollama manually from https://ollama.com/download"
fi

echo "Starting Ollama local server..."
nohup ollama serve >/dev/null 2>&1 &
sleep 2

${pullLines}

echo "Opening Vayun Skydive Desktop Interface..."
open "http://localhost:3000/"
echo "Done! Leave local server running in background."
`
    };
  }

  const winPullLines = safeModels.map((m) => `echo Pulling free local model: ${m}\r\nollama pull ${m}`).join('\r\n');
  return {
    filename: 'vayun-skydive-windows.bat',
    mime: 'text/plain;charset=utf-8',
    content: `@echo off
title Vayun Skydive — 5-Layer Local Desktop AI (Windows)
echo =================================================
echo  Vayun Skydive — 5-Layer Local Desktop AI (Windows)
echo  100%% Free • Zero Subscription • Runs Locally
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

echo Launching Vayun Skydive Desktop App Window...
start "" msedge --app="http://localhost:3000/" 2>nul || start "" "http://localhost:3000/"
echo Ready!
`
  };
}

module.exports = {
  FREE_LOCAL_MODEL_CATALOG,
  discoverLocalRuntimes,
  startOllamaPull,
  getOllamaPullStatus,
  chatWithLocalModel,
  planSkydiveActions,
  executeSkydiveStep,
  classifyActionSafety,
  triggerKillSwitch,
  resetKillSwitch,
  getKillSwitchStatus,
  getSystemCursorPosition,
  readUiAutomationTree,
  showNativeDesktopHighlight,
  getSystemTelemetry,
  listUserFolder,
  listInstalledApps,
  getCompanionInstallerScript
};
