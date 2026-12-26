export type DebugLogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface DebugAmbientContext {
  appVersion?: string;
  buildHash?: string;
  uid?: string | null;
  isSignedIn?: boolean;
  isAdmin?: boolean;
  userAccountRole?: string | null;
  emailVerified?: boolean | null;
  farmLoaded?: boolean;
  activeTab?: string;
  activeTool?: string;
  activeFarmIndex?: number;
  farmCount?: number;
  money?: number;
}

export interface DebugLogEntry {
  seq: number;
  ts: string;
  elapsedMs: number;
  level: DebugLogLevel;
  category: string;
  message: string;
  data?: unknown;
  context?: DebugAmbientContext;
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

export interface CloudLogStreamStatus {
  enabled: boolean;
  sessionId: string;
  clientId: string;
  queuedCount: number;
  sentCount: number;
  droppedCount: number;
  failedBatches: number;
  lastSentAt: string | null;
  lastError: string | null;
  inFlight: boolean;
}

const LOG_ENDPOINT = '/api/logs';
const MAX_ENTRIES = 600;
const MAX_PENDING_QUEUE = 400;
const FLUSH_BATCH_SIZE = 25;
const NORMAL_FLUSH_DELAY_MS = 2000;
const URGENT_FLUSH_DELAY_MS = 150;
const AUTO_SNAPSHOT_COOLDOWN_MS = 10_000;
const MAX_BACKOFF_MS = 30_000;
const CLIENT_ID_STORAGE_KEY = 'sunmeadow_farm_client_id';

const APP_START_MS = Date.now();
const entries: DebugLogEntry[] = [];
const pendingQueue: DebugLogEntry[] = [];
const listeners = new Set<() => void>();

let seqCounter = 0;
let installedGlobalHooks = false;
let flushTimer: number | null = null;
let inFlightFlush: Promise<boolean> | null = null;
let consecutiveFailures = 0;
let sentCount = 0;
let droppedCount = 0;
let failedBatches = 0;
let lastSentAt: string | null = null;
let lastError: string | null = null;
let lastAutoSnapshotAt = 0;
let autoSnapshotPending = false;

let snapshotProvider: (() => Promise<DebugSnapshotContext> | DebugSnapshotContext) | null = null;

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const time = Date.now().toString(36);
  return `${prefix}_${time}_${rand}`;
}

function resolveClientId(): string {
  if (typeof window === 'undefined') return 'server';
  try {
    const existing = window.localStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (existing && existing.length <= 64) return existing;
    const created = generateId('cli');
    window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateId('cli');
  }
}

const SESSION_ID = generateId('smf');
const CLIENT_ID = resolveClientId();

let ambientContext: DebugAmbientContext = {
  buildHash: typeof __BUILD_HASH__ !== 'undefined' ? __BUILD_HASH__ : 'dev',
  appVersion:
    typeof __BUILD_HASH__ !== 'undefined' ? `2.4.0-retro+${__BUILD_HASH__}` : '2.4.0-retro',
};

