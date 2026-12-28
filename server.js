import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { OAuth2Client } from 'google-auth-library';
import * as webPush from 'web-push';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.join(__dirname, 'dist');

function readFirebaseAppletConfig() {
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8');
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

const APPLET_CONFIG = readFirebaseAppletConfig();

function resolveProjectId() {
  if (process.env.GOOGLE_CLOUD_PROJECT) return process.env.GOOGLE_CLOUD_PROJECT;
  if (process.env.GCLOUD_PROJECT) return process.env.GCLOUD_PROJECT;
  if (typeof APPLET_CONFIG.projectId === 'string' && APPLET_CONFIG.projectId) {
    return APPLET_CONFIG.projectId;
  }
  return '';
}

const PROJECT_ID = resolveProjectId();
const FIRESTORE_DB_ID =
  process.env.FIRESTORE_DATABASE_ID ||
  (typeof APPLET_CONFIG.firestoreDatabaseId === 'string' && APPLET_CONFIG.firestoreDatabaseId) ||
  'sunmeadow-farm-db';
const SERVICE_NAME = process.env.K_SERVICE || 'sunmeadow-farm';
const REVISION_NAME = process.env.K_REVISION || 'local';
const SCHEDULER_SA_EMAIL =
  process.env.PUSH_SCHEDULER_SA_EMAIL || '240486710931-compute@developer.gserviceaccount.com';
const PUSH_DISPATCH_AUDIENCES = [
  'https://sunmeadow-farm-pwri3pjg5a-ue.a.run.app/api/push/dispatch',
  'https://mimis-farm.cloud.run/api/push/dispatch',
];
const oidcClient = new OAuth2Client();

let cachedAdminApp = null;
let cachedAdminDb = null;
let cachedAdminAuth = null;
let cachedVapidConfig = null;

function getAdminHandles() {
  if (!cachedAdminApp) {
    cachedAdminApp =
      getApps().length > 0
        ? getApps()[0]
        : initializeApp(PROJECT_ID ? { projectId: PROJECT_ID } : undefined);
    cachedAdminDb = getFirestore(cachedAdminApp, FIRESTORE_DB_ID);
    cachedAdminAuth = getAuth(cachedAdminApp);
  }
  return { adminDb: cachedAdminDb, adminAuth: cachedAdminAuth };
}

async function getOrCreateVapidConfig() {
  if (cachedVapidConfig) return cachedVapidConfig;
  const { adminDb } = getAdminHandles();
  const docRef = adminDb.collection('systemConfig').doc('webPush');
  const snap = await docRef.get();
  if (snap.exists) {
    const data = snap.data();
    if (data?.publicKey && data?.privateKey) {
      const subject = data.subject || 'mailto:notifications@mimis-farm.cloud.run';
      webPush.setVapidDetails(subject, data.publicKey, data.privateKey);
      cachedVapidConfig = { publicKey: data.publicKey, privateKey: data.privateKey, subject };
      return cachedVapidConfig;
    }
  }

  const keys = webPush.generateVAPIDKeys();
  const subject = 'mailto:notifications@mimis-farm.cloud.run';
  try {
    await docRef.create({
      publicKey: keys.publicKey,
      privateKey: keys.privateKey,
      subject,
      createdAt: Date.now(),
    });
    webPush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
    cachedVapidConfig = { publicKey: keys.publicKey, privateKey: keys.privateKey, subject };
    return cachedVapidConfig;
  } catch {
    // Handle concurrent cold-start creation race cleanly
    const retrySnap = await docRef.get();
    const retryData = retrySnap.data();
    if (retryData?.publicKey && retryData?.privateKey) {
      const retrySubject = retryData.subject || subject;
      webPush.setVapidDetails(retrySubject, retryData.publicKey, retryData.privateKey);
      cachedVapidConfig = {
        publicKey: retryData.publicKey,
        privateKey: retryData.privateKey,
        subject: retrySubject,
      };
      return cachedVapidConfig;
    }
    throw new Error('Could not initialize VAPID keys');
  }
}

async function verifyFirebaseUser(req) {
  const authHeader = req.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  try {
    const { adminAuth } = getAdminHandles();
    const decoded = await adminAuth.verifyIdToken(token);
    return { uid: decoded.uid, email: decoded.email || '' };
  } catch {
    return null;
  }
}

async function verifySchedulerOidc(req) {
  const authHeader = req.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return false;
  try {
    const ticket = await oidcClient.verifyIdToken({
      idToken,
      audience: PUSH_DISPATCH_AUDIENCES,
    });
    const payload = ticket.getPayload();
    if (!payload) return false;
    return (
      payload.email_verified === true &&
      typeof payload.email === 'string' &&
      payload.email.toLowerCase() === SCHEDULER_SA_EMAIL.toLowerCase()
    );
  } catch (err) {
    logServerEvent('WARNING', 'push', 'OIDC verification failed on /api/push/dispatch', {
      error: err instanceof Error ? err.message : String(err),
    });
    return false;
  }
}

function hashEndpoint(endpoint) {
  return crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 24);
}

