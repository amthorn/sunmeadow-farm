import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');

function resolveProjectId() {
  if (process.env.GOOGLE_CLOUD_PROJECT) return process.env.GOOGLE_CLOUD_PROJECT;
  if (process.env.GCLOUD_PROJECT) return process.env.GCLOUD_PROJECT;
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed.projectId === 'string' && parsed.projectId) {
      return parsed.projectId;
    }
  } catch {
    // ignore missing config file
  }
  return '';
}

const PROJECT_ID = resolveProjectId();
const SERVICE_NAME = process.env.K_SERVICE || 'sunmeadow-farm';
const REVISION_NAME = process.env.K_REVISION || 'local';

const MAX_BATCH_ENTRIES = 60;
const MAX_LINE_BYTES = 120 * 1024; // Well under Cloud Logging's 256 KB per-entry limit
const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 120;
const MAX_ENTRIES_PER_WINDOW = 1200;
const SENSITIVE_KEY_RE =
  /token|secret|password|apikey|api_key|credential|authorization|cookie|idtoken|accesstoken/i;

const LEVEL_TO_SEVERITY = {
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARNING',
  warning: 'WARNING',
  error: 'ERROR',
  critical: 'CRITICAL',
};

// Lightweight per-IP sliding window rate limiter for client log ingestion
const rateBuckets = new Map();
let lastBucketPrune = Date.now();

function checkRateLimit(ip, entryCount) {
  const now = Date.now();
  if (now - lastBucketPrune > RATE_WINDOW_MS) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (now - bucket.windowStart > RATE_WINDOW_MS * 2) {
        rateBuckets.delete(key);
      }
    }
    lastBucketPrune = now;
  }

  let bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.windowStart >= RATE_WINDOW_MS) {
    bucket = { windowStart: now, requests: 0, entries: 0 };
    rateBuckets.set(ip, bucket);
  }

  if (
    bucket.requests + 1 > MAX_REQUESTS_PER_WINDOW ||
    bucket.entries + entryCount > MAX_ENTRIES_PER_WINDOW
  ) {
    return false;
  }

  bucket.requests += 1;
  bucket.entries += entryCount;
  return true;
}

function sanitizeLabel(value, maxLen = 64, fallback = 'unknown') {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.trim().slice(0, maxLen);
  return cleaned || fallback;
}

function sanitizeValue(value, depth = 0) {
  if (value === null || value === undefined) return value;
  if (typeof value === 'boolean' || typeof value === 'number') {
    return Number.isFinite(value) || typeof value === 'boolean' ? value : String(value);
  }
  if (typeof value === 'string') {
    return value.length > 4000 ? `${value.slice(0, 4000)}…[truncated]` : value;
  }
  if (depth >= 8) return '[MaxDepth]';
  if (Array.isArray(value)) {
    const sliced = value.slice(0, 100).map((item) => sanitizeValue(item, depth + 1));
    if (value.length > 100) {
      sliced.push(`[+${value.length - 100} more items]`);
    }
    return sliced;
  }
  if (typeof value === 'object') {
    const out = {};
    const keys = Object.keys(value).slice(0, 80);
    for (const k of keys) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeValue(value[k], depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

function extractCloudTrace(req) {
  if (!PROJECT_ID) return undefined;
  const header = req.get('x-cloud-trace-context');
  if (!header || typeof header !== 'string') return undefined;
  const traceId = header.split('/')[0]?.trim();
  if (!traceId || !/^[a-fA-F0-9]{16,64}$/.test(traceId)) return undefined;
  return `projects/${PROJECT_ID}/traces/${traceId}`;
}

function isAllowedOrigin(req) {
  const origin = req.get('origin');
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    const reqHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
    if (reqHost && originUrl.host === reqHost) return true;
    const hostname = originUrl.hostname.toLowerCase();
    if (hostname === 'localhost' || hostname === '127.0.0.1') return true;
    if (hostname.endsWith('.run.app') || hostname.endsWith('.cloud.run')) return true;
    return false;
  } catch {
    return false;
  }
}

function emitCloudLog(record) {
  let line = JSON.stringify(record);
  if (Buffer.byteLength(line, 'utf8') > MAX_LINE_BYTES) {
    const trimmed = {
      ...record,
      data: {
        _truncated: true,
        _originalBytes: Buffer.byteLength(line, 'utf8'),
        preview:
          typeof record.data === 'string'
            ? record.data.slice(0, 4000)
            : JSON.stringify(record.data ?? null).slice(0, 4000),
      },
    };
    line = JSON.stringify(trimmed);
  }

  const stream =
    record.severity === 'ERROR' || record.severity === 'CRITICAL'
      ? process.stderr
      : process.stdout;
  stream.write(`${line}\n`);
}

function logServerEvent(severity, category, message, data) {
  emitCloudLog({
    severity,
    message: `[server:${category}] ${message}`,
    'logging.googleapis.com/labels': {
      app: 'sunmeadow-farm',
      log_source: 'server',
      category: sanitizeLabel(category, 64, 'server'),
      service: sanitizeLabel(SERVICE_NAME, 64, 'sunmeadow-farm'),
      revision: sanitizeLabel(REVISION_NAME, 64, 'local'),
    },
    logSource: 'server',
    category,
    service: SERVICE_NAME,
    revision: REVISION_NAME,
    receivedAt: new Date().toISOString(),
    ...(data !== undefined ? { data: sanitizeValue(data) } : {}),
  });
}

const app = express();
const port = Number(process.env.PORT || 8080);
const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

app.set('trust proxy', true);
app.disable('x-powered-by');

app.get(['/api/health', '/healthz'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ status: 'ok', app: 'sunmeadow-farm', cloudLogging: true });
});

