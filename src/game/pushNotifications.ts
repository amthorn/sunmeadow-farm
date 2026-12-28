import { User } from 'firebase/auth';
import { getCropGrowthState, getEffectiveSeedById } from './catalog';
import { getVillagePerkBonuses } from './townOrders';
import { GlobalGameSettings, PlayerFarm } from './types';

export interface HarvestWave {
  at: number;
  cropName: string;
  farmName: string;
  count: number;
}

export interface PushEnvironmentStatus {
  supported: boolean;
  needsIosHomeScreen: boolean;
  permission: NotificationPermission | 'unsupported';
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function getPushEnvironmentStatus(): PushEnvironmentStatus {
  if (typeof window === 'undefined') {
    return { supported: false, needsIosHomeScreen: false, permission: 'unsupported' };
  }

  const ua = window.navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);

  const hasApis =
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  if (!hasApis) {
    return {
      supported: false,
      needsIosHomeScreen: isIos && !isStandalone,
      permission: 'Notification' in window ? Notification.permission : 'unsupported',
    };
  }

  return {
    supported: true,
    needsIosHomeScreen: false,
    permission: Notification.permission,
  };
}

/**
 * Computes up to 6 upcoming crop maturity waves across all owned farms,
 * grouping crops finishing within 60 seconds of each other so players receive
 * one calm, grouped alert instead of a flood of notifications.
 */
export function computeUpcomingHarvestWaves(
  farm: PlayerFarm,
  settings: GlobalGameSettings,
  now = Date.now()
): HarvestWave[] {
  const perks = getVillagePerkBonuses(farm);
  const rawMaturing: { at: number; cropName: string; farmName: string }[] = [];

  for (const plot of farm.farmPlots || []) {
    for (const crop of plot.plantedCrops || []) {
      const state = getCropGrowthState(crop, settings, now, perks.extraWitherMs);
      if (!state.isMature && !state.isWithered && state.maturedAt > now) {
        const seed = getEffectiveSeedById(crop.seedId, settings);
        rawMaturing.push({
          at: Math.ceil(state.maturedAt),
          cropName: seed?.name || 'Crop',
          farmName: plot.name || "Mimi's Farm",
        });
      }
    }
  }

  if (rawMaturing.length === 0) return [];
  rawMaturing.sort((a, b) => a.at - b.at);

  // Merge crops finishing within 60 seconds into a single wave
  const WINDOW_MS = 60_000;
  const waves: HarvestWave[] = [];
  for (const item of rawMaturing) {
    const last = waves[waves.length - 1];
    if (last && item.at - last.at <= WINDOW_MS) {
      last.at = Math.max(last.at, item.at);
      last.count += 1;
      if (last.cropName !== item.cropName) {
        last.cropName = 'crops';
      }
      if (last.farmName !== item.farmName) {
        last.farmName = "Mimi's Farm";
      }
    } else {
      if (waves.length >= 6) break;
      waves.push({
        at: item.at,
        cropName: item.cropName,
        farmName: item.farmName,
        count: 1,
      });
    }
  }

  return waves;
}

export async function getActivePushSubscription(): Promise<PushSubscription | null> {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  } catch {
    return null;
  }
}

export async function subscribeToHarvestPush(
  user: User,
  waves: HarvestWave[]
): Promise<{
  ok: boolean;
  message: string;
  deviceCount?: number;
}> {
  const env = getPushEnvironmentStatus();
  if (!env.supported) {
    return {
      ok: false,
      message: env.needsIosHomeScreen
        ? 'On iPhone/iPad, tap Share → Add to Home Screen first, then open the app from your Home Screen to turn on push alerts.'
        : 'Push notifications are not supported in this browser.',
    };
  }

  const permission =
    Notification.permission === 'granted'
      ? 'granted'
      : await Notification.requestPermission();

  if (permission !== 'granted') {
    return {
      ok: false,
      message:
        permission === 'denied'
          ? 'Notifications are blocked in your browser settings. Allow notifications for Mimi’s Farm and try again.'
          : 'Notification permission was not granted.',
    };
  }

  try {
    const vapidRes = await fetch('/api/push/vapid-public-key', { cache: 'no-store' });
    const vapidJson = (await vapidRes.json()) as { ok?: boolean; publicKey?: string };
    if (!vapidRes.ok || !vapidJson.ok || !vapidJson.publicKey) {
      return { ok: false, message: 'Push notification service is starting up — please try again in a moment.' };
    }

    const reg = await navigator.serviceWorker.ready;
    let subscription = await reg.pushManager.getSubscription();
    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidJson.publicKey) as BufferSource,
      });
    }

    const idToken = await user.getIdToken();
    const res = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        subscription: subscription.toJSON(),
        waves,
      }),
    });
    const data = (await res.json()) as { ok?: boolean; deviceCount?: number; error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, message: 'Could not save your push subscription. Please try again.' };
    }

    return {
      ok: true,
      deviceCount: data.deviceCount || 1,
      message: 'Crop Harvest Alerts turned on! You will be notified when crops are ripe.',
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Could not enable notifications: ${err.message}`
          : 'Could not enable notifications right now.',
    };
  }
}

export async function unsubscribeFromHarvestPush(
  user: User | null
): Promise<{ ok: boolean; message: string }> {
  try {
    const existing = await getActivePushSubscription();
    const endpoint = existing?.endpoint || '';
    if (existing) {
      await existing.unsubscribe();
    }
    if (user) {
      const idToken = await user.getIdToken();
      await fetch('/api/push/subscribe', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(endpoint ? { endpoint } : {}),
      });
    }
    return { ok: true, message: 'Crop Harvest Alerts turned off for this device.' };
  } catch {
    return { ok: false, message: 'Could not turn off notifications right now.' };
  }
}

export async function syncHarvestPushSchedule(
  user: User,
  waves: HarvestWave[],
  notifiedThroughAt = 0
): Promise<void> {
  try {
    const idToken = await user.getIdToken();
    await fetch('/api/push/schedule', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ waves, notifiedThroughAt }),
    });
  } catch {
    // Non-fatal background sync
  }
}

export async function sendTestPushNotification(
  user: User
): Promise<{ ok: boolean; message: string }> {
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/push/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
    });
    const data = (await res.json()) as { ok?: boolean; sent?: number; error?: string };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        message: 'Could not send test notification — try turning alerts off and back on.',
      };
    }
    return { ok: true, message: 'Test push notification sent!' };
  } catch {
    return { ok: false, message: 'Network error while sending test notification.' };
  }
}

export async function showLocalHarvestNotification(wave: HarvestWave): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const title =
    wave.farmName && wave.farmName !== "Mimi's Farm"
      ? `Harvest Ready on ${wave.farmName}!`
      : "Harvest Ready on Mimi's Farm!";
  const body =
    wave.count === 1
      ? `Your ${wave.cropName} is ripe and ready to harvest.`
      : wave.cropName === 'crops'
      ? `${wave.count} crops are ripe and ready to pick!`
      : `${wave.count} ${wave.cropName} crops are ripe and ready to harvest!`;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(title, {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: 'mimis-farm-harvest',
        data: { url: '/' },
      });
      return true;
    }
    new Notification(title, {
      body,
      icon: '/icon-192.png',
      tag: 'mimis-farm-harvest',
    });
    return true;
  } catch {
    return false;
  }
}