function sanitizeSubscriptionInput(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const endpoint = typeof raw.endpoint === 'string' ? raw.endpoint.trim() : '';
  if (!endpoint.startsWith('https://') || endpoint.length > 1000) return null;
  const p256dh = typeof raw.keys?.p256dh === 'string' ? raw.keys.p256dh.trim() : '';
  const auth = typeof raw.keys?.auth === 'string' ? raw.keys.auth.trim() : '';
  if (!p256dh || !auth || p256dh.length > 300 || auth.length > 300) return null;
  return { endpoint, keys: { p256dh, auth } };
}

function sanitizeHarvestWaves(rawWaves) {
  if (!Array.isArray(rawWaves)) return [];
  const now = Date.now();
  const maxFuture = now + 10 * 24 * 60 * 60 * 1000;
  return rawWaves
    .filter((w) => w && typeof w === 'object')
    .map((w) => ({
      at: Math.trunc(Number(w.at) || 0),
      cropName: typeof w.cropName === 'string' ? w.cropName.trim().slice(0, 60) : 'Crops',
      farmName: typeof w.farmName === 'string' ? w.farmName.trim().slice(0, 60) : "Mimi's Farm",
      count: Math.max(1, Math.min(640, Math.trunc(Number(w.count) || 1))),
    }))
    .filter((w) => w.at > now - 60_000 && w.at <= maxFuture)
    .sort((a, b) => a.at - b.at)
    .slice(0, 6);
}

function buildHarvestPushPayload(dueWaves) {
  let totalCount = 0;
  const farms = new Set();
  const crops = new Set();
  for (const w of dueWaves) {
    totalCount += w.count;
    if (w.farmName) farms.add(w.farmName);
    if (w.cropName) crops.add(w.cropName);
  }
  const first = dueWaves[0];
  let title = "Harvest Ready on Mimi's Farm!";
  let body = `${totalCount} ${totalCount === 1 ? 'crop is' : 'crops are'} ripe and ready to harvest!`;

  if (farms.size === 1 && crops.size === 1 && first) {
    title = `Harvest Ready on ${first.farmName}!`;
    body =
      totalCount === 1
        ? `Your ${first.cropName} is ripe and ready to harvest.`
        : `${totalCount} ${first.cropName} crops are ripe and ready to harvest!`;
  } else if (farms.size === 1 && first) {
    title = `Harvest Ready on ${first.farmName}!`;
    body = `${totalCount} crops are ripe and ready to pick!`;
  } else if (farms.size > 1) {
    body = `${totalCount} crops are ripe across ${farms.size} farms — come collect your coins!`;
  }

  return JSON.stringify({
    title,
    body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: 'mimis-farm-harvest',
    url: '/',
  });
}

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

const pushJsonParser = express.json({ limit: '64kb' });

app.get('/api/push/vapid-public-key', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const cfg = await getOrCreateVapidConfig();
    return res.status(200).json({ ok: true, publicKey: cfg.publicKey });
  } catch (err) {
    logServerEvent('ERROR', 'push', 'Failed to fetch VAPID public key', {
      error: err instanceof Error ? err.message : String(err),
    });
    return res.status(503).json({ ok: false, error: 'push_unavailable' });
  }
});

app.get('/api/push/status', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedOrigin(req)) return res.status(403).json({ ok: false, error: 'origin_not_allowed' });
  const authUser = await verifyFirebaseUser(req);
  if (!authUser) return res.status(401).json({ ok: false, error: 'unauthorized' });

  try {
    const { adminDb } = getAdminHandles();
    const snap = await adminDb.collection('pushSubscriptions').doc(authUser.uid).get();
    if (!snap.exists) {
      return res.status(200).json({ ok: true, enabled: false, deviceCount: 0, pendingNotifyAt: 0 });
    }
    const data = snap.data() || {};
    const subs = data.subscriptions && typeof data.subscriptions === 'object' ? data.subscriptions : {};
    const deviceCount = Object.keys(subs).length;
    return res.status(200).json({
      ok: true,
      enabled: Boolean(data.enabled && deviceCount > 0),
      deviceCount,
      pendingNotifyAt: Number(data.pendingNotifyAt) || 0,
    });
  } catch (err) {
    logServerEvent('ERROR', 'push', 'Failed to read push status', {
      uid: authUser.uid,
      error: err instanceof Error ? err.message : String(err),
    });
    return res.status(500).json({ ok: false, error: 'status_failed' });
  }
});