app.post(
  '/api/logs',
  express.json({ limit: '512kb', type: ['application/json', 'application/*+json'] }),
  express.text({ limit: '512kb', type: 'text/plain' }),
  (req, res) => {
    res.setHeader('Cache-Control', 'no-store');

    if (!isAllowedOrigin(req)) {
      return res.status(403).json({ ok: false, error: 'origin_not_allowed' });
    }

    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ ok: false, error: 'invalid_json' });
      }
    }

    if (!body || typeof body !== 'object') {
      return res.status(400).json({ ok: false, error: 'invalid_payload' });
    }

    const rawEntries = Array.isArray(body.entries)
      ? body.entries
      : body.entry && typeof body.entry === 'object'
      ? [body.entry]
      : null;

    if (!rawEntries || rawEntries.length === 0) {
      return res.status(400).json({ ok: false, error: 'missing_entries' });
    }

    const entriesToProcess = rawEntries.slice(0, MAX_BATCH_ENTRIES);
    const dropped = Math.max(0, rawEntries.length - entriesToProcess.length);

    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp, entriesToProcess.length)) {
      return res.status(429).json({ ok: false, error: 'rate_limited' });
    }

    const batchSessionId =
      typeof body.sessionId === 'string' ? body.sessionId.slice(0, 64) : 'unknown';
    const batchClientId =
      typeof body.clientId === 'string' ? body.clientId.slice(0, 64) : 'unknown';
    const batchAppVersion =
      typeof body.appVersion === 'string' ? body.appVersion.slice(0, 64) : 'unknown';
    const batchBuildHash =
      typeof body.buildHash === 'string' ? body.buildHash.slice(0, 32) : 'unknown';
    const batchContext =
      body.context && typeof body.context === 'object' ? sanitizeValue(body.context) : undefined;
    const trace = extractCloudTrace(req);
    const userAgent = (req.get('user-agent') || '').slice(0, 300);
    const receivedAt = new Date().toISOString();

    let accepted = 0;

    for (const rawEntry of entriesToProcess) {
      if (!rawEntry || typeof rawEntry !== 'object') continue;

      const rawLevel =
        typeof rawEntry.level === 'string' ? rawEntry.level.toLowerCase() : 'info';
      const severity = LEVEL_TO_SEVERITY[rawLevel] || 'INFO';
      const category = sanitizeLabel(rawEntry.category, 64, 'general');
      const rawMessage =
        typeof rawEntry.message === 'string'
          ? rawEntry.message.slice(0, 1500)
          : String(rawEntry.message ?? '').slice(0, 1500);

      const entryContext =
        rawEntry.context && typeof rawEntry.context === 'object'
          ? sanitizeValue(rawEntry.context)
          : batchContext;

      const uid =
        (typeof rawEntry.uid === 'string' && rawEntry.uid) ||
        (entryContext && typeof entryContext.uid === 'string' && entryContext.uid) ||
        'anonymous';

      const sessionId = sanitizeLabel(rawEntry.sessionId || batchSessionId, 64, 'unknown');
      const clientId = sanitizeLabel(rawEntry.clientId || batchClientId, 64, 'unknown');
      const buildHash = sanitizeLabel(rawEntry.buildHash || batchBuildHash, 32, 'unknown');
      const appVersion =
        typeof rawEntry.appVersion === 'string'
          ? rawEntry.appVersion.slice(0, 64)
          : batchAppVersion;

      const cloudRecord = {
        severity,
        message: `[client:${category}] ${rawMessage}`,
        'logging.googleapis.com/labels': {
          app: 'sunmeadow-farm',
          log_source: 'client',
          category,
          session_id: sessionId,
          client_id: clientId,
          build_hash: buildHash,
          uid: sanitizeLabel(uid, 128, 'anonymous'),
        },
        ...(trace ? { 'logging.googleapis.com/trace': trace } : {}),
        logSource: 'client',
        category,
        level: rawLevel,
        clientMessage: rawMessage,
        seq: typeof rawEntry.seq === 'number' ? rawEntry.seq : undefined,
        elapsedMs: typeof rawEntry.elapsedMs === 'number' ? rawEntry.elapsedMs : undefined,
        clientTimestamp:
          typeof rawEntry.ts === 'string' ? rawEntry.ts.slice(0, 64) : undefined,
        receivedAt,
        sessionId,
        clientId,
        appVersion,
        buildHash,
        uid: sanitizeLabel(uid, 128, 'anonymous'),
        ...(entryContext ? { context: entryContext } : {}),
        ...(rawEntry.data !== undefined ? { data: sanitizeValue(rawEntry.data) } : {}),
        httpMeta: {
          userAgent,
        },
      };

      emitCloudLog(cloudRecord);
      accepted += 1;
    }

    return res.status(202).json({ ok: true, accepted, dropped });
  }
);