function safeSerialize(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    return value.length > 2500 ? `${value.slice(0, 2500)}…[truncated]` : value;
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
  if (depth >= 7) return '[MaxDepth]';
  if (Array.isArray(value)) {
    return value.slice(0, 80).map((item) => safeSerialize(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    const keys = Object.keys(value as Record<string, unknown>).slice(0, 60);
    for (const k of keys) {
      // Never log raw secrets or auth tokens
      if (/token|secret|password|apikey|api_key|credential|authorization|cookie/i.test(k)) {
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

function clearFlushTimer() {
  if (flushTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }
}

function scheduleFlush(delayMs: number) {
  if (typeof window === 'undefined') return;
  if (pendingQueue.length === 0) return;

  // Don't schedule background retries while offline; online listener will trigger immediately
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }

  if (flushTimer !== null) {
    if (delayMs > URGENT_FLUSH_DELAY_MS) return;
    window.clearTimeout(flushTimer);
    flushTimer = null;
  }

  flushTimer = window.setTimeout(() => {
    flushTimer = null;
    void flushDebugLogsNow(false);
  }, Math.max(0, delayMs));
}

function enqueueForCloudLogging(entry: DebugLogEntry) {
  if (typeof window === 'undefined') return;

  pendingQueue.push(entry);
  if (pendingQueue.length > MAX_PENDING_QUEUE) {
    // Prefer dropping oldest non-error entries first when buffer fills offline
    const nonErrorIdx = pendingQueue.findIndex(
      (item) => item.level !== 'error' && item.category !== 'diagnostic_snapshot'
    );
    if (nonErrorIdx >= 0) {
      pendingQueue.splice(nonErrorIdx, 1);
    } else {
      pendingQueue.shift();
    }
    droppedCount += 1;
  }

  const isUrgent = entry.level === 'error' || entry.category === 'diagnostic_snapshot';
  if (pendingQueue.length >= FLUSH_BATCH_SIZE) {
    scheduleFlush(0);
  } else if (isUrgent) {
    scheduleFlush(URGENT_FLUSH_DELAY_MS);
  } else {
    scheduleFlush(NORMAL_FLUSH_DELAY_MS);
  }
}

function buildBatchPayload(batch: DebugLogEntry[]) {
  return {
    sessionId: SESSION_ID,
    clientId: CLIENT_ID,
    appVersion: ambientContext.appVersion || 'unknown',
    buildHash: ambientContext.buildHash || 'unknown',
    context: ambientContext,
    entries: batch,
  };
}

const MAX_BATCH_BYTES = 200_000;

function takeNextBatch(): DebugLogEntry[] {
  const batch: DebugLogEntry[] = [];
  let approxBytes = 0;

  while (pendingQueue.length > 0 && batch.length < FLUSH_BATCH_SIZE) {
    const next = pendingQueue[0];
    const nextSize = JSON.stringify(next).length;
    if (batch.length > 0 && approxBytes + nextSize > MAX_BATCH_BYTES) {
      break;
    }
    batch.push(pendingQueue.shift()!);
    approxBytes += nextSize;
  }

  return batch;
}

export async function flushDebugLogsNow(useBeacon = false): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (pendingQueue.length === 0) return true;

  clearFlushTimer();

  if (useBeacon) {
    const batch = takeNextBatch();
    const bodyText = JSON.stringify(buildBatchPayload(batch));
    let beaconOk = false;

    try {
      if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([bodyText], { type: 'text/plain;charset=UTF-8' });
        beaconOk = navigator.sendBeacon(LOG_ENDPOINT, blob);
      }
    } catch {
      beaconOk = false;
    }

    if (beaconOk) {
      sentCount += batch.length;
      lastSentAt = new Date().toISOString();
      lastError = null;
      notifyListeners();
      if (pendingQueue.length > 0) {
        return flushDebugLogsNow(true);
      }
      return true;
    }

    // Fallback to keepalive fetch if sendBeacon is unavailable or rejected (e.g. > 64KB)
    try {
      void fetch(LOG_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyText,
        keepalive: true,
        credentials: 'same-origin',
      });
      sentCount += batch.length;
      lastSentAt = new Date().toISOString();
      notifyListeners();
      return true;
    } catch {
      pendingQueue.unshift(...batch);
      return false;
    }
  }

  if (inFlightFlush) {
    return inFlightFlush;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }

  const runFlush = async (): Promise<boolean> => {
    let allSucceeded = true;

    while (pendingQueue.length > 0) {
      const batch = takeNextBatch();
      const bodyText = JSON.stringify(buildBatchPayload(batch));

      try {
        const res = await fetch(LOG_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: bodyText,
          credentials: 'same-origin',
        });

        if (!res.ok) {
          // Drop permanently invalid 4xx batches (except 429 rate-limit) so queue never stalls
          if (res.status >= 400 && res.status < 500 && res.status !== 429) {
            droppedCount += batch.length;
            failedBatches += 1;
            lastError = `HTTP ${res.status} (dropped batch)`;
            allSucceeded = false;
            notifyListeners();
            continue;
          }
          throw new Error(`HTTP ${res.status}`);
        }

        consecutiveFailures = 0;
        sentCount += batch.length;
        lastSentAt = new Date().toISOString();
        lastError = null;
        notifyListeners();
      } catch (err) {
        // Re-queue failed batch at the front and back off silently (never console.error here)
        pendingQueue.unshift(...batch);
        if (pendingQueue.length > MAX_PENDING_QUEUE) {
          const overflow = pendingQueue.length - MAX_PENDING_QUEUE;
          pendingQueue.splice(MAX_PENDING_QUEUE, overflow);
          droppedCount += overflow;
        }
        consecutiveFailures += 1;
        failedBatches += 1;
        lastError = err instanceof Error ? err.message : String(err);
        allSucceeded = false;
        notifyListeners();

        const backoff = Math.min(
          MAX_BACKOFF_MS,
          2000 * Math.pow(2, Math.min(consecutiveFailures - 1, 4))
        );
        scheduleFlush(backoff);
        break;
      }
    }

    return allSucceeded;
  };

  inFlightFlush = runFlush().finally(() => {
    inFlightFlush = null;
    notifyListeners();
  });

  notifyListeners();
  return inFlightFlush;
}

export function setDebugContext(patch: Partial<DebugAmbientContext>): void {
  ambientContext = {
    ...ambientContext,
    ...patch,
  };
}

export function registerDebugSnapshotProvider(
  provider: () => Promise<DebugSnapshotContext> | DebugSnapshotContext
): () => void {
  snapshotProvider = provider;
  return () => {
    if (snapshotProvider === provider) {
      snapshotProvider = null;
    }
  };
}

export function getCloudLogStatus(): CloudLogStreamStatus {
  return {
    enabled: typeof window !== 'undefined',
    sessionId: SESSION_ID,
    clientId: CLIENT_ID,
    queuedCount: pendingQueue.length,
    sentCount,
    droppedCount,
    failedBatches,
    lastSentAt,
    lastError,
    inFlight: Boolean(inFlightFlush),
  };
}

export function getDebugSessionId(): string {
  return SESSION_ID;
}

async function collectEnvironmentDiagnostics(): Promise<Record<string, unknown>> {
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

  return {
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
  };
}

export async function streamDiagnosticSnapshot(
  trigger: string,
  extra?: Record<string, unknown>
): Promise<boolean> {
  if (!snapshotProvider) {
    debugLog('info', 'diagnostic_snapshot', `Diagnostic snapshot (${trigger})`, {
      trigger,
      ...extra,
      note: 'No snapshot provider registered yet',
    });
    return flushDebugLogsNow(false);
  }

  try {
    const [context, environment] = await Promise.all([
      Promise.resolve(snapshotProvider()),
      collectEnvironmentDiagnostics(),
    ]);
    const allEntries = getDebugLogEntries();
    const errorCount = allEntries.filter((e) => e.level === 'error').length;
    const warningCount = allEntries.filter((e) => e.level === 'warn').length;

    debugLog('info', 'diagnostic_snapshot', `Diagnostic snapshot (${trigger})`, {
      trigger,
      ...(extra || {}),
      appVersion: context.appVersion,
      environment,
      firebaseConfigSummary: context.firebaseConfigSummary,
      authState: context.authState,
      syncState: context.syncState,
      uiState: context.uiState,
      summary: {
        totalEvents: allEntries.length,
        errorCount,
        warningCount,
      },
      farmState: context.farmState,
      globalSettings: context.globalSettings,
    });

    return flushDebugLogsNow(false);
  } catch (err) {
    debugLog('warn', 'diagnostic_snapshot', `Failed to collect diagnostic snapshot (${trigger})`, {
      trigger,
      error: err instanceof Error ? err.message : String(err),
    });
    return flushDebugLogsNow(false);
  }
}

function maybeTriggerAutoErrorSnapshot(category: string, message: string) {
  if (!snapshotProvider) return;
  if (category === 'diagnostic_snapshot') return;
  const now = Date.now();
  if (autoSnapshotPending || now - lastAutoSnapshotAt < AUTO_SNAPSHOT_COOLDOWN_MS) return;

  autoSnapshotPending = true;
  lastAutoSnapshotAt = now;
  window.setTimeout(() => {
    void streamDiagnosticSnapshot('auto_on_error', {
      errorCategory: category,
      errorMessage: message.slice(0, 400),
    }).finally(() => {
      autoSnapshotPending = false;
    });
  }, 50);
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
    message: String(message).slice(0, 1200),
    context: { ...ambientContext },
    ...(data !== undefined ? { data: safeSerialize(data) } : {}),
  };
  entries.push(entry);
  if (entries.length > MAX_ENTRIES) {
    entries.splice(0, entries.length - MAX_ENTRIES);
  }

  enqueueForCloudLogging(entry);
  notifyListeners();

  if (level === 'error' && typeof window !== 'undefined') {
    maybeTriggerAutoErrorSnapshot(category, entry.message);
  }
}