app.post('/api/push/subscribe', pushJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedOrigin(req)) return res.status(403).json({ ok: false, error: 'origin_not_allowed' });
  const authUser = await verifyFirebaseUser(req);
  if (!authUser) return res.status(401).json({ ok: false, error: 'unauthorized' });

  const sub = sanitizeSubscriptionInput(req.body?.subscription);
  if (!sub) return res.status(400).json({ ok: false, error: 'invalid_subscription' });

  try {
    await getOrCreateVapidConfig();
    const { adminDb } = getAdminHandles();
    const docRef = adminDb.collection('pushSubscriptions').doc(authUser.uid);
    const snap = await docRef.get();
    const existing = snap.exists ? snap.data() || {} : {};
    const existingSubs =
      existing.subscriptions && typeof existing.subscriptions === 'object'
        ? { ...existing.subscriptions }
        : {};

    const subId = hashEndpoint(sub.endpoint);
    const now = Date.now();
    existingSubs[subId] = {
      endpoint: sub.endpoint,
      keys: sub.keys,
      userAgent: (req.get('user-agent') || '').slice(0, 180),
      updatedAt: now,
    };

    // Keep at most 5 devices per user (drop oldest)
    const entries = Object.entries(existingSubs).sort(
      (a, b) => (Number(b[1]?.updatedAt) || 0) - (Number(a[1]?.updatedAt) || 0)
    );
    const trimmedSubs = Object.fromEntries(entries.slice(0, 5));

    const waves = sanitizeHarvestWaves(req.body?.waves);
    const lastNotifiedWaveAt = Number(existing.lastNotifiedWaveAt) || 0;
    const futureWaves = waves.filter((w) => w.at > lastNotifiedWaveAt);
    const pendingNotifyAt = futureWaves.length > 0 ? futureWaves[0].at : 0;

    await docRef.set(
      {
        uid: authUser.uid,
        enabled: true,
        subscriptions: trimmedSubs,
        upcomingWaves: futureWaves,
        pendingNotifyAt,
        lastNotifiedWaveAt,
        updatedAt: now,
      },
      { merge: true }
    );

    logServerEvent('INFO', 'push', 'Registered Web Push subscription', {
      uid: authUser.uid,
      deviceCount: Object.keys(trimmedSubs).length,
      pendingNotifyAt,
    });

    return res.status(200).json({
      ok: true,
      enabled: true,
      deviceCount: Object.keys(trimmedSubs).length,
      pendingNotifyAt,
    });
  } catch (err) {
    logServerEvent('ERROR', 'push', 'Failed to save Web Push subscription', {
      uid: authUser.uid,
      error: err instanceof Error ? err.message : String(err),
    });
    return res.status(500).json({ ok: false, error: 'subscribe_failed' });
  }
});

app.post('/api/push/schedule', pushJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedOrigin(req)) return res.status(403).json({ ok: false, error: 'origin_not_allowed' });
  const authUser = await verifyFirebaseUser(req);
  if (!authUser) return res.status(401).json({ ok: false, error: 'unauthorized' });

  try {
    const { adminDb } = getAdminHandles();
    const docRef = adminDb.collection('pushSubscriptions').doc(authUser.uid);
    const snap = await docRef.get();
    if (!snap.exists) {
      return res.status(200).json({ ok: true, scheduled: false, pendingNotifyAt: 0 });
    }
    const existing = snap.data() || {};
    const subs =
      existing.subscriptions && typeof existing.subscriptions === 'object'
        ? existing.subscriptions
        : {};
    if (!existing.enabled || Object.keys(subs).length === 0) {
      return res.status(200).json({ ok: true, scheduled: false, pendingNotifyAt: 0 });
    }

    const waves = sanitizeHarvestWaves(req.body?.waves);
    const clientAlreadyNotifiedAt = Math.trunc(Number(req.body?.notifiedThroughAt) || 0);
    const lastNotifiedWaveAt = Math.max(
      Number(existing.lastNotifiedWaveAt) || 0,
      clientAlreadyNotifiedAt
    );
    const futureWaves = waves.filter((w) => w.at > lastNotifiedWaveAt);
    const pendingNotifyAt = futureWaves.length > 0 ? futureWaves[0].at : 0;

    await docRef.update({
      upcomingWaves: futureWaves,
      pendingNotifyAt,
      lastNotifiedWaveAt,
      updatedAt: Date.now(),
    });

    return res.status(200).json({
      ok: true,
      scheduled: pendingNotifyAt > 0,
      pendingNotifyAt,
    });
  } catch (err) {
    logServerEvent('ERROR', 'push', 'Failed to update harvest notification schedule', {
      uid: authUser.uid,
      error: err instanceof Error ? err.message : String(err),
    });
    return res.status(500).json({ ok: false, error: 'schedule_failed' });
  }
});