app.get('/sw.js', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.sendFile(path.join(distDir, 'sw.js'));
});

app.get('/manifest.webmanifest', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
  res.sendFile(path.join(distDir, 'manifest.webmanifest'));
});

app.use(
  express.static(distDir, {
    maxAge: '1d',
    setHeaders(res, filePath) {
      if (filePath.endsWith('index.html')) {
        res.setHeader('Cache-Control', 'no-cache');
      }
    },
  })
);

app.get('*', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(path.join(distDir, 'index.html'));
});

app.use((err, req, res, _next) => {
  logServerEvent('ERROR', 'express', err?.message || 'Unhandled Express error', {
    method: req.method,
    path: req.path,
    status: err?.status || err?.statusCode || 500,
    type: err?.type,
    stack: typeof err?.stack === 'string' ? err.stack.split('\n').slice(0, 8) : undefined,
  });
  if (res.headersSent) return;
  const status = typeof err?.status === 'number' ? err.status : 500;
  res.status(status).json({ ok: false, error: status === 413 ? 'payload_too_large' : 'server_error' });
});

process.on('uncaughtException', (err) => {
  logServerEvent('CRITICAL', 'process', `Uncaught exception: ${err?.message || err}`, {
    stack: err?.stack?.split('\n').slice(0, 10),
  });
});

process.on('unhandledRejection', (reason) => {
  logServerEvent('ERROR', 'process', 'Unhandled promise rejection', {
    reason: reason instanceof Error ? { name: reason.name, message: reason.message, stack: reason.stack?.split('\n').slice(0, 8) } : String(reason),
  });
});

app.listen(port, host, () => {
  logServerEvent('INFO', 'startup', `Sunmeadow Farm running at http://${host}:${port}`, {
    host,
    port,
    projectId: PROJECT_ID || null,
    nodeVersion: process.version,
  });
});

