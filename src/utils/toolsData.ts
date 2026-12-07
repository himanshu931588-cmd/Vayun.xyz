import { ToolMeta } from '../types';

export const TOOLS: ToolMeta[] = [
  // Featured Low-KB Compressor & PDF Tools (Upper visibility)
  {
    id: 'mb-to-kb',
    name: 'MB to KB Compressor',
    tagline: 'Compress large MB photos, PDFs & files down to 20KB–500KB',
    category: 'pdf',
    categoryName: 'PDF Suite',
    icon: 'Minimize2',
    description: 'Convert and compress large MB images, scanned PDFs, PNGs, and data files down to exact low-KB limits (20KB, 50KB, 100KB, 500KB) or bundle into a ZIP in browser RAM.',
    seoSlug: 'mb-to-kb-compressor',
    popular: true,
    keywords: ['mb to kb', 'kb compressor', 'low kb', 'reduce image size', 'compress image', '50kb', '20kb', '100kb', 'passport photo', 'signature', 'pdf', 'zip', 'gzip']
  },
  // Vayun Convert – Developer Converter Hub (PRD)
  {
    id: 'vayun-convert',
    name: 'Vayun Convert Hub',
    tagline: '13 in-browser converters for data, units, tokens & timestamps',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'ArrowLeftRight',
    description: 'Fast, free, no-signup hub to convert JSON, YAML, CSV, Base64, JWT, timestamps, MB/KB data sizes, INR numbers to words, and CSS colors in one click. 100% in-browser RAM.',
    seoSlug: 'convert',
    popular: true,
    keywords: ['convert', 'converter', 'json', 'yaml', 'csv', 'xml', 'base64', 'jwt', 'timestamp', 'epoch', 'inr', 'lakh', 'crore', 'hex', 'rgb', 'rem', 'px', 'mb', 'kb']
  },
  {
    id: 'json-to-csv',
    name: 'JSON to CSV',
    tagline: 'Convert JSON arrays and nested objects into spreadsheet CSVs',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'Table',
    description: 'Flatten structured JSON documents into clean, RFC 4180 compliant CSV tables compatible with Excel, Sheets, and Pandas.',
    seoSlug: 'json-to-csv',
    popular: true,
    keywords: ['json to csv', 'json', 'csv', 'spreadsheet', 'excel', 'convert json', 'flatten json', 'table', 'export']
  },
  {
    id: 'csv-to-json',
    name: 'CSV to JSON',
    tagline: 'Transform CSV spreadsheets into structured JSON arrays',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'FileCode2',
    description: 'Parse comma, tab, or semicolon separated tables into JSON arrays with auto-detected types for numbers and booleans.',
    seoSlug: 'csv-to-json',
    popular: true,
    keywords: ['csv to json', 'csv', 'json', 'parse csv', 'table to json', 'import csv', 'developer']
  },
  {
    id: 'json-to-yaml',
    name: 'JSON to YAML',
    tagline: 'Convert JSON configs into clean, readable YAML manifests',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'Layers',
    description: 'Format JSON configurations into standardized YAML with 2-space indentation for Docker, Kubernetes, and CI/CD manifests.',
    seoSlug: 'json-to-yaml',
    keywords: ['json to yaml', 'yaml', 'json', 'docker', 'kubernetes', 'helm', 'k8s', 'manifest', 'config']
  },
  {
    id: 'yaml-to-json',
    name: 'YAML to JSON',
    tagline: 'Parse YAML documents into formatted JSON with syntax verification',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'FileCode2',
    description: 'Parse YAML documents and Helm manifests into JSON with precise line and column error messages for indentation mistakes.',
    seoSlug: 'yaml-to-json',
    keywords: ['yaml to json', 'yaml', 'json', 'parse yaml', 'yaml syntax', 'k8s to json']
  },
  {
    id: 'json-to-xml',
    name: 'JSON to XML',
    tagline: 'Convert JSON payloads into formatted XML with customizable root tag',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'FileCode2',
    description: 'Generate well-formed XML documents from JSON structures with proper XML declaration and entity escaping.',
    seoSlug: 'json-to-xml',
    keywords: ['json to xml', 'xml', 'json', 'xml generator', 'api xml', 'soap']
  },
  {
    id: 'base64-converter',
    name: 'Base64 Encode & Decode',
    tagline: 'Bidirectional UTF-8 safe Base64 encoder and decoder',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'Key',
    description: 'Encode and decode Base64 strings with full UTF-8 Unicode and emoji safety. Supports standard and URL-safe Base64.',
    seoSlug: 'base64',
    popular: true,
    keywords: ['base64', 'encode base64', 'decode base64', 'utf8', 'unicode', 'binary', 'ascii']
  },
  {
    id: 'url-converter',
    name: 'URL Encode & Decode',
    tagline: 'Encode and decode URI query parameters and special characters',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'Link',
    description: 'Convert spaces, ampersands, and reserved characters into percent-encoded URI strings and decode query parameters.',
    seoSlug: 'url-encode-decode',
    keywords: ['url encode', 'url decode', 'uricomponent', 'percent encoding', 'query param', 'uri']
  },
  {
    id: 'jwt-decoder',
    name: 'JWT Token Decoder',
    tagline: 'Inspect JSON Web Token headers, claims and expiration in browser RAM',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'ShieldCheck',
    description: 'Decode JWT tokens client-side. Inspect algorithm, payload claims, expiration (exp), and validity status without transmitting tokens.',
    seoSlug: 'jwt-decode',
    popular: true,
    keywords: ['jwt', 'json web token', 'decode jwt', 'jwt claims', 'jwt exp', 'jwt token', 'bearer', 'auth', 'security']
  },
  {
    id: 'unix-timestamp',
    name: 'Unix Timestamp to Date',
    tagline: 'Convert epoch seconds/ms to human dates in IST and UTC',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'Clock',
    description: 'Convert Unix epoch timestamps to human-readable dates in Indian Standard Time (IST) and UTC with relative time calculations.',
    seoSlug: 'unix-timestamp',
    popular: true,
    keywords: ['unix timestamp', 'timestamp to date', 'epoch', 'ist', 'utc', 'epoch converter', 'time', 'milliseconds', 'seconds']
  },
  {
    id: 'number-to-words-inr',
    name: 'Number to Words (INR Lakh / Crore)',
    tagline: 'Convert numbers and currency to Indian words with Lakhs and Crores',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'Sparkles',
    description: 'Format invoices, cheques, and financial numbers into words following the Indian Numbering System (Crore, Lakh, Rupees, Paise).',
    seoSlug: 'number-to-words-inr',
    popular: true,
    keywords: ['number to words', 'inr to words', 'lakh', 'crore', 'rupees to words', 'cheque format', 'gst invoice words', 'indian number format']
  },
  {
    id: 'data-size-converter',
    name: 'MB to KB & Data Size Converter',
    tagline: 'Convert MB, KB, GB & Bytes accurately (Binary 1024 & Decimal 1000)',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'ArrowLeftRight',
    description: 'Instantly convert between Bytes, KB, MB, GB, and TB in both Binary IEC (1024) and Decimal SI (1000) units with transfer speed estimates.',
    seoSlug: 'mb-to-kb-unit-converter',
    popular: true,
    keywords: ['mb to kb', 'kb to mb', 'gb to mb', 'bytes', 'data size', 'file size', 'storage', '1024', 'kilobyte', 'megabyte']
  },
  {
    id: 'hex-to-rgb',
    name: 'HEX to RGB & HSL',
    tagline: 'Convert HEX color codes to RGB, RGBA, and HSL with live swatch',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'Palette',
    description: 'Convert hexadecimal web colors to RGB, RGBA, and HSL values with a live color preview swatch and CSS copy buttons.',
    seoSlug: 'hex-to-rgb',
    keywords: ['hex to rgb', 'color converter', 'rgb', 'hsl', 'rgba', 'hex color', 'css color', 'palette']
  },
  {
    id: 'px-to-rem',
    name: 'px to rem / rem to px',
    tagline: 'Convert pixel values to rem units with adjustable base font size',
    category: 'convert',
    categoryName: 'Converters',
    icon: 'Sliders',
    description: 'Convert pixels to accessible rem units and vice-versa with custom root font size (default 16px) and Tailwind class suggestions.',
    seoSlug: 'px-to-rem',
    keywords: ['px to rem', 'rem to px', 'pixels to rem', 'css units', 'tailwind rem', 'font size converter', 'responsive typography']
  },
  // Developer Flow & Viva Suite
  {
    id: 'vayun-flow',
    name: 'Vayun Flow',
    tagline: 'AST call-graph & runtime trace scrubber',
    category: 'developer',
    categoryName: 'Developer Flow',
    icon: 'Network',
    description: 'Transform multi-file student repositories into visual execution maps. Scrub through variable mutations, API routes, and DB index lookups step-by-step.',
    seoSlug: 'vayun-flow',
    popular: true,
    keywords: ['api', 'flow', 'ast', 'callgraph', 'trace', 'scrubber', 'debug', 'code', 'repository', 'github', 'architecture', 'graph', 'database', 'queries', 'variables']
  },
  {
    id: 'vayun-viva',
    name: 'Vayun Viva',
    tagline: 'Socratic codebase defense & placement simulator',
    category: 'developer',
    categoryName: 'Developer Flow',
    icon: 'ShieldCheck',
    description: 'Defend your actual codebase against a strict Socratic technical examiner across 3 tiers of depth. Prove understanding without AI autocomplete shortcuts.',
    seoSlug: 'vayun-viva',
    popular: true,
    keywords: ['viva', 'defense', 'interview', 'placement', 'socratic', 'exam', 'questions', 'scorecard', 'test', 'voice', 'oral', 'code defense', 'anti-black-box', 'guardrail', 'api']
  },
  {
    id: 'vayun-break',
    name: 'Vayun Break',
    tagline: 'Wind-tunnel bug injection sandbox',
    category: 'developer',
    categoryName: 'Developer Flow',
    icon: 'Flame',
    description: 'Inject real-world bugs (null pointers, async race conditions, off-by-one loops) into working code and practice stack-trace diagnosis with Socratic hints.',
    seoSlug: 'vayun-break',
    popular: true,
    keywords: ['break', 'bug', 'chaos', 'wind-tunnel', 'stack trace', 'error', 'debugging', 'rubber-duck', 'hints', 'race condition', 'null pointer', 'diagnostics', 'tests']
  },
  {
    id: 'vayun-spec',
    name: 'Vayun Spec',
    tagline: 'Pre-code architecture & trade-off workbench',
    category: 'developer',
    categoryName: 'Developer Flow',
    icon: 'Scale',
    description: 'Model database entities, API endpoint contracts, and Big-O architectural trade-offs before writing or generating code.',
    seoSlug: 'vayun-spec',
    keywords: ['spec', 'api', 'contracts', 'schema', 'architecture', 'endpoints', 'trade-offs', 'database', 'model', 'pre-code', 'design', 'openapi', 'rest']
  },
  {
    id: 'ai-smells-radar',
    name: 'AI Smells & Logic Radar',
    tagline: 'Detects fragile AI patterns, unhandled promises, and memory leaks locally.',
    category: 'developer',
    categoryName: 'Developer Flow',
    icon: 'Radar',
    description: 'Client-side AST and semantic parser scanning for AI code hallucinations, missing error boundaries, silent promise leaks, and unoptimized re-renders 100% in browser RAM.',
    seoSlug: 'ai-smells-radar',
    popular: true,
    keywords: ['radar', 'smells', 'ai hallucination', 'copilot', 'cursor', 'leak', 'memory leak', 'unhandled promise', 'fragility', 'ast', 'scanner', 'code audit', 'n+1', 'anti-pattern']
  },
  {
    id: 'viva-defense-badge',
    name: 'Viva Defense Badge',
    tagline: 'Generates an auditable GitHub badge proving you can defend your repository.',
    category: 'developer',
    categoryName: 'Developer Flow',
    icon: 'Award',
    description: 'Generate cryptographic, client-verified SVG proof badges for GitHub READMEs. Proves to recruiters and professors that you defended your architecture against Socratic examination.',
    seoSlug: 'viva-defense-badge',
    popular: true,
    keywords: ['badge', 'viva', 'defense', 'github', 'readme', 'proof', 'cryptographic', 'audit', 'portfolio', 'placement', 'internship', 'student', 'verified by vayun', 'shield']
  },
  {
    id: 'chaos-wind-tunnel',
    name: 'Chaos Wind Tunnel',
    tagline: 'Simulates dropped packets, race conditions, and corrupted state in browser RAM.',
    category: 'developer',
    categoryName: 'Developer Flow',
    icon: 'Wind',
    description: 'Interactive turbulence testing sandbox. Subject your TypeScript and JavaScript logic to race conditions, 3G network latency, abrupt socket drops, and fuzz payloads.',
    seoSlug: 'chaos-wind-tunnel',
    popular: true,
    keywords: ['chaos', 'wind tunnel', 'vayun', 'turbulence', 'race condition', 'dropped packets', 'slow 3g', 'latency', 'resilience', 'stress test', 'socket drop', 'malformed json', 'fuzz']
  },
  {
    id: 'ascii-art',
    name: 'Ink Garden ASCII',
    tagline: 'Canvas2D raster visualizer & ASCII engine',
    category: 'developer',
    categoryName: 'Developer Flow',
    icon: 'Sparkles',
    description: 'Recreate the 21st.dev Ink Garden effect in pure Canvas2D. Features 25 render modes, Bayer dithering, matrix code rain, harmonic pulse, and real-time PFX optical shaders.',
    seoSlug: 'ink-garden-ascii',
    popular: true,
    keywords: ['ascii', 'ink garden', '21st.dev', 'dither', 'matrix', 'raster', 'canvas', 'halftone', 'shader', 'bloom', 'vignette', 'scanlines', 'art', 'code rain', 'sobel', 'contour']
  },

  // PDF Suite & Executive Resume
  {
    id: 'resume-builder',
    name: 'Resume Builder',
    tagline: 'Executive CV with photo & PDF export',
    category: 'pdf',
    categoryName: 'PDF Suite',
    icon: 'FileText',
    description: 'Create an ATS-friendly executive resume with photo upload, work history, skills, and instant clean PDF generation.',
    seoSlug: 'resume-builder',
    popular: true,
    keywords: ['resume', 'cv', 'builder', 'curriculum vitae', 'job', 'placement', 'photo', 'pdf', 'ats', 'career', 'student', 'internship', 'profile']
  },
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    tagline: 'Combine multiple PDF files',
    category: 'pdf',
    categoryName: 'PDF Suite',
    icon: 'Layers',
    description: 'Combine multiple PDF documents into a single file in the exact order you choose. 100% in-browser RAM execution.',
    seoSlug: 'merge-pdf',
    popular: true,
    keywords: ['merge', 'combine', 'pdf', 'join', 'append', 'documents', 'unite', 'order']
  },
  {
    id: 'split-pdf',
    name: 'Split & Extract PDF',
    tagline: 'High-capacity ranges, chunks & single pages',
    category: 'pdf',
    categoryName: 'PDF Suite',
    icon: 'Scissors',
    description: 'Extract high-capacity page ranges (e.g. 1-100, 1-500), split into fixed chunks (every 10 or 50 pages), or separate all pages. 100% in-browser RAM execution.',
    seoSlug: 'split-pdf',
    popular: true,
    keywords: ['split', 'extract', 'pdf', 'pages', 'range', 'chunks', 'batch', 'cut', 'separate', 'select']
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    tagline: 'Reduce file size client-side',
    category: 'pdf',
    categoryName: 'PDF Suite',
    icon: 'FileArchive',
    description: 'Compress heavy PDFs by removing redundant metadata, optimizing dictionaries, packing embedded images, and cleaning object streams.',
    seoSlug: 'compress-pdf',
    popular: true,
    keywords: ['compress', 'shrink', 'reduce', 'pdf', 'size', 'optimize', 'lighten', 'mb', 'kb']
  },
  {
    id: 'image-to-pdf',
    name: 'Image to PDF',
    tagline: 'Convert PNG & JPG to PDF',
    category: 'pdf',
    categoryName: 'PDF Suite',
    icon: 'Image',
    description: 'Convert images (PNG, JPEG, WebP) into a consolidated, clean, printable PDF document with custom page margins.',
    seoSlug: 'image-to-pdf',
    keywords: ['image', 'jpg', 'png', 'jpeg', 'webp', 'photo', 'picture', 'convert', 'pdf', 'document']
  },

  // AI & Token Tools
  {
    id: 'thread-rescuer',
    name: 'Thread Rescuer',
    tagline: 'Conversation continuity capsule',
    category: 'ai',
    categoryName: 'AI Context',
    icon: 'BrainCircuit',
    description: 'Distill long Claude or ChatGPT conversations into a structured continuity brief to continue in a fresh session.',
    seoSlug: 'thread-rescuer',
    popular: true,
    keywords: ['thread', 'rescuer', 'ai', 'context', 'chatgpt', 'claude', 'token', 'summary', 'capsule', 'conversation', 'llm', 'prompt']
  },
  {
    id: 'token-slimmer',
    name: 'Token Slimmer',
    tagline: 'Strip comments, logs, and whitespace',
    category: 'ai',
    categoryName: 'AI Context',
    icon: 'Minimize2',
    description: 'Reduce code prompt token cost by up to 60% by stripping comments, debug console calls, and extra spacing.',
    seoSlug: 'token-slimmer',
    popular: true,
    keywords: ['token', 'slimmer', 'minify', 'strip', 'comments', 'console', 'whitespace', 'cost', 'llm', 'prompt', 'code']
  },
  {
    id: 'prompt-sanitizer',
    name: 'Prompt Sanitizer',
    tagline: 'Mask API keys and sensitive secrets',
    category: 'ai',
    categoryName: 'AI Context',
    icon: 'ShieldCheck',
    description: 'Automatically redact API keys, JWT tokens, IP addresses, emails, and credentials before pasting into LLM chats.',
    seoSlug: 'prompt-sanitizer',
    keywords: ['prompt', 'sanitizer', 'mask', 'redact', 'api key', 'secret', 'jwt', 'credentials', 'password', 'privacy', 'security']
  },
  {
    id: 'secret-detonator',
    name: 'Secret Detonator & Rehydrator',
    tagline: 'Strips API keys and PII before prompting LLMs, rehydrating them locally upon return.',
    category: 'ai',
    categoryName: 'AI Context',
    icon: 'KeyRound',
    description: 'Two-way clipboard sanitizer: transforms live API keys, JWTs, DB credentials, and PII into realistic mock tokens for safe AI queries, and reverses them back in browser RAM when the AI responds.',
    seoSlug: 'secret-detonator',
    popular: true,
    keywords: ['secret', 'detonator', 'rehydrator', 'api keys', 'strip', 'pii', 'openai', 'anthropic', 'jwt', 'env', 'safe prompt', 'clipboard', 'sanitize', 'de-identify']
  },
  {
    id: 'webgpu-brain',
    name: 'Local WebGPU Brain',
    tagline: 'Runs offline code-analysis models directly on the user\'s graphics card.',
    category: 'ai',
    categoryName: 'AI Context',
    icon: 'Cpu',
    description: 'Client-side hardware acceleration via Chrome WebGPU and WebLLM. Run offline code intelligence and chat models directly on your GPU with 0 bytes transmitted over the network.',
    seoSlug: 'local-webgpu-brain',
    popular: true,
    keywords: ['webgpu', 'webllm', 'local ai', 'offline', 'gpu', 'llama', 'deepseek', 'qwen', 'on-device', 'zero upload', 'vram', 'browser llm', 'inference']
  },

  // Billing & Micro-Transactions
  {
    id: 'invoice-maker',
    name: 'Instant Invoice',
    tagline: 'Client-side PDF invoicing with pay links',
    category: 'billing',
    categoryName: 'Invoicing',
    icon: 'Receipt',
    description: 'Generate clean, printable PDF invoices and shareable PayLinks with zero account sign-up.',
    seoSlug: 'invoice-maker',
    popular: true,
    keywords: ['invoice', 'bill', 'receipt', 'paylink', 'payment', 'freelance', 'billing', 'upi', 'stripe', 'money', 'pdf']
  },
  {
    id: 'paylink-view',
    name: 'PayLink Reader',
    tagline: 'Decode & view shared invoice links',
    category: 'billing',
    categoryName: 'Invoicing',
    icon: 'Link',
    description: 'Decode and inspect cryptographic zero-backend invoice payloads from URL hash fragments.',
    seoSlug: 'paylink-view',
    keywords: ['paylink', 'reader', 'decode', 'view', 'invoice', 'shared', 'payment', 'url', 'hash']
  },
  {
    id: 'receipt-matcher',
    name: 'Receipt Matcher',
    tagline: 'Extract line items from expense photos',
    category: 'billing',
    categoryName: 'Invoicing',
    icon: 'Sparkles',
    description: 'Parse receipts or expense photos client-side to generate line items ready to import into your invoice.',
    seoSlug: 'receipt-matcher',
    keywords: ['receipt', 'matcher', 'expense', 'photo', 'ocr', 'items', 'extract', 'bills', 'scan']
  },

  // Tabular Data Scrubbing & Analytics
  {
    id: 'data-analytics',
    name: 'Data Insights & PPT Deck AI',
    tagline: 'Executive insights & slide decks from PDF/CSV',
    category: 'tabular',
    categoryName: 'Tabular & Analytics',
    icon: 'Presentation',
    description: 'Upload any PDF report or CSV spreadsheet to extract high-impact metrics, trend anomalies, and slide decks ready to present or export client-side.',
    seoSlug: 'data-insights-ppt',
    popular: true,
    keywords: ['data', 'analytics', 'insights', 'ppt', 'powerpoint', 'slides', 'presentation', 'csv', 'pdf', 'deck', 'statistics', 'charts', 'executive', 'summary', 'report', 'viva']
  },
  {
    id: 'clean-csv',
    name: 'Clean CSV',
    tagline: 'Remove empty rows, trim whitespace & dedup',
    category: 'tabular',
    categoryName: 'Tabular',
    icon: 'Table',
    description: 'Sanitize messy CSV exports by trimming whitespace, normalizing delimiters, removing blank rows, and deduplicating.',
    seoSlug: 'clean-csv',
    keywords: ['csv', 'clean', 'tabular', 'spreadsheet', 'excel', 'dedup', 'whitespace', 'sanitize', 'table', 'data']
  },
  {
    id: 'preserve-zeros',
    name: 'Preserve Leading Zeros',
    tagline: 'Format IDs and ZIP codes for Excel',
    category: 'tabular',
    categoryName: 'Tabular',
    icon: 'FileSpreadsheet',
    description: 'Fix Excel auto-formatting that strips leading zeros from ZIP codes, student IDs, and phone numbers.',
    seoSlug: 'preserve-zeros',
    keywords: ['preserve', 'zeros', 'leading zeros', 'excel', 'zip code', 'phone', 'id', 'csv', 'format']
  },
  {
    id: 'table-converter',
    name: 'Table Converter',
    tagline: 'Convert CSV to Markdown, JSON, HTML, SQL',
    category: 'tabular',
    categoryName: 'Tabular',
    icon: 'FileCode2',
    description: 'Convert CSV tables into GitHub Markdown tables, formatted JSON arrays, HTML markup, or SQL INSERT queries.',
    seoSlug: 'table-converter',
    keywords: ['table', 'converter', 'csv', 'json', 'sql', 'markdown', 'html', 'export', 'transform']
  }
];