app.post('/api/push/test', pushJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedOrigin(req)) return res.status(403).json({ ok: false, error: 'origin_not_allowed' });
  const authUser = await verifyFirebaseUser(req);
  if (!authUser) return res.status(401).json({ ok: false, error: 'unauthorized' });

  try {
    await getOrCreateVapidConfig();
    const { adminDb } = getAdminHandles();
    const docRef = adminDb.collection('pushSubscriptions').doc(authUser.uid);
    const snap = await docRef.get();
    if (!snap.exists) {
      return res.status(404).json({ ok: false, error: 'no_subscription' });
    }
    const data = snap.data() || {};
    const subs =
      data.subscriptions && typeof data.subscriptions === 'object' ? { ...data.subscriptions } : {};
    const subEntries = Object.entries(subs);
    if (subEntries.length === 0) {
      return res.status(404).json({ ok: false, error: 'no_subscription' });
    }

    const payload = JSON.stringify({
      title: "Mimi's Farm Alerts Are On!",
      body: "You'll get a friendly notification right here whenever crops are ripe and ready to harvest.",
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: 'mimis-farm-test',
      url: '/',
    });

    let sent = 0;
    let failed = 0;
    let pruned = false;

    for (const [subId, entry] of subEntries) {
      if (!entry?.endpoint || !entry?.keys?.p256dh || !entry?.keys?.auth) {
        delete subs[subId];
        pruned = true;
        continue;
      }
      try {
        await webPush.sendNotification(
          { endpoint: entry.endpoint, keys: entry.keys },
          payload,
          { TTL: 300, urgency: 'high' }
        );
        sent += 1;
      } catch (err) {
        failed += 1;
        const statusCode = err?.statusCode;
        if (statusCode === 404 || statusCode === 410) {
          delete subs[subId];
          pruned = true;
        }
      }
    }

    if (pruned) {
      const remainingCount = Object.keys(subs).length;
      await docRef.update({
        subscriptions: subs,
        enabled: remainingCount > 0 ? Boolean(data.enabled) : false,
        pendingNotifyAt: remainingCount > 0 ? Number(data.pendingNotifyAt) || 0 : 0,
        updatedAt: Date.now(),
      });
    }

    return res.status(200).json({ ok: sent > 0, sent, failed });
  } catch (err) {
    logServerEvent('ERROR', 'push', 'Test push failed', {
      uid: authUser.uid,
      error: err instanceof Error ? err.message : String(err),
    });
    return res.status(500).json({ ok: false, error: 'test_push_failed' });
  }
});

app.delete('/api/push/subscribe', pushJsonParser, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAllowedOrigin(req)) return res.status(403).json({ ok: false, error: 'origin_not_allowed' });
  const authUser = await verifyFirebaseUser(req);
  if (!authUser) return res.status(401).json({ ok: false, error: 'unauthorized' });

  try {
    const { adminDb } = getAdminHandles();
    const docRef = adminDb.collection('pushSubscriptions').doc(authUser.uid);
    const snap = await docRef.get();
    if (!snap.exists) {
      return res.status(200).json({ ok: true, enabled: false, deviceCount: 0 });
    }
    const existing = snap.data() || {};
    const subs =
      existing.subscriptions && typeof existing.subscriptions === 'object'
        ? { ...existing.subscriptions }
        : {};
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';

    if (endpoint) {
      delete subs[hashEndpoint(endpoint)];
    } else {
      for (const key of Object.keys(subs)) delete subs[key];
    }

    const remainingCount = Object.keys(subs).length;
    await docRef.update({
      subscriptions: subs,
      enabled: remainingCount > 0,
      ...(remainingCount === 0 ? { pendingNotifyAt: 0, upcomingWaves: [] } : {}),
      updatedAt: Date.now(),
    });

    return res.status(200).json({
      ok: true,
      enabled: remainingCount > 0,
      deviceCount: remainingCount,
    });
  } catch (err) {
    logServerEvent('ERROR', 'push', 'Failed to unsubscribe device', {
      uid: authUser.uid,
      error: err instanceof Error ? err.message : String(err),
    });
    return res.status(500).json({ ok: false, error: 'unsubscribe_failed' });
  }
});

