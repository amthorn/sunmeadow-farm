export type DebugLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface DebugLogEntry {
  seq: number;
  ts: string;
  elapsedMs: number;
  level: DebugLogLevel;
  category: string;
  message: string;
  data?: unknown;
}

export interface DebugSnapshotContext {
  appVersion: string;
  firebaseConfigSummary: Record<string, unknown>;
  authState: Record<string, unknown>;
  syncState: Record<string, unknown>;
  uiState: Record<string, unknown>;
  farmState: unknown;
  globalSettings: unknown;
}

const MAX_ENTRIES = 600;
const APP_START_MS = Date.now();
const entries: DebugLogEntry[] = [];
const listeners = new Set<() => void>();
let seqCounter = 0;
let installedGlobalHooks = false;

function safeSerialize(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.length > 1500 ? `${value.slice(0, 1500)}…[truncated]` : value;
  }
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (value instanceof Error) {
    const anyErr = value as Error & { code?: string };
    return {
      name: value.name,
      code: anyErr.code,
      message: value.message,
      stack: value.stack?.split('\n').slice(0, 8),
    };
  }
  if (depth >= 4) return '[MaxDepth]';
  if (Array.isArray(value)) {
    return value.slice(0, 40).map((item) => safeSerialize(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    const keys = Object.keys(value as Record<string, unknown>).slice(0, 40);
    for (const k of keys) {
      // Never log raw secrets or auth tokens
      if (/token|secret|password|apikey|credential/i.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = safeSerialize((value as Record<string, unknown>)[k], depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

function notifyListeners() {
  for (const fn of listeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export function debugLog(
  level: DebugLogLevel,
  category: string,
  message: string,
  data?: unknown
): void {
  seqCounter += 1;
  const entry: DebugLogEntry = {
    seq: seqCounter,
    ts: new Date().toISOString(),
    elapsedMs: Date.now() - APP_START_MS,
    level,
    category,
    message: String(message).slice(0, 1000),
    ...(data !== undefined ? { data: safeSerialize(data) } : {}),
  };
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) {
    entries.splice(0, entries.length - MAX_ENTRIES);
  }
  notifyListeners();
}

export function installDebugHooks(): void {
  if (installedGlobalHooks || typeof window === 'undefined') return;
  installedGlobalHooks = true;

  const origLog = console.log.bind(console);
  const origInfo = console.info.bind(console);
  const origWarn = console.warn.bind(console);
  const origError = console.error.bind(console);

  const captureConsole = (level: DebugLogLevel, args: unknown[]) => {
    const msg = args
      .map((a) => {
        if (typeof a === 'string') return a;
        if (a instanceof Error) return `${a.name}: ${a.message}`;
        try {
          return JSON.stringify(safeSerialize(a));
        } catch {
          return String(a);
        }
      })
      .join(' ');
    debugLog(level, 'console', msg);
  };

  console.log = (...args: unknown[]) => {
    captureConsole('info', args);
    origLog(...args);
  };
  console.info = (...args: unknown[]) => {
    captureConsole('info', args);
    origInfo(...args);
  };
  console.warn = (...args: unknown[]) => {
    captureConsole('warn', args);
    origWarn(...args);
  };
  console.error = (...args: unknown[]) => {
    captureConsole('error', args);
    origError(...args);
  };

  window.addEventListener('error', (event) => {
    debugLog('error', 'window.error', event.message || 'Uncaught window error', {
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      error: event.error,
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    debugLog('error', 'unhandledrejection', 'Unhandled promise rejection', {
      reason: event.reason,
    });
  });

  window.addEventListener('online', () => {
    debugLog('info', 'network', 'Browser went online');
  });

  window.addEventListener('offline', () => {
    debugLog('warn', 'network', 'Browser went offline');
  });

  debugLog('info', 'boot', 'Debug logger initialized', {
    href: window.location.href,
    userAgent: navigator.userAgent,
    online: navigator.onLine,
  });
}

export function subscribeDebugLogs(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getDebugLogEntries(): DebugLogEntry[] {
  return [...entries];
}

export function clearDebugLogs(): void {
  entries.length = 0;
  debugLog('info', 'debug', 'Debug log cleared by user');
}

export async function buildDebugReport(context: DebugSnapshotContext): Promise<string> {
  let swInfo: Record<string, unknown> = { supported: false };
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      swInfo = {
        supported: true,
        controlled: Boolean(navigator.serviceWorker.controller),
        registrations: regs.map((r) => ({
          scope: r.scope,
          active: r.active?.state || null,
          waiting: r.waiting?.state || null,
          installing: r.installing?.state || null,
        })),
      };
    } catch (err) {
      swInfo = { supported: true, error: String(err) };
    }
  }

  const allEntries = getDebugLogEntries();
  const errorEntries = allEntries.filter((e) => e.level === 'error');
  const warnEntries = allEntries.filter((e) => e.level === 'warn');

  const report = {
    reportFormat: 'sunmeadow-farm-ai-debug-v1',
    generatedAt: new Date().toISOString(),
    appVersion: context.appVersion,
    aiPromptHint:
      'This diagnostic bundle was exported from Sunmeadow Farm PWA. Inspect recentErrors first, then trace auth/sync/gameplay events in chronological order in eventLog alongside farmState and syncState.',
    environment: {
      url: typeof window !== 'undefined' ? window.location.href : '',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      language: typeof navigator !== 'undefined' ? navigator.language : '',
      online: typeof navigator !== 'undefined' ? navigator.onLine : null,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      viewport:
        typeof window !== 'undefined'
          ? {
              innerWidth: window.innerWidth,
              innerHeight: window.innerHeight,
              devicePixelRatio: window.devicePixelRatio,
            }
          : null,
      displayModeStandalone:
        typeof window !== 'undefined'
          ? window.matchMedia('(display-mode: standalone)').matches
          : false,
      serviceWorker: swInfo,
    },
    firebaseConfigSummary: context.firebaseConfigSummary,
    authState: context.authState,
    syncState: context.syncState,
    uiState: context.uiState,
    summary: {
      totalEvents: allEntries.length,
      errorCount: errorEntries.length,
      warningCount: warnEntries.length,
    },
    recentErrors: errorEntries.slice(-30),
    recentWarnings: warnEntries.slice(-30),
    farmState: safeSerialize(context.farmState),
    globalSettings: safeSerialize(context.globalSettings),
    eventLog: allEntries,
  };

  return JSON.stringify(report, null, 2);
}

export function triggerDebugFileDownload(jsonText: string): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
    '-',
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('');
  const filename = `sunmeadow-farm-debug-${stamp}.json`;
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}
