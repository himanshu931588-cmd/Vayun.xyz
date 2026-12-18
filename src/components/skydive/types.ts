export type SkydiveTab = 'command' | 'controls' | 'models' | 'bharat';

export interface ApiKeysConfig {
  geminiKey: string;
  openaiKey: string;
}

export interface CatalogModel {
  id: string;
  name: string;
  provider: string;
  size: string;
  ram: string;
  capability: string;
  indianFriendly?: boolean;
  description: string;
  pullCommand: string;
}

export interface InstalledModel {
  id: string;
  name: string;
  runtime: string;
  endpoint: string;
  sizeBytes?: number;
}

export interface DiscoveryPayload {
  platform: string;
  osLabel: string;
  arch: string;
  hostname: string;
  username?: string;
  runtimes: {
    builtin: { online: boolean; label: string };
    ollama: { online: boolean; port: number; count: number };
    lmstudio: { online: boolean; port: number; count: number };
    llamacpp: { online: boolean; port: number; count: number };
    jan: { online: boolean; port: number; count: number };
  };
  installedModels: InstalledModel[];
  catalog: CatalogModel[];
}

export interface SafetyVerdict {
  verdict: 'SAFE' | 'CAUTION' | 'BLOCKED';
  reason: string;
  rule?: string;
}

export interface SkydiveStep {
  id: string;
  type: string;
  title: string;
  params: Record<string, any>;
  overlay?: { label: string; x: number; y: number; w: number; h: number };
  safety?: SafetyVerdict;
  status?: 'pending' | 'running' | 'done' | 'error' | 'blocked';
  durationMs?: number;
  output?: string;
}

export interface SystemTelemetry {
  platform: string;
  osLabel: string;
  hostname: string;
  username: string;
  uptimeHours: number;
  cpuModel: string;
  cpuCores: number;
  cpuLoadPercent: number | null;
  ram: { usedGb: number; totalGb: number; percent: number };
  disk: { freeGb: number; totalGb: number } | null;
  battery: { percent: number; charging: boolean } | null;
  wifiSsid: string | null;
  localIp: string;
}

export interface UiElementNode {
  name: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface UiTreeResult {
  window: string;
  elements: UiElementNode[];
}

export interface PullJob {
  modelId: string;
  status: 'pulling' | 'done' | 'error';
  percent: number;
  detail: string;
}