app.post('/api/push/dispatch', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const authorized = await verifySchedulerOidc(req);
  if (!authorized) {
    return res.status(401).json({ ok: false, error: 'unauthorized_scheduler' });
  }

  try {
    await getOrCreateVapidConfig();
    const { adminDb } = getAdminHandles();
    const now = Date.now();
    const dueSnap = await adminDb
      .collection('pushSubscriptions')
      .where('pendingNotifyAt', '>', 0)
      .where('pendingNotifyAt', '<=', now)
      .limit(200)
      .get();

    let usersNotified = 0;
    let messagesSent = 0;
    let pruned = 0;

    for (const docSnap of dueSnap.docs) {
      const data = docSnap.data() || {};
      const subs =
        data.subscriptions && typeof data.subscriptions === 'object'
          ? { ...data.subscriptions }
          : {};
      const subEntries = Object.entries(subs);
      const waves = Array.isArray(data.upcomingWaves) ? data.upcomingWaves : [];

      if (!data.enabled || subEntries.length === 0 || waves.length === 0) {
        await docSnap.ref.update({ pendingNotifyAt: 0, updatedAt: now });
        continue;
      }

      const dueWaves = waves.filter((w) => Number(w?.at) <= now);
      const futureWaves = waves.filter((w) => Number(w?.at) > now);
      const nextPending = futureWaves.length > 0 ? Number(futureWaves[0].at) || 0 : 0;

      if (dueWaves.length === 0) {
        await docSnap.ref.update({
          upcomingWaves: futureWaves,
          pendingNotifyAt: nextPending,
          updatedAt: now,
        });
        continue;
      }

      const payload = buildHarvestPushPayload(dueWaves);
      const maxDueAt = Math.max(...dueWaves.map((w) => Number(w.at) || now));
      let sentForUser = 0;

      for (const [subId, entry] of subEntries) {
        if (!entry?.endpoint || !entry?.keys?.p256dh || !entry?.keys?.auth) {
          delete subs[subId];
          pruned += 1;
          continue;
        }
        try {
          await webPush.sendNotification(
            { endpoint: entry.endpoint, keys: entry.keys },
            payload,
            { TTL: 3600, urgency: 'normal' }
          );
          sentForUser += 1;
          messagesSent += 1;
        } catch (err) {
          const statusCode = err?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            delete subs[subId];
            pruned += 1;
          } else {
            logServerEvent('WARNING', 'push', 'Web Push send error during dispatch', {
              uid: docSnap.id,
              statusCode: statusCode || null,
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }
      }

      if (sentForUser > 0) usersNotified += 1;
      const remainingDeviceCount = Object.keys(subs).length;

      await docSnap.ref.update({
        subscriptions: subs,
        enabled: remainingDeviceCount > 0 ? Boolean(data.enabled) : false,
        upcomingWaves: remainingDeviceCount > 0 ? futureWaves : [],
        pendingNotifyAt: remainingDeviceCount > 0 ? nextPending : 0,
        lastNotifiedWaveAt: Math.max(Number(data.lastNotifiedWaveAt) || 0, maxDueAt),
        lastNotifiedAt: now,
        updatedAt: now,
      });
    }

    if (dueSnap.size > 0) {
      logServerEvent('INFO', 'push', 'Dispatched scheduled harvest push notifications', {
        checked: dueSnap.size,
        usersNotified,
        messagesSent,
        pruned,
      });
    }

    return res.status(200).json({
      ok: true,
      checked: dueSnap.size,
      usersNotified,
      messagesSent,
      pruned,
    });
  } catch (err) {
    logServerEvent('ERROR', 'push', 'Push dispatch job failed', {
      error: err instanceof Error ? err.message : String(err),
    });
    return res.status(500).json({ ok: false, error: 'dispatch_failed' });
  }
});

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
  logServerEvent('INFO', 'startup', `Mimi's Farm running at http://${host}:${port}`, {
    host,
    port,
    projectId: PROJECT_ID || null,
    nodeVersion: process.version,
  });
});