export function installDebugHooks(): void {
  if (installedGlobalHooks || typeof window === 'undefined') return;
  installedGlobalHooks = true;

  const origDebug = console.debug.bind(console);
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

  console.debug = (...args: unknown[]) => {
    captureConsole('debug', args);
    origDebug(...args);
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
    void flushDebugLogsNow(false);
  });

  window.addEventListener('offline', () => {
    debugLog('warn', 'network', 'Browser went offline');
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void flushDebugLogsNow(true);
    }
  });

  window.addEventListener('pagehide', () => {
    void flushDebugLogsNow(true);
  });

  debugLog('info', 'boot', 'Debug logger initialized with Cloud Logging streaming', {
    sessionId: SESSION_ID,
    clientId: CLIENT_ID,
    href: window.location.href,
    userAgent: navigator.userAgent,
    online: navigator.onLine,
  });

  // Stream full environment & service worker diagnostic profile shortly after boot
  window.setTimeout(() => {
    void collectEnvironmentDiagnostics().then((env) => {
      debugLog('info', 'environment', 'Client environment & PWA profile', env);
    });
  }, 1500);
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
  debugLog('info', 'debug', 'Local debug log view cleared by user');
}

export async function buildDebugReport(context: DebugSnapshotContext): Promise<string> {
  const environment = await collectEnvironmentDiagnostics();
  const allEntries = getDebugLogEntries();
  const errorEntries = allEntries.filter((e) => e.level === 'error');
  const warnEntries = allEntries.filter((e) => e.level === 'warn');

  const report = {
    reportFormat: 'sunmeadow-farm-ai-debug-v2',
    generatedAt: new Date().toISOString(),
    sessionId: SESSION_ID,
    clientId: CLIENT_ID,
    appVersion: context.appVersion,
    cloudLogging: getCloudLogStatus(),
    aiPromptHint:
      "Diagnostic bundle exported from Mimi's Farm PWA. All logs and diagnostic snapshots are also streamed to Google Cloud Logging for sunmeadow-farm under sessionId.",
    environment,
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
  const filename = `mimis-farm-debug-${stamp}.json`;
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

