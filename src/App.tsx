import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  AlertTriangle,
  ClipboardList,
  Compass,
  Download,
  ExternalLink,
  Home,
  LogIn,
  Settings as SettingsIcon,
  Shield,
  ShoppingBag,
  Sparkles,
  Sprout,
  Trophy,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  buildFirestoreErrorInfo,
  db,
  getSafeFirebaseConfigSummary,
  getStandaloneBrowserUrl,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutAccount,
} from './firebase';
import {
  bumpAchievementStats,
  evaluateAllAchievements,
  getClaimableAchievements,
} from './game/achievements';
import {
  applyTownOrderDeliveries,
  DeliveryCredit,
  ensureTownOrders,
  generateTownOrder,
  getReadyTownOrdersCount,
  getVillagePerkBonuses,
  isOrderReadyToDeliver,
  MAX_ACTIVE_TOWN_ORDERS,
  skipTownOrderById,
  TOWN_NEIGHBORS_BY_ID,
  VILLAGE_PERKS,
} from './game/townOrders';
import {
  applyAdventureAction,
  applyHarvestSoilFatigue,
  areBarnsUnlocked,
  BARN_UNLOCK_FARM_COUNT,
  canBarnHouseAnimal,
  canPlaceCrop,
  checkBarnMasteryMilestones,
  checkEstateMilestones,
  checkSeedUnlockMilestones,
  CHEMICAL_CATALOG,
  computeAutoPlantPlacements,
  computeDailyRewardMoney,
  computeFarmNetWorth,
  createDefaultFarm,
  createDefaultGlobalSettings,
  createPlotFromEstate,
  ensureTodayAdventure,
  EXPANSION_TIERS,
  FARM_ESTATES,
  FEED_CATALOG,
  formatCurrency,
  getAnimalGrowthState,
  getBarnById,
  getCompostPlotInfo,
  getCropGrowthState,
  getDailyAdventureForDate,
  getEffectiveAnimalById,
  getEffectiveBarnCost,
  getEffectiveChemical,
  getEffectiveExpansionCost,
  getEffectiveFarmUnlockCost,
  getEffectiveFeed,
  getEffectiveSeedById,
  getFootprintSoilQuality,
  getLiveAnimalSellPayout,
  getLiveCropHarvestPayout,
  getMinBarnForTier,
  getOwnedBarnPlots,
  getTodayDateKey,
  hasAnyBarn,
  isChemicalUnlocked,
  isFeedUnlocked,
  isSeedUnlocked,
  MAX_FEEDS_PER_ANIMAL,
  MAX_TONICS_PER_CROP,
  normalizeFarmPlots,
  normalizeMastery,
  sanitizeFarmForFirestore,
  syncActivePlotToFarm,
} from './game/catalog';
import {
  computeUpcomingHarvestWaves,
  getActivePushSubscription,
  HarvestWave,
  sendTestPushNotification,
  showLocalHarvestNotification,
  subscribeToHarvestPush,
  syncHarvestPushSchedule,
  unsubscribeFromHarvestPush,
} from './game/pushNotifications';
import { playSound } from './game/sound';
import {
  ActiveTab,
  FarmTool,
  GameActionEvent,
  GlobalGameSettings,
  PlantedCrop,
  PlayerFarm,
  RaisedAnimal,
  ShopSubTab,
  UserAccount,
} from './game/types';
import {
  buildDebugReport,
  clearDebugLogs,
  debugLog,
  DebugSnapshotContext,
  registerDebugSnapshotProvider,
  setDebugContext,
  streamDiagnosticSnapshot,
  triggerDebugFileDownload,
} from './debug/debugLogger';
import { BarnYard } from './components/BarnYard';
import { FarmGrid } from './components/FarmGrid';
import { GameGuideModal } from './components/GameGuideModal';
import { GardenShop } from './components/GardenShop';
import { DailyAdventurePanel } from './components/DailyAdventurePanel';
import { MimiArtwork } from './components/PlantArtwork';
import { SettingsPage } from './components/SettingsPage';
import { TownOrdersBoard } from './components/TownOrdersBoard';

const APP_VERSION = `2.5.0-retro+${__BUILD_HASH__}`;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'default' | 'success' | 'warning';
}

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [farmLoaded, setFarmLoaded] = useState(false);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [allUsers, setAllUsers] = useState<UserAccount[]>([]);
  const [settings, setSettings] = useState<GlobalGameSettings>(() =>
    createDefaultGlobalSettings()
  );
  const [farm, setFarm] = useState<PlayerFarm>(() => createDefaultFarm('preview'));

  const [activeTab, setActiveTab] = useState<ActiveTab>('farm');
  const [shopSubTab, setShopSubTab] = useState<ShopSubTab>('seeds');
  const [selectedBarnPlotIdx, setSelectedBarnPlotIdx] = useState<number>(0);
  const [activeTool, setActiveTool] = useState<FarmTool>('plant');
  const [selectedSeedId, setSelectedSeedId] = useState<string>('radish');
  const [selectedChemicalId, setSelectedChemicalId] = useState<string>('rootboost');
  const [selectedFeedId, setSelectedFeedId] = useState<string>('clover_pellets');
  const [rotated, setRotated] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  const [now, setNow] = useState(() => Date.now());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [floatingCoins, setFloatingCoins] = useState<
    { id: string; x: number; y: number; amount: number }[]
  >([]);
  const [authBanner, setAuthBanner] = useState<{
    message: string;
    showExternalLink?: boolean;
  } | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastWriteSuccessAt, setLastWriteSuccessAt] = useState<number | null>(null);

  // PWA Install Prompt
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledPwa, setIsInstalledPwa] = useState(false);

  // Crop Harvest Web Push Notifications
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const lastSyncedPushSigRef = useRef('');
  const lastLocalNotifiedAtRef = useRef(0);

  // Refs for race-free farm updates & non-blocking coalesced Firestore writes
  const farmRef = useRef(farm);
  farmRef.current = farm;
  const inFlightWritesRef = useRef(0);
  const localWriteSeqRef = useRef(0);
  const lastLocalUpdatedAtRef = useRef(0);
  const lastCommittedFarmRef = useRef<PlayerFarm | null>(null);
  const pendingSaveRef = useRef<{
    uid: string;
    farm: PlayerFarm;
    reason: string;
    seq: number;
  } | null>(null);
  const isFlushingSaveRef = useRef(false);
  const lastWriteTimedOutRef = useRef(false);
  const farmInitPromiseRef = useRef<Promise<void>>(Promise.resolve());

  const isAdmin = useMemo(() => {
    if (!user) return false;
    if (user.email === BOOTSTRAP_ADMIN_EMAIL && user.emailVerified) return true;
    return userAccount?.role === 'admin';
  }, [user, userAccount]);

  const pushToast = useCallback(
    (text: string, tone: 'default' | 'success' | 'warning' = 'default') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  // Auto-select an owned seed if the currently selected seed runs out
  useEffect(() => {
    const ownedCount = farm.seedInventory[selectedSeedId] || 0;
    if (ownedCount > 0) return;
    const nextOwned = Object.entries(farm.seedInventory).find(([, count]) => count > 0);
    if (nextOwned && nextOwned[0] !== selectedSeedId) {
      setSelectedSeedId(nextOwned[0]);
    }
  }, [farm.seedInventory, selectedSeedId]);

  // Live growth timer tick
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, []);

  // PWA installability listener
  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    setIsInstalledPwa(standalone);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalledPwa(true);
      setInstallPrompt(null);
      pushToast("Mimi's Farm installed on your device!", 'success');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, [pushToast]);

  // Keyboard shortcut 'R' for rotating 1x2 crops
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key.toLowerCase() === 'r' &&
        activeTab === 'farm' &&
        activeTool === 'plant' &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        setRotated((r) => !r);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, activeTool]);

  // Auth & Scoped Firestore Listeners
  useEffect(() => {
    let unsubFarm: (() => void) | null = null;
    let unsubSettings: (() => void) | null = null;
    let unsubUser: (() => void) | null = null;
    let cancelled = false;

    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      unsubFarm?.();
      unsubSettings?.();
      unsubUser?.();
      unsubFarm = null;
      unsubSettings = null;
      unsubUser = null;

      setUser(currentUser);
      setAuthReady(true);
      setSyncError(null);

      debugLog('info', 'auth', 'onAuthStateChanged fired', {
        signedIn: Boolean(currentUser),
        uid: currentUser?.uid || null,
        emailVerified: currentUser?.emailVerified ?? null,
      });

      if (!currentUser) {
        setFarmLoaded(false);
        setUserAccount(null);
        setAllUsers([]);
        pendingSaveRef.current = null;
        lastCommittedFarmRef.current = null;
        lastLocalUpdatedAtRef.current = 0;
        inFlightWritesRef.current = 0;
        isFlushingSaveRef.current = false;
        lastWriteTimedOutRef.current = false;
        const preview = createDefaultFarm('preview');
        farmRef.current = preview;
        setFarm(preview);
        setSettings(createDefaultGlobalSettings());
        farmInitPromiseRef.current = Promise.resolve();
        return;
      }

      setAuthBanner(null);

      // Run initialization inside tracked promise so early taps wait cleanly for farm load
      const initWork = (async () => {
        // 1. Ensure user profile doc exists (isolated so any profile hiccup never blocks farm loading)
        const userDocRef = doc(db, 'users', currentUser.uid);
        try {
          const snap = await getDoc(userDocRef);
          if (!snap.exists()) {
            const isOwner =
              currentUser.email === BOOTSTRAP_ADMIN_EMAIL && currentUser.emailVerified;
            const newAccount: UserAccount = {
              uid: currentUser.uid,
              email: currentUser.emailVerified && currentUser.email ? currentUser.email : '',
              displayName: (currentUser.displayName || 'Farmer').slice(0, 100),
              role: isOwner ? 'admin' : 'player',
              createdAt: Date.now(),
              updatedAt: Date.now(),
            };
            debugLog('info', 'firestore', 'Creating users profile doc', {
              uid: currentUser.uid,
              role: newAccount.role,
              hasEmail: Boolean(newAccount.email),
            });
            await setDoc(userDocRef, newAccount);
          }
        } catch (err) {
          const info = buildFirestoreErrorInfo(
            err,
            OperationType.WRITE,
            `users/${currentUser.uid}`
          );
          debugLog('error', 'firestore', 'Failed to initialize users profile doc', info);
          console.error('Firestore Error: ', JSON.stringify(info));
        }

        if (cancelled) return;

        // 2. Ensure player's personal farm doc exists & load into state BEFORE accepting clicks
        const farmDocRef = doc(db, 'farms', currentUser.uid);
        try {
          const fSnap = await getDoc(farmDocRef);
          if (!fSnap.exists()) {
            const initialFarm = sanitizeFarmForFirestore(
              createDefaultFarm(currentUser.uid, currentUser.displayName),
              currentUser.uid
            );
            debugLog('info', 'firestore', 'Creating initial farms doc', {
              uid: currentUser.uid,
              grid: `${initialFarm.gridWidth}x${initialFarm.gridHeight}`,
            });
            await setDoc(farmDocRef, initialFarm);
            lastCommittedFarmRef.current = initialFarm;
            lastLocalUpdatedAtRef.current = initialFarm.updatedAt || 0;
            farmRef.current = initialFarm;
            setFarm(initialFarm);
          } else {
            const raw = fSnap.data() as PlayerFarm;
            const normalized: PlayerFarm = normalizeFarmPlots({
              ...raw,
              unlockedSeeds: Array.isArray(raw.unlockedSeeds) ? raw.unlockedSeeds : [],
              unlockedChemicals: Array.isArray(raw.unlockedChemicals)
                ? raw.unlockedChemicals
                : [],
              dailyAdventure: ensureTodayAdventure(raw.dailyAdventure),
            });
            debugLog('info', 'firestore', 'Loaded existing farms doc', {
              uid: currentUser.uid,
              plantedCropsCount: normalized.plantedCrops?.length || 0,
              farmCount: normalized.farmPlots.length,
              activeFarmIndex: normalized.activeFarmIndex,
              money: normalized.money,
              grid: `${normalized.gridWidth}x${normalized.gridHeight}`,
            });
            lastCommittedFarmRef.current = normalized;
            lastLocalUpdatedAtRef.current = Math.max(
              lastLocalUpdatedAtRef.current,
              Number(normalized.updatedAt) || 0
            );
            farmRef.current = normalized;
            setFarm(normalized);
          }
          setFarmLoaded(true);
        } catch (err) {
          const info = buildFirestoreErrorInfo(
            err,
            OperationType.WRITE,
            `farms/${currentUser.uid}`
          );
          debugLog('error', 'firestore', 'Failed to load/create farms doc', info);
          console.error('Firestore Error: ', JSON.stringify(info));
          setSyncError(
            `Could not load your saved farm (${info.code || info.error}). Diagnostics were streamed to Cloud Logging.`
          );
        }

        if (cancelled) return;

        // 3. Subscribe to user profile
        unsubUser = onSnapshot(
          userDocRef,
          (snap) => {
            if (snap.exists()) {
              setUserAccount(snap.data() as UserAccount);
            }
          },
          (err) => {
            const info = buildFirestoreErrorInfo(
              err,
              OperationType.GET,
              `users/${currentUser.uid}`
            );
            debugLog('error', 'firestore', 'users onSnapshot error', info);
            console.error('Firestore Error: ', JSON.stringify(info));
          }
        );

        // 4. Subscribe to player's personal farm
        unsubFarm = onSnapshot(
          farmDocRef,
          (snap) => {
            if (!snap.exists()) return;
            const raw = snap.data() as PlayerFarm;
            const rawUpdatedAt = Number(raw.updatedAt) || 0;
            const meta = {
              fromCache: snap.metadata.fromCache,
              hasPendingWrites: snap.metadata.hasPendingWrites,
              inFlightWrites: inFlightWritesRef.current,
              hasQueuedSave: Boolean(pendingSaveRef.current),
              plantedCount: raw.plantedCrops?.length || 0,
              updatedAt: rawUpdatedAt,
            };
            debugLog('debug', 'firestore', 'farms onSnapshot received', meta);

            // Prevent stale pre-write server snapshots from wiping out an in-flight or queued local action
            if (
              (inFlightWritesRef.current > 0 || pendingSaveRef.current !== null) &&
              !snap.metadata.hasPendingWrites
            ) {
              debugLog(
                'debug',
                'sync',
                'Skipped stale server snapshot while local write is in flight',
                meta
              );
              return;
            }

            // Never regress newer local optimistic edits if an older snapshot arrives after a slow write
            if (rawUpdatedAt > 0 && rawUpdatedAt < lastLocalUpdatedAtRef.current) {
              debugLog(
                'debug',
                'sync',
                'Skipped older farm snapshot behind local revision',
                { ...meta, lastLocalUpdatedAt: lastLocalUpdatedAtRef.current }
              );
              return;
            }

            const normalized: PlayerFarm = normalizeFarmPlots({
              ...raw,
              unlockedSeeds: Array.isArray(raw.unlockedSeeds) ? raw.unlockedSeeds : [],
              unlockedChemicals: Array.isArray(raw.unlockedChemicals)
                ? raw.unlockedChemicals
                : [],
              dailyAdventure: ensureTodayAdventure(raw.dailyAdventure),
            });
            if (!snap.metadata.hasPendingWrites) {
              lastCommittedFarmRef.current = normalized;
            }
            if (rawUpdatedAt > lastLocalUpdatedAtRef.current) {
              lastLocalUpdatedAtRef.current = rawUpdatedAt;
            }
            farmRef.current = normalized;
            setFarm(normalized);
            setFarmLoaded(true);
          },
          (err) => {
            const info = buildFirestoreErrorInfo(
              err,
              OperationType.GET,
              `farms/${currentUser.uid}`
            );
            debugLog('error', 'firestore', 'farms onSnapshot error', info);
            console.error('Firestore Error: ', JSON.stringify(info));
            setSyncError(`Farm live sync error (${info.code || info.error}).`);
          }
        );

        // 5. Subscribe to global admin settings
        const settingsRef = doc(db, 'gameSettings', 'global');
        unsubSettings = onSnapshot(
          settingsRef,
          (snap) => {
            if (snap.exists()) {
              setSettings({
                ...createDefaultGlobalSettings(),
                ...(snap.data() as Partial<GlobalGameSettings>),
              });
            } else {
              setSettings(createDefaultGlobalSettings());
            }
          },
          (err) => {
            const info = buildFirestoreErrorInfo(
              err,
              OperationType.GET,
              'gameSettings/global'
            );
            debugLog('error', 'firestore', 'gameSettings onSnapshot error', info);
            console.error('Firestore Error: ', JSON.stringify(info));
          }
        );
      })();

      farmInitPromiseRef.current = initWork;
    });

    return () => {
      cancelled = true;
      unsubAuth();
      unsubFarm?.();
      unsubSettings?.();
      unsubUser?.();
    };
  }, []);

  // Admin-only roster subscription
  useEffect(() => {
    if (!user || !isAdmin) {
      setAllUsers([]);
      return;
    }
    const q = query(collection(db, 'users'), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: UserAccount[] = snap.docs.map((d) => d.data() as UserAccount);
        list.sort((a, b) => a.email.localeCompare(b.email));
        setAllUsers(list);
      },
      (err) => {
        const info = buildFirestoreErrorInfo(err, OperationType.LIST, 'users');
        debugLog('error', 'firestore', 'Admin users list onSnapshot error', info);
        console.error('Firestore Error: ', JSON.stringify(info));
      }
    );
    return () => unsub();
  }, [user, isAdmin]);

  const handleSignIn = useCallback(async (): Promise<User | null> => {
    debugLog('info', 'auth', 'Starting Google Sign-In popup');
    const res = await signInWithGooglePopup();
    if (!res.ok) {
      debugLog('warn', 'auth', 'Google Sign-In did not complete', res);
      setAuthBanner({
        message: res.message || 'Sign-in could not complete.',
        showExternalLink: res.needsExternalBrowser,
      });
      return null;
    }
    debugLog('info', 'auth', 'Google Sign-In succeeded', {
      uid: auth.currentUser?.uid,
      emailVerified: auth.currentUser?.emailVerified,
    });
    setAuthBanner(null);
    return auth.currentUser;
  }, []);

  // Background coalescing Firestore writer with timeout guard so a stalled mobile stream never freezes buttons
  const flushPendingSave = useCallback(async () => {
    if (isFlushingSaveRef.current) return;
    isFlushingSaveRef.current = true;
    const WRITE_TIMEOUT_MS = 12_000;

    try {
      while (pendingSaveRef.current) {
        const job = pendingSaveRef.current;
        pendingSaveRef.current = null;
        const activePlot = job.farm.farmPlots[job.farm.activeFarmIndex];

        inFlightWritesRef.current += 1;
        debugLog('info', 'firestore', `Saving farm after "${job.reason}"`, {
          uid: job.uid,
          activeFarmIndex: job.farm.activeFarmIndex,
          farmCount: job.farm.farmPlots.length,
          plantedCropsCount: job.farm.plantedCrops.length,
          animalsCount: activePlot?.raisedAnimals?.length ?? 0,
          barnId: activePlot?.barnId ?? null,
          lastCrop: job.farm.plantedCrops[job.farm.plantedCrops.length - 1] || null,
          money: job.farm.money,
          seedInventory: job.farm.seedInventory,
          chemicalInventory: job.farm.chemicalInventory,
          updatedAt: job.farm.updatedAt,
        });

        let timedOut = false;
        let timeoutHandle: number | undefined;

        const writePromise = setDoc(doc(db, 'farms', job.uid), job.farm);

        // Attach late handlers so a write that settles AFTER a timeout still clears status and never leaks an unhandled rejection
        writePromise
          .then(() => {
            if (timedOut) {
              lastCommittedFarmRef.current = job.farm;
              setLastWriteSuccessAt(Date.now());
              if (job.seq === localWriteSeqRef.current) {
                lastWriteTimedOutRef.current = false;
                setSyncError(null);
              }
              debugLog('info', 'firestore', `Late Firestore save completed for "${job.reason}"`, {
                activeFarmIndex: job.farm.activeFarmIndex,
                plantedCropsCount: job.farm.plantedCrops.length,
                updatedAt: job.farm.updatedAt,
              });
            }
          })
          .catch((lateErr) => {
            if (timedOut) {
              const info = buildFirestoreErrorInfo(
                lateErr,
                OperationType.WRITE,
                `farms/${job.uid}`
              );
              debugLog('error', 'firestore', `Late Firestore save FAILED for "${job.reason}"`, {
                errorInfo: info,
              });
            }
          });

        const timeoutPromise = new Promise<'timeout'>((resolve) => {
          timeoutHandle = window.setTimeout(() => {
            timedOut = true;
            resolve('timeout');
          }, WRITE_TIMEOUT_MS);
        });

        try {
          const outcome = await Promise.race([
            writePromise.then(() => 'ok' as const),
            timeoutPromise,
          ]);
          if (timeoutHandle !== undefined) {
            window.clearTimeout(timeoutHandle);
          }

          if (outcome === 'timeout') {
            lastWriteTimedOutRef.current = true;
            debugLog(
              'warn',
              'firestore',
              `Firestore save timed out after ${WRITE_TIMEOUT_MS}ms for "${job.reason}" — keeping local state & unblocking queue`,
              {
                activeFarmIndex: job.farm.activeFarmIndex,
                plantedCropsCount: job.farm.plantedCrops.length,
                updatedAt: job.farm.updatedAt,
              }
            );
            setSyncError(
              'Cloud save is slow on this connection — your farm stays playable and will finish syncing automatically.'
            );
          } else {
            lastWriteTimedOutRef.current = false;
            lastCommittedFarmRef.current = job.farm;
            setLastWriteSuccessAt(Date.now());
            setSyncError(null);
            debugLog('info', 'firestore', `Saved farm successfully for "${job.reason}"`, {
              activeFarmIndex: job.farm.activeFarmIndex,
              plantedCropsCount: job.farm.plantedCrops.length,
              animalsCount: activePlot?.raisedAnimals?.length ?? 0,
              updatedAt: job.farm.updatedAt,
            });
          }
        } catch (err) {
          if (timeoutHandle !== undefined) {
            window.clearTimeout(timeoutHandle);
          }
          const info = buildFirestoreErrorInfo(err, OperationType.WRITE, `farms/${job.uid}`);
          debugLog('error', 'firestore', `FAILED saving farm for "${job.reason}"`, {
            errorInfo: info,
            attemptedPayload: job.farm,
          });
          console.error('Firestore Error: ', JSON.stringify(info));
          setSyncError(
            `Save failed during "${job.reason}" (${info.code || info.error}). Diagnostics were streamed to Cloud Logging.`
          );
          pushToast(
            `Could not save "${job.reason}" (${info.code || 'sync error'}). Diagnostics streamed to Cloud Logging.`,
            'warning'
          );

          // Only reconcile from server if no newer local edits were queued after this failed job
          if (!pendingSaveRef.current && localWriteSeqRef.current === job.seq) {
            try {
              const serverSnap = await getDoc(doc(db, 'farms', job.uid));
              if (serverSnap.exists()) {
                const raw = serverSnap.data() as PlayerFarm;
                const restored: PlayerFarm = normalizeFarmPlots({
                  ...raw,
                  unlockedSeeds: Array.isArray(raw.unlockedSeeds) ? raw.unlockedSeeds : [],
                  unlockedChemicals: Array.isArray(raw.unlockedChemicals)
                    ? raw.unlockedChemicals
                    : [],
                  dailyAdventure: ensureTodayAdventure(raw.dailyAdventure),
                });
                lastCommittedFarmRef.current = restored;
                lastLocalUpdatedAtRef.current = Number(restored.updatedAt) || 0;
                farmRef.current = restored;
                setFarm(restored);
              } else if (lastCommittedFarmRef.current) {
                farmRef.current = lastCommittedFarmRef.current;
                setFarm(lastCommittedFarmRef.current);
              }
            } catch {
              if (lastCommittedFarmRef.current) {
                farmRef.current = lastCommittedFarmRef.current;
                setFarm(lastCommittedFarmRef.current);
              }
            }
          }
        } finally {
          inFlightWritesRef.current = Math.max(0, inFlightWritesRef.current - 1);
        }
      }
    } finally {
      isFlushingSaveRef.current = false;
      // If a brand-new mutation arrived right as the loop exited, kick off another pass
      if (pendingSaveRef.current) {
        void flushPendingSave();
      }
    }
  }, [pushToast]);

  // Retry any queued or timed-out save when the device comes back online or returns to the foreground
  useEffect(() => {
    const nudgeSync = () => {
      if (document.visibilityState === 'hidden') return;
      if (pendingSaveRef.current) {
        void flushPendingSave();
        return;
      }
      const activeUser = auth.currentUser;
      if (
        lastWriteTimedOutRef.current &&
        activeUser &&
        farmRef.current.ownerId === activeUser.uid
      ) {
        localWriteSeqRef.current += 1;
        const nextTs = Math.max(Date.now(), lastLocalUpdatedAtRef.current + 1);
        lastLocalUpdatedAtRef.current = nextTs;
        const refreshed = sanitizeFarmForFirestore(
          { ...farmRef.current, updatedAt: nextTs },
          activeUser.uid
        );
        farmRef.current = refreshed;
        pendingSaveRef.current = {
          uid: activeUser.uid,
          farm: refreshed,
          reason: 'reconnect_sync',
          seq: localWriteSeqRef.current,
        };
        void flushPendingSave();
      }
    };
    window.addEventListener('online', nudgeSync);
    document.addEventListener('visibilitychange', nudgeSync);
    return () => {
      window.removeEventListener('online', nudgeSync);
      document.removeEventListener('visibilitychange', nudgeSync);
    };
  }, [flushPendingSave]);

  // Ensure authenticated, apply local mutation immediately, and coalesce Firestore writes in background
  const ensureSignedInAndPersist = useCallback(
    async (
      reason: string,
      mutator: (current: PlayerFarm) => {
        nextFarm: PlayerFarm;
        action?: GameActionEvent;
        sound?: 'plant' | 'harvest' | 'buy' | 'chemical' | 'reward' | 'expand';
        toast?: { text: string; tone?: 'default' | 'success' | 'warning' };
      } | null
    ) => {
      let activeUser = auth.currentUser;
      if (!activeUser) {
        debugLog('info', 'gameplay', `Action "${reason}" triggered sign-in flow`);
        activeUser = await handleSignIn();
        if (!activeUser) return;
      }

      // Wait briefly for initial farm load from Firestore so we never mutate preview state over a real farm
      await Promise.race([
        farmInitPromiseRef.current,
        new Promise<void>((resolve) => window.setTimeout(resolve, 10_000)),
      ]);

      // Double-check if farmRef still holds preview placeholder (e.g., immediate post-popup race)
      if (farmRef.current.ownerId !== activeUser.uid) {
        try {
          const fSnap = await getDoc(doc(db, 'farms', activeUser.uid));
          if (fSnap.exists()) {
            const loaded = fSnap.data() as PlayerFarm;
            const normalized = normalizeFarmPlots({
              ...loaded,
              unlockedSeeds: Array.isArray(loaded.unlockedSeeds) ? loaded.unlockedSeeds : [],
              unlockedChemicals: Array.isArray(loaded.unlockedChemicals)
                ? loaded.unlockedChemicals
                : [],
              dailyAdventure: ensureTodayAdventure(loaded.dailyAdventure),
            });
            lastCommittedFarmRef.current = normalized;
            lastLocalUpdatedAtRef.current = Number(normalized.updatedAt) || 0;
            farmRef.current = normalized;
            setFarm(normalized);
          } else {
            const created = sanitizeFarmForFirestore(
              createDefaultFarm(activeUser.uid, activeUser.displayName),
              activeUser.uid
            );
            await setDoc(doc(db, 'farms', activeUser.uid), created);
            lastCommittedFarmRef.current = created;
            lastLocalUpdatedAtRef.current = created.updatedAt || 0;
            farmRef.current = created;
            setFarm(created);
          }
          setFarmLoaded(true);
        } catch (err) {
          const info = buildFirestoreErrorInfo(
            err,
            OperationType.GET,
            `farms/${activeUser.uid}`
          );
          debugLog('error', 'firestore', `Pre-mutation farm load failed for "${reason}"`, info);
          setSyncError(
            `Failed to sync farm before "${reason}": ${info.code || info.error}. Diagnostics were streamed to Cloud Logging.`
          );
          pushToast('Could not connect to your saved farm. Diagnostics streamed to Cloud Logging.', 'warning');
          return;
        }
      }

      // Apply mutation synchronously against latest farmRef so rapid taps & slow networks never block buttons
      const uid = activeUser.uid;
      const previousFarm = farmRef.current;
      const current: PlayerFarm = {
        ...previousFarm,
        ownerId: uid,
        dailyAdventure: ensureTodayAdventure(previousFarm.dailyAdventure),
      };

      const outcome = mutator(current);
      if (!outcome) {
        debugLog('debug', 'gameplay', `Action "${reason}" returned no-op`);
        return;
      }

      // Skip unnecessary Firestore writes when a handler only returned a warning/info toast with no state change
      if (outcome.nextFarm === current && !outcome.action) {
        if (outcome.sound) {
          playSound(outcome.sound, current.preferences.soundEnabled);
        }
        if (outcome.toast) {
          pushToast(outcome.toast.text, outcome.toast.tone);
        }
        debugLog('debug', 'gameplay', `Action "${reason}" produced toast-only no-op (skipped write)`);
        return;
      }

      const nextUpdatedAt = Math.max(Date.now(), lastLocalUpdatedAtRef.current + 1);
      let candidateFarm: PlayerFarm = {
        ...outcome.nextFarm,
        ownerId: uid,
        updatedAt: nextUpdatedAt,
      };

      if (outcome.action) {
        const advResult = applyAdventureAction(candidateFarm.dailyAdventure, outcome.action);
        candidateFarm = { ...candidateFarm, dailyAdventure: advResult.nextProgress };
        if (advResult.allStepsCompletedNow) {
          pushToast(
            'Daily Tasks complete! Open Achievements to claim your daily reward.',
            'success'
          );
        } else if (advResult.stepCompletedTitle) {
          pushToast(`Daily Task Checked Off: ${advResult.stepCompletedTitle}`, 'success');
        }
      }

      const finalFarm = sanitizeFarmForFirestore(candidateFarm, uid);

      // Update ref & UI synchronously BEFORE queuing background cloud sync
      localWriteSeqRef.current += 1;
      lastLocalUpdatedAtRef.current = finalFarm.updatedAt;
      farmRef.current = finalFarm;
      setFarm(finalFarm);
      if (!lastWriteTimedOutRef.current) {
        setSyncError(null);
      }

      if (outcome.sound) {
        playSound(outcome.sound, finalFarm.preferences.soundEnabled);
      }
      if (outcome.toast) {
        pushToast(outcome.toast.text, outcome.toast.tone);
      }

      // Notify player if this action just completed one or more new achievements
      if (
        !reason.startsWith('claim_achievement') &&
        !reason.startsWith('switch_farm') &&
        !reason.startsWith('save_preferences')
      ) {
        const nowTs = Date.now();
        const prevClaimableIds = new Set(
          getClaimableAchievements(previousFarm, settings, nowTs).map((entry) => entry.def.id)
        );
        const newlyReady = getClaimableAchievements(finalFarm, settings, nowTs).filter(
          (entry) => !prevClaimableIds.has(entry.def.id)
        );
        if (newlyReady.length === 1) {
          pushToast(
            `Achievement Ready: ${newlyReady[0].def.title}! Claim ${formatCurrency(
              newlyReady[0].def.rewardMoney
            )} in Achievements.`,
            'success'
          );
        } else if (newlyReady.length > 1) {
          pushToast(
            `${newlyReady.length} Achievements Ready! Open Achievements to claim your rewards.`,
            'success'
          );
        }
      }

      pendingSaveRef.current = {
        uid,
        farm: finalFarm,
        reason,
        seq: localWriteSeqRef.current,
      };
      void flushPendingSave();
    },
    [handleSignIn, pushToast, flushPendingSave, settings]
  );

  const handlePlant = useCallback(
    (x: number, y: number, width: 1 | 2, height: 1 | 2, seedId: string) => {
      const seed = getEffectiveSeedById(seedId, settings);
      if (!seed) {
        debugLog('warn', 'gameplay', 'handlePlant skipped: unknown seedId', { seedId });
        return;
      }
      debugLog('info', 'gameplay', 'handlePlant requested', { x, y, width, height, seedId });
      void ensureSignedInAndPersist(`plant:${seedId}@(${x},${y})`, (current) => {
        const owned = current.seedInventory[seedId] || 0;
        if (owned <= 0) {
          debugLog('warn', 'gameplay', 'handlePlant blocked: 0 seeds owned', {
            seedId,
            seedInventory: current.seedInventory,
          });
          return {
            nextFarm: current,
            toast: { text: `No ${seed.name} seeds left — buy more in the Shop.`, tone: 'warning' },
          };
        }
        if (current.plantedCrops.length >= 64) {
          debugLog('warn', 'gameplay', 'handlePlant blocked: max 64 crops reached');
          return null;
        }
        if (
          !canPlaceCrop(
            current.gridWidth,
            current.gridHeight,
            current.plantedCrops,
            x,
            y,
            width,
            height
          )
        ) {
          debugLog('warn', 'gameplay', 'handlePlant blocked: tile occupied or out of bounds', {
            x,
            y,
            width,
            height,
            gridWidth: current.gridWidth,
            gridHeight: current.gridHeight,
          });
          return null;
        }
        const ts = Date.now();
        const synced = syncActivePlotToFarm(current);
        const activePlot = synced.farmPlots[synced.activeFarmIndex];
        const soil = getFootprintSoilQuality(activePlot?.soilFatigue, x, y, width, height, ts);

        const newCrop: PlantedCrop = {
          id: `crop_${ts}_${Math.random().toString(36).slice(2, 6)}`,
          seedId,
          x,
          y,
          width,
          height,
          plantedAt: ts,
          speedMultiplier: soil.speedFactor,
          bonusProgress: 0,
          chemicalsApplied: [],
        };
        return {
          nextFarm: {
            ...synced,
            seedInventory: {
              ...synced.seedInventory,
              [seedId]: owned - 1,
            },
            plantedCrops: [...synced.plantedCrops, newCrop],
            achievementStats: bumpAchievementStats(synced, { seedsPlanted: 1 }),
          },
          action: { type: 'plant', seedId, footprint: seed.footprint },
          sound: 'plant',
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handlePlantAll = useCallback(
    (seedId: string, width: 1 | 2, height: 1 | 2) => {
      const seed = getEffectiveSeedById(seedId, settings);
      if (!seed) return;
      debugLog('info', 'gameplay', 'handlePlantAll requested', { seedId, width, height });
      void ensureSignedInAndPersist(`plant_all:${seedId}`, (current) => {
        const owned = current.seedInventory[seedId] || 0;
        if (owned <= 0) {
          return {
            nextFarm: current,
            toast: { text: `No ${seed.name} seeds left — buy more in the Shop.`, tone: 'warning' },
          };
        }

        const synced = syncActivePlotToFarm(current);
        const placements = computeAutoPlantPlacements(
          synced.gridWidth,
          synced.gridHeight,
          synced.plantedCrops,
          width,
          height,
          owned,
          seed.footprint === '1x2'
        );
        if (placements.length === 0) {
          return {
            nextFarm: current,
            toast: {
              text: `No open ${seed.footprint.replace('x', '×')} space left on ${synced.farmName}.`,
              tone: 'warning',
            },
          };
        }

        const ts = Date.now();
        const activePlot = synced.farmPlots[synced.activeFarmIndex];
        const addedCrops: PlantedCrop[] = placements.map((slot, idx) => {
          const soil = getFootprintSoilQuality(
            activePlot?.soilFatigue,
            slot.x,
            slot.y,
            slot.width,
            slot.height,
            ts
          );
          return {
            id: `crop_${ts}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
            seedId,
            x: slot.x,
            y: slot.y,
            width: slot.width,
            height: slot.height,
            plantedAt: ts,
            speedMultiplier: soil.speedFactor,
            bonusProgress: 0,
            chemicalsApplied: [],
          };
        });

        let advProgress = synced.dailyAdventure;
        let completedStepTitle: string | null = null;
        let completedAllNow = false;
        for (let i = 0; i < addedCrops.length; i++) {
          const stepRes = applyAdventureAction(advProgress, {
            type: 'plant',
            seedId,
            footprint: seed.footprint,
          });
          advProgress = stepRes.nextProgress;
          if (stepRes.allStepsCompletedNow) completedAllNow = true;
          else if (stepRes.stepCompletedTitle) completedStepTitle = stepRes.stepCompletedTitle;
        }

        if (completedAllNow) {
          pushToast(
            'Daily Tasks complete! Open Achievements to claim your daily reward.',
            'success'
          );
        } else if (completedStepTitle) {
          pushToast(`Daily Task Checked Off: ${completedStepTitle}`, 'success');
        }

        return {
          nextFarm: {
            ...synced,
            seedInventory: {
              ...synced.seedInventory,
              [seedId]: owned - addedCrops.length,
            },
            plantedCrops: [...synced.plantedCrops, ...addedCrops],
            dailyAdventure: advProgress,
            achievementStats: bumpAchievementStats(synced, { seedsPlanted: addedCrops.length }),
          },
          sound: 'plant',
          toast: {
            text: `Planted ${addedCrops.length}× ${seed.name} across ${synced.farmName}!`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist, pushToast]
  );

  const spawnFloatingCoin = useCallback((x: number, y: number, amount: number) => {
    const id = `coin_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setFloatingCoins((prev) => [...prev, { id, x, y, amount }]);
    setTimeout(() => {
      setFloatingCoins((prev) => prev.filter((c) => c.id !== id));
    }, 1100);
  }, []);

  const handleHarvest = useCallback(
    (cropId: string) => {
      const ts = Date.now();
      void ensureSignedInAndPersist(`harvest:${cropId}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const perks = getVillagePerkBonuses(synced);
        const activeIdx = synced.activeFarmIndex;
        const activePlot = synced.farmPlots[activeIdx];
        const crop = synced.plantedCrops.find((c) => c.id === cropId);
        if (!crop) return null;
        const seed = getEffectiveSeedById(crop.seedId, settings);
        if (!seed) return null;
        const state = getCropGrowthState(crop, settings, ts, perks.extraWitherMs);
        if (state.isWithered) {
          return {
            nextFarm: current,
            toast: {
              text: `${seed.name} has withered ($0) — tap it or use Clear Withered to free the soil.`,
              tone: 'warning',
            },
          };
        }
        if (!state.isMature) {
          return {
            nextFarm: current,
            toast: {
              text: `${seed.name} is not mature yet — wait for full maturity to earn coins!`,
              tone: 'warning',
            },
          };
        }

        const live = getLiveCropHarvestPayout(crop, activePlot?.soilFatigue, settings, ts, perks);
        const nextSoilFatigue = applyHarvestSoilFatigue(
          activePlot?.soilFatigue,
          crop.x,
          crop.y,
          crop.width,
          crop.height,
          ts,
          perks.soilFatigueFactor
        );
        const nextPlots = synced.farmPlots.map((p, idx) =>
          idx === activeIdx
            ? {
                ...p,
                soilFatigue: nextSoilFatigue,
              }
            : p
        );

        const nextMastery = normalizeMastery(synced.mastery);
        if (seed.footprint === '1x1') nextMastery.h1x1 += 1;
        else if (seed.footprint === '1x2') nextMastery.h1x2 += 1;
        else nextMastery.h2x2 += 1;

        const orderRes = applyTownOrderDeliveries(synced, settings, [
          { kind: 'crop', itemId: seed.id, count: 1 },
        ]);
        if (orderRes.newlyReadyOrders.length > 0) {
          const neighbor = TOWN_NEIGHBORS_BY_ID.get(orderRes.newlyReadyOrders[0].neighborId);
          pushToast(
            `Town Order Ready for ${neighbor?.name || 'a neighbor'}! Open Orders to claim your bonus.`,
            'success'
          );
        }

        spawnFloatingCoin(crop.x, crop.y, live.payout);
        return {
          nextFarm: {
            ...synced,
            money: synced.money + live.payout,
            totalEarned: synced.totalEarned + live.payout,
            totalHarvests: synced.totalHarvests + 1,
            plantedCrops: synced.plantedCrops.filter((c) => c.id !== cropId),
            farmPlots: nextPlots,
            mastery: nextMastery,
            ...(orderRes.changed ? { townOrders: orderRes.nextTownOrders } : {}),
            ...(live.marketTrend === 'surge'
              ? { achievementStats: bumpAchievementStats(synced, { surgeSales: 1 }) }
              : {}),
          },
          action: {
            type: 'harvest',
            seedId: seed.id,
            footprint: seed.footprint,
            earned: live.payout,
          },
          sound: 'harvest',
          toast: {
            text:
              live.marketTrend === 'surge'
                ? `Harvested ${seed.name} for +${formatCurrency(live.payout)} (${live.marketPct}% High Demand)!`
                : `Harvested ${seed.name} for +${formatCurrency(live.payout)}!`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist, spawnFloatingCoin, pushToast]
  );

  const handleHarvestAll = useCallback(() => {
    const ts = Date.now();
    void ensureSignedInAndPersist('harvest_all', (current) => {
      const synced = syncActivePlotToFarm(current);
      const perks = getVillagePerkBonuses(synced);
      const activeIdx = synced.activeFarmIndex;
      const activePlot = synced.farmPlots[activeIdx];

      let earnedTotal = 0;
      let harvestedCount = 0;
      let surgeCount = 0;
      const deliveries: DeliveryCredit[] = [];
      const remaining: PlantedCrop[] = [];
      let advProgress = synced.dailyAdventure;
      const nextMastery = normalizeMastery(synced.mastery);
      let workingSoil = activePlot?.soilFatigue;

      for (const crop of synced.plantedCrops) {
        const seed = getEffectiveSeedById(crop.seedId, settings);
        const state = getCropGrowthState(crop, settings, ts, perks.extraWitherMs);
        if (seed && state.isMature && !state.isWithered) {
          const live = getLiveCropHarvestPayout(crop, workingSoil, settings, ts, perks);
          earnedTotal += live.payout;
          harvestedCount++;
          deliveries.push({ kind: 'crop', itemId: seed.id, count: 1 });
          if (live.marketTrend === 'surge') surgeCount++;
          spawnFloatingCoin(crop.x, crop.y, live.payout);

          workingSoil = applyHarvestSoilFatigue(
            workingSoil,
            crop.x,
            crop.y,
            crop.width,
            crop.height,
            ts,
            perks.soilFatigueFactor
          );

          if (seed.footprint === '1x1') nextMastery.h1x1 += 1;
          else if (seed.footprint === '1x2') nextMastery.h1x2 += 1;
          else nextMastery.h2x2 += 1;

          const stepRes = applyAdventureAction(advProgress, {
            type: 'harvest',
            seedId: seed.id,
            footprint: seed.footprint,
            earned: live.payout,
          });
          advProgress = stepRes.nextProgress;
        } else {
          remaining.push(crop);
        }
      }

      if (harvestedCount === 0) return null;

      const orderRes = applyTownOrderDeliveries(synced, settings, deliveries);
      if (orderRes.newlyReadyOrders.length === 1) {
        const neighbor = TOWN_NEIGHBORS_BY_ID.get(orderRes.newlyReadyOrders[0].neighborId);
        pushToast(
          `Town Order Ready for ${neighbor?.name || 'a neighbor'}! Open Orders to claim your bonus.`,
          'success'
        );
      } else if (orderRes.newlyReadyOrders.length > 1) {
        pushToast(
          `${orderRes.newlyReadyOrders.length} Town Orders Ready! Open Orders to deliver & claim.`,
          'success'
        );
      }

      const nextPlots = synced.farmPlots.map((p, idx) =>
        idx === activeIdx
          ? {
              ...p,
              soilFatigue: workingSoil,
            }
          : p
      );

      return {
        nextFarm: {
          ...synced,
          money: synced.money + earnedTotal,
          totalEarned: synced.totalEarned + earnedTotal,
          totalHarvests: synced.totalHarvests + harvestedCount,
          plantedCrops: remaining,
          farmPlots: nextPlots,
          mastery: nextMastery,
          dailyAdventure: advProgress,
          ...(orderRes.changed ? { townOrders: orderRes.nextTownOrders } : {}),
          ...(surgeCount > 0
            ? { achievementStats: bumpAchievementStats(synced, { surgeSales: surgeCount }) }
            : {}),
        },
        sound: 'harvest',
        toast: {
          text: `Harvested ${harvestedCount} mature ${
            harvestedCount === 1 ? 'crop' : 'crops'
          } for +${formatCurrency(earnedTotal)}!`,
          tone: 'success',
        },
      };
    });
  }, [settings, ensureSignedInAndPersist, spawnFloatingCoin, pushToast]);

  const handleCompostSoil = useCallback(() => {
    const ts = Date.now();
    void ensureSignedInAndPersist('compost_soil', (current) => {
      const synced = syncActivePlotToFarm(current);
      const perks = getVillagePerkBonuses(synced);
      const activeIdx = synced.activeFarmIndex;
      const activePlot = synced.farmPlots[activeIdx];
      if (!activePlot) return null;

      const info = getCompostPlotInfo(activePlot, ts, perks.compostDiscountFactor);
      const totalFatigued = info.tiredTiles + info.depletedTiles;
      if (totalFatigued === 0) {
        return {
          nextFarm: current,
          toast: { text: 'All soil squares are already 100% rich!', tone: 'default' },
        };
      }
      if (synced.money < info.totalCost) {
        return {
          nextFarm: current,
          toast: {
            text: `Need ${formatCurrency(info.totalCost - synced.money)} more to compost soil (or let tiles rest for free).`,
            tone: 'warning',
          },
        };
      }

      const nextPlots = synced.farmPlots.map((p, idx) => {
        if (idx !== activeIdx) return p;
        const cleaned = { ...p };
        delete cleaned.soilFatigue;
        return cleaned;
      });

      return {
        nextFarm: {
          ...synced,
          money: synced.money - info.totalCost,
          farmPlots: nextPlots,
          achievementStats: bumpAchievementStats(synced, { compostsUsed: 1 }),
        },
        sound: 'chemical',
        toast: {
          text: `Composted ${totalFatigued} soil ${
            totalFatigued === 1 ? 'square' : 'squares'
          } back to 100% Rich Soil for ${formatCurrency(info.totalCost)}!`,
          tone: 'success',
        },
      };
    });
  }, [ensureSignedInAndPersist]);

  const handleUproot = useCallback(
    (cropId: string) => {
      void ensureSignedInAndPersist(`uproot:${cropId}`, (current) => {
        const exists = current.plantedCrops.some((c) => c.id === cropId);
        if (!exists) return null;
        return {
          nextFarm: {
            ...current,
            plantedCrops: current.plantedCrops.filter((c) => c.id !== cropId),
          },
          toast: { text: 'Cleared immature plant ($0 earned).', tone: 'warning' },
        };
      });
    },
    [ensureSignedInAndPersist]
  );

  const handleClearWithered = useCallback(
    (cropId: string) => {
      const ts = Date.now();
      void ensureSignedInAndPersist(`clear_withered:${cropId}`, (current) => {
        const perks = getVillagePerkBonuses(current);
        const crop = current.plantedCrops.find((c) => c.id === cropId);
        if (!crop) return null;
        const state = getCropGrowthState(crop, settings, ts, perks.extraWitherMs);
        if (!state.isWithered) return null;
        const seed = getEffectiveSeedById(crop.seedId, settings);
        return {
          nextFarm: {
            ...current,
            plantedCrops: current.plantedCrops.filter((c) => c.id !== cropId),
          },
          toast: {
            text: `Cleared withered ${seed?.name || 'plant'} ($0). Soil is ready to replant!`,
            tone: 'warning',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleClearAllWithered = useCallback(() => {
    const ts = Date.now();
    void ensureSignedInAndPersist('clear_all_withered', (current) => {
      const perks = getVillagePerkBonuses(current);
      let clearedCount = 0;
      const remaining: PlantedCrop[] = [];
      for (const crop of current.plantedCrops) {
        if (getCropGrowthState(crop, settings, ts, perks.extraWitherMs).isWithered) {
          clearedCount++;
        } else {
          remaining.push(crop);
        }
      }
      if (clearedCount === 0) return null;
      return {
        nextFarm: {
          ...current,
          plantedCrops: remaining,
        },
        toast: {
          text: `Cleared ${clearedCount} withered ${
            clearedCount === 1 ? 'plant' : 'plants'
          } ($0 earned). Soil is ready to replant!`,
          tone: 'warning',
        },
      };
    });
  }, [settings, ensureSignedInAndPersist]);

  const handleApplyChemical = useCallback(
    (chemicalId: string, cropId?: string) => {
      const chemDef = CHEMICAL_CATALOG.find((c) => c.id === chemicalId);
      if (!chemDef) return;
      const chem = getEffectiveChemical(chemDef, settings);
      void ensureSignedInAndPersist(`apply_chemical:${chemicalId}`, (current) => {
        const perks = getVillagePerkBonuses(current);
        const owned = current.chemicalInventory[chemicalId] || 0;
        if (owned <= 0) {
          return {
            nextFarm: current,
            toast: { text: `No ${chem.name} left — buy more in the Shop.`, tone: 'warning' },
          };
        }

        const nowTs = Date.now();

        let affected = 0;
        let blockedByCap = false;
        const nextCrops = current.plantedCrops.map((crop) => {
          const isTarget = chem.appliesToAll || crop.id === cropId;
          if (!isTarget) return crop;

          const state = getCropGrowthState(crop, settings, nowTs, perks.extraWitherMs);
          if (state.isMature || state.isWithered) return crop;

          if ((crop.chemicalsApplied?.length || 0) >= MAX_TONICS_PER_CROP) {
            blockedByCap = true;
            return crop;
          }

          affected++;
          const newSpeed = Math.min(10, Math.max(crop.speedMultiplier, chem.speedMultiplier));
          const boostedProgress = Math.min(1, state.progress + chem.instantBoostPct / 100);
          return {
            ...crop,
            plantedAt: nowTs,
            speedMultiplier: newSpeed,
            bonusProgress: boostedProgress,
            chemicalsApplied: Array.from(new Set([...crop.chemicalsApplied, chem.id])),
          };
        });

        if (affected === 0) {
          return {
            nextFarm: current,
            toast: {
              text: blockedByCap
                ? 'Those growing crops already have a tonic applied (max 1 per crop).'
                : 'No untreated growing crops needed that tonic right now.',
              tone: 'warning',
            },
          };
        }

        return {
          nextFarm: {
            ...current,
            chemicalInventory: {
              ...current.chemicalInventory,
              [chemicalId]: owned - 1,
            },
            plantedCrops: nextCrops,
            achievementStats: bumpAchievementStats(current, { tonicsUsed: 1 }),
          },
          action: { type: 'apply_chemical', chemicalId, cropsAffected: affected },
          sound: 'chemical',
          toast: {
            text: `Applied ${chem.name} to ${affected} ${
              affected === 1 ? 'crop' : 'crops'
            } (${chem.speedMultiplier}× speed)!`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleBuySeed = useCallback(
    (seedId: string, quantity: number) => {
      const seed = getEffectiveSeedById(seedId, settings);
      if (!seed || !seed.enabled) return;
      const totalCost = seed.seedCost * quantity;

      void ensureSignedInAndPersist(`buy_seed:${seedId}x${quantity}`, (current) => {
        if (!isSeedUnlocked(current, seed)) {
          return {
            nextFarm: current,
            toast: {
              text: `Unlock ${seed.name} first for ${formatCurrency(seed.unlockCost)}.`,
              tone: 'warning',
            },
          };
        }
        if (current.money < totalCost) {
          return {
            nextFarm: current,
            toast: { text: 'Not enough coins for those seeds yet.', tone: 'warning' },
          };
        }
        setSelectedSeedId(seedId);
        return {
          nextFarm: {
            ...current,
            money: current.money - totalCost,
            seedInventory: {
              ...current.seedInventory,
              [seedId]: (current.seedInventory[seedId] || 0) + quantity,
            },
            achievementStats: bumpAchievementStats(current, { seedsBought: quantity }),
          },
          action: { type: 'buy_seed', seedId, footprint: seed.footprint, quantity },
          sound: 'buy',
          toast: {
            text: `Bought ${quantity}× ${seed.name} for ${formatCurrency(totalCost)}.`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleUnlockSeed = useCallback(
    (seedId: string) => {
      const seed = getEffectiveSeedById(seedId, settings);
      if (!seed || !seed.enabled || seed.unlockCost <= 0) return;

      void ensureSignedInAndPersist(`unlock_seed:${seedId}`, (current) => {
        if (isSeedUnlocked(current, seed)) return null;
        const masteryCheck = checkSeedUnlockMilestones(current, seed);
        if (!masteryCheck.farmsMet) {
          return {
            nextFarm: current,
            toast: {
              text: `Own ${masteryCheck.requiredFarms} farms (${masteryCheck.requiredFarmName}) first to unlock ${seed.name} (${masteryCheck.ownedFarms}/${masteryCheck.requiredFarms} farms).`,
              tone: 'warning',
            },
          };
        }
        if (!masteryCheck.harvestsMet) {
          return {
            nextFarm: current,
            toast: {
              text: `Harvest ${masteryCheck.required} ${masteryCheck.footprint.replace(
                'x',
                '×'
              )} crops first (${masteryCheck.current}/${masteryCheck.required}) to unlock ${
                seed.name
              }.`,
              tone: 'warning',
            },
          };
        }
        if (current.money < seed.unlockCost) {
          return {
            nextFarm: current,
            toast: {
              text: `Need ${formatCurrency(seed.unlockCost - current.money)} more to unlock ${seed.name}.`,
              tone: 'warning',
            },
          };
        }
        return {
          nextFarm: {
            ...current,
            money: current.money - seed.unlockCost,
            unlockedSeeds: Array.from(new Set([...(current.unlockedSeeds || []), seed.id])),
          },
          sound: 'expand',
          toast: {
            text: `Unlocked ${seed.name}! You can now buy ${seed.name} seeds.`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleBuyChemical = useCallback(
    (chemicalId: string, quantity: number) => {
      const chemDef = CHEMICAL_CATALOG.find((c) => c.id === chemicalId);
      if (!chemDef) return;
      const chem = getEffectiveChemical(chemDef, settings);
      const totalCost = chem.price * quantity;

      void ensureSignedInAndPersist(`buy_chemical:${chemicalId}x${quantity}`, (current) => {
        if (!isChemicalUnlocked(current, chem)) {
          return {
            nextFarm: current,
            toast: {
              text: `Unlock ${chem.name} first for ${formatCurrency(chem.unlockCost)}.`,
              tone: 'warning',
            },
          };
        }
        if (current.money < totalCost) {
          return {
            nextFarm: current,
            toast: { text: 'Save more coins to purchase this tonic.', tone: 'warning' },
          };
        }
        setSelectedChemicalId(chemicalId);
        return {
          nextFarm: {
            ...current,
            money: current.money - totalCost,
            chemicalInventory: {
              ...current.chemicalInventory,
              [chemicalId]: (current.chemicalInventory[chemicalId] || 0) + quantity,
            },
          },
          action: { type: 'buy_chemical', chemicalId, quantity },
          sound: 'buy',
          toast: {
            text: `Bought ${quantity}× ${chem.name} for ${formatCurrency(totalCost)}.`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleUnlockChemical = useCallback(
    (chemicalId: string) => {
      const chemDef = CHEMICAL_CATALOG.find((c) => c.id === chemicalId);
      if (!chemDef) return;
      const chem = getEffectiveChemical(chemDef, settings);
      if (chem.unlockCost <= 0) return;

      void ensureSignedInAndPersist(`unlock_chemical:${chemicalId}`, (current) => {
        if (isChemicalUnlocked(current, chem)) return null;
        if (current.money < chem.unlockCost) {
          return {
            nextFarm: current,
            toast: {
              text: `Need ${formatCurrency(chem.unlockCost - current.money)} more to unlock ${chem.name}.`,
              tone: 'warning',
            },
          };
        }
        return {
          nextFarm: {
            ...current,
            money: current.money - chem.unlockCost,
            unlockedChemicals: Array.from(
              new Set([...(current.unlockedChemicals || []), chem.id])
            ),
          },
          sound: 'expand',
          toast: {
            text: `Unlocked ${chem.name}! Available now on the Alchemy Shelf.`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleExpandLand = useCallback(() => {
    void ensureSignedInAndPersist('expand_land', (current) => {
      const nextTier = EXPANSION_TIERS[current.expansionLevel + 1];
      if (!nextTier) return null;
      const cost = getEffectiveExpansionCost(nextTier, settings);
      if (current.money < cost) {
        return {
          nextFarm: current,
          toast: {
            text: `Need ${formatCurrency(cost - current.money)} more to buy ${nextTier.label}.`,
            tone: 'warning',
          },
        };
      }
      return {
        nextFarm: {
          ...current,
          money: current.money - cost,
          expansionLevel: nextTier.level,
          gridWidth: nextTier.width,
          gridHeight: nextTier.height,
        },
        sound: 'expand',
        toast: {
          text: `Expanded ${current.farmName} to ${nextTier.width}×${nextTier.height} (${nextTier.label})!`,
          tone: 'success',
        },
      };
    });
  }, [settings, ensureSignedInAndPersist]);

  const handleSwitchFarm = useCallback(
    (plotIndex: number, jumpToFarmTab = false) => {
      if (jumpToFarmTab) {
        setActiveTab('farm');
      }
      const plots = farmRef.current.farmPlots || [];
      if (plotIndex < 0 || plotIndex >= plots.length) return;
      setSelectedBarnPlotIdx(plotIndex);
      if (plotIndex === farmRef.current.activeFarmIndex) return;

      void ensureSignedInAndPersist(`switch_farm:${plotIndex}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const targetPlot = synced.farmPlots[plotIndex];
        if (!targetPlot) return null;
        return {
          nextFarm: {
            ...synced,
            activeFarmIndex: plotIndex,
            farmName: targetPlot.name,
            expansionLevel: targetPlot.expansionLevel,
            gridWidth: targetPlot.gridWidth,
            gridHeight: targetPlot.gridHeight,
            plantedCrops: targetPlot.plantedCrops,
          },
          sound: 'plant',
        };
      });
    },
    [ensureSignedInAndPersist]
  );

  const handleBuyFarm = useCallback(
    (estateId: string) => {
      const estate = FARM_ESTATES.find((e) => e.id === estateId);
      if (!estate) return;
      const cost = getEffectiveFarmUnlockCost(estate, settings);

      void ensureSignedInAndPersist(`buy_farm:${estateId}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        if (synced.farmPlots.some((p) => p.id === estate.id)) {
          return null;
        }
        const milestone = checkEstateMilestones(synced, estate);
        if (!milestone.met) {
          return {
            nextFarm: current,
            toast: {
              text: `Complete ${estate.name}’s expansion & harvest milestones before buying this estate.`,
              tone: 'warning',
            },
          };
        }
        if (synced.money < cost) {
          return {
            nextFarm: current,
            toast: {
              text: `Need ${formatCurrency(cost - synced.money)} more to buy ${estate.name}.`,
              tone: 'warning',
            },
          };
        }
        const newPlot = createPlotFromEstate(estate);
        const nextPlots = [...synced.farmPlots, newPlot].sort((a, b) => a.index - b.index);
        const nextActiveIdx = Math.max(
          0,
          nextPlots.findIndex((p) => p.id === newPlot.id)
        );
        const justUnlockedBarns =
          synced.farmPlots.length < BARN_UNLOCK_FARM_COUNT &&
          nextPlots.length >= BARN_UNLOCK_FARM_COUNT;
        return {
          nextFarm: {
            ...synced,
            money: synced.money - cost,
            farmPlots: nextPlots,
            activeFarmIndex: nextActiveIdx,
            farmName: newPlot.name,
            expansionLevel: newPlot.expansionLevel,
            gridWidth: newPlot.gridWidth,
            gridHeight: newPlot.gridHeight,
            plantedCrops: newPlot.plantedCrops,
          },
          sound: 'expand',
          toast: {
            text: justUnlockedBarns
              ? `Purchased ${estate.name}! You now own 3 farms — Barns & Livestock are unlocked in the Shop!`
              : `Purchased ${estate.name}! Switched to your new 4×4 farm plot.`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleBuyBarn = useCallback(
    (plotIndex: number, barnId: string) => {
      const barn = getBarnById(barnId);
      if (!barn) return;
      const cost = getEffectiveBarnCost(barn, settings);

      void ensureSignedInAndPersist(`buy_barn:${barnId}@plot${plotIndex}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        if (!areBarnsUnlocked(synced)) {
          return {
            nextFarm: current,
            toast: {
              text: `Own ${BARN_UNLOCK_FARM_COUNT} farms first to unlock barns.`,
              tone: 'warning',
            },
          };
        }
        const barnMilestone = checkBarnMasteryMilestones(synced, barn);
        if (!barnMilestone.priorTierMet) {
          return {
            nextFarm: current,
            toast: {
              text: `Raise and sell ${barnMilestone.requiredSold} Tier ${barnMilestone.priorTier} animals first (${barnMilestone.currentSold}/${barnMilestone.requiredSold}) to unlock ${barn.name}.`,
              tone: 'warning',
            },
          };
        }
        const targetPlot = synced.farmPlots[plotIndex];
        if (!targetPlot) return null;

        const existingBarn = getBarnById(targetPlot.barnId);
        if (existingBarn && existingBarn.tier >= barn.tier) {
          return {
            nextFarm: current,
            toast: {
              text: `${targetPlot.name} already has a ${existingBarn.name}.`,
              tone: 'warning',
            },
          };
        }

        if (synced.money < cost) {
          return {
            nextFarm: current,
            toast: {
              text: `Need ${formatCurrency(cost - synced.money)} more to buy ${barn.name}.`,
              tone: 'warning',
            },
          };
        }

        const nextPlots = synced.farmPlots.map((p, idx) =>
          idx === plotIndex
            ? {
                ...p,
                barnId: barn.id,
                raisedAnimals: Array.isArray(p.raisedAnimals) ? p.raisedAnimals : [],
              }
            : p
        );
        const focusedPlot = nextPlots[plotIndex];

        return {
          nextFarm: {
            ...synced,
            money: synced.money - cost,
            activeFarmIndex: plotIndex,
            farmName: focusedPlot.name,
            expansionLevel: focusedPlot.expansionLevel,
            gridWidth: focusedPlot.gridWidth,
            gridHeight: focusedPlot.gridHeight,
            plantedCrops: focusedPlot.plantedCrops,
            farmPlots: nextPlots,
          },
          sound: 'expand',
          toast: {
            text: existingBarn
              ? `Upgraded ${targetPlot.name} to ${barn.name} (${barn.capacity} stalls)!`
              : `Built ${barn.name} on ${targetPlot.name} (${barn.capacity} stalls) — Animals are now unlocked!`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleBuyAnimal = useCallback(
    (plotIndex: number, animalId: string, quantity: number) => {
      const animal = getEffectiveAnimalById(animalId, settings);
      if (!animal) return;
      const qty = Math.max(1, Math.min(24, Math.trunc(quantity)));
      const ts = Date.now();

      void ensureSignedInAndPersist(`buy_animal:${animalId}x${qty}@plot${plotIndex}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const targetPlot = synced.farmPlots[plotIndex];
        if (!targetPlot) return null;

        const barn = getBarnById(targetPlot.barnId);
        if (!barn) {
          return {
            nextFarm: current,
            toast: {
              text: 'Build a barn first before buying animals.',
              tone: 'warning',
            },
          };
        }

        if (!canBarnHouseAnimal(barn, animal)) {
          const minBarn = getMinBarnForTier(animal.minBarnTier);
          return {
            nextFarm: current,
            toast: {
              text: `${barn.name} can’t house ${animal.name} — requires ${minBarn.name} (Tier ${animal.minBarnTier}+).`,
              tone: 'warning',
            },
          };
        }

        const existingAnimals = Array.isArray(targetPlot.raisedAnimals)
          ? targetPlot.raisedAnimals
          : [];
        const openStalls = Math.max(0, barn.capacity - existingAnimals.length);
        if (openStalls < qty) {
          return {
            nextFarm: current,
            toast: {
              text: `${targetPlot.name}’s ${barn.name} only has ${openStalls} open ${
                openStalls === 1 ? 'stall' : 'stalls'
              }. Upgrade to a bigger barn!`,
              tone: 'warning',
            },
          };
        }

        const totalCost = animal.buyCost * qty;
        if (synced.money < totalCost) {
          return {
            nextFarm: current,
            toast: {
              text: `Need ${formatCurrency(totalCost - synced.money)} more to buy ${qty}× ${animal.name}.`,
              tone: 'warning',
            },
          };
        }

        const newAnimals: RaisedAnimal[] = Array.from({ length: qty }, (_, i) => ({
          id: `animal_${ts}_${i}_${Math.random().toString(36).slice(2, 6)}`,
          animalId: animal.id,
          boughtAt: ts,
        }));

        const nextPlots = synced.farmPlots.map((p, idx) =>
          idx === plotIndex
            ? {
                ...p,
                raisedAnimals: [...existingAnimals, ...newAnimals],
              }
            : p
        );
        const focusedPlot = nextPlots[plotIndex];

        return {
          nextFarm: {
            ...synced,
            money: synced.money - totalCost,
            activeFarmIndex: plotIndex,
            farmName: focusedPlot.name,
            expansionLevel: focusedPlot.expansionLevel,
            gridWidth: focusedPlot.gridWidth,
            gridHeight: focusedPlot.gridHeight,
            plantedCrops: focusedPlot.plantedCrops,
            farmPlots: nextPlots,
          },
          sound: 'buy',
          toast: {
            text: `Bought ${qty}× ${animal.name} for ${formatCurrency(totalCost)} — growing in ${targetPlot.name}’s ${barn.name}!`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleSellAnimal = useCallback(
    (plotIndex: number, animalInstanceId: string) => {
      const ts = Date.now();
      void ensureSignedInAndPersist(`sell_animal:${animalInstanceId}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const perks = getVillagePerkBonuses(synced);
        const targetPlot = synced.farmPlots[plotIndex];
        if (!targetPlot || !Array.isArray(targetPlot.raisedAnimals)) return null;

        const animal = targetPlot.raisedAnimals.find((a) => a.id === animalInstanceId);
        if (!animal) return null;
        const def = getEffectiveAnimalById(animal.animalId, settings);
        if (!def) return null;

        const state = getAnimalGrowthState(animal, settings, ts);
        if (!state.isMature) {
          return {
            nextFarm: current,
            toast: {
              text: `${def.name} is still growing — wait for full maturity to sell!`,
              tone: 'warning',
            },
          };
        }

        const live = getLiveAnimalSellPayout(def.id, settings, ts, perks);
        const nextMastery = normalizeMastery(synced.mastery);
        if (def.minBarnTier === 1) nextMastery.a1 += 1;
        else if (def.minBarnTier === 2) nextMastery.a2 += 1;
        else if (def.minBarnTier === 3) nextMastery.a3 += 1;
        else nextMastery.a4 += 1;

        const orderRes = applyTownOrderDeliveries(synced, settings, [
          { kind: 'animal', itemId: def.id, count: 1 },
        ]);
        if (orderRes.newlyReadyOrders.length > 0) {
          const neighbor = TOWN_NEIGHBORS_BY_ID.get(orderRes.newlyReadyOrders[0].neighborId);
          pushToast(
            `Town Order Ready for ${neighbor?.name || 'a neighbor'}! Open Orders to claim your bonus.`,
            'success'
          );
        }

        const nextPlots = synced.farmPlots.map((p, idx) =>
          idx === plotIndex
            ? {
                ...p,
                raisedAnimals: (p.raisedAnimals || []).filter((a) => a.id !== animalInstanceId),
              }
            : p
        );

        return {
          nextFarm: {
            ...synced,
            money: synced.money + live.payout,
            totalEarned: synced.totalEarned + live.payout,
            totalHarvests: synced.totalHarvests + 1,
            farmPlots: nextPlots,
            mastery: nextMastery,
            ...(orderRes.changed ? { townOrders: orderRes.nextTownOrders } : {}),
            ...(live.marketTrend === 'surge'
              ? { achievementStats: bumpAchievementStats(synced, { surgeSales: 1 }) }
              : {}),
          },
          sound: 'harvest',
          toast: {
            text:
              live.marketTrend === 'surge'
                ? `Sold mature ${def.name} for +${formatCurrency(live.payout)} (${live.marketPct}% High Demand)!`
                : `Sold mature ${def.name} for +${formatCurrency(live.payout)}!`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist, pushToast]
  );

  const handleSellAllMatureAnimals = useCallback(
    (plotIndex: number) => {
      const ts = Date.now();
      void ensureSignedInAndPersist(`sell_all_animals@plot${plotIndex}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const perks = getVillagePerkBonuses(synced);
        const targetPlot = synced.farmPlots[plotIndex];
        if (!targetPlot || !Array.isArray(targetPlot.raisedAnimals)) return null;

        let earnedTotal = 0;
        let soldCount = 0;
        let surgeCount = 0;
        const deliveries: DeliveryCredit[] = [];
        const remaining: RaisedAnimal[] = [];
        const nextMastery = normalizeMastery(synced.mastery);

        for (const animal of targetPlot.raisedAnimals) {
          const def = getEffectiveAnimalById(animal.animalId, settings);
          const state = getAnimalGrowthState(animal, settings, ts);
          if (def && state.isMature) {
            const live = getLiveAnimalSellPayout(def.id, settings, ts, perks);
            earnedTotal += live.payout;
            soldCount++;
            deliveries.push({ kind: 'animal', itemId: def.id, count: 1 });
            if (live.marketTrend === 'surge') surgeCount++;
            if (def.minBarnTier === 1) nextMastery.a1 += 1;
            else if (def.minBarnTier === 2) nextMastery.a2 += 1;
            else if (def.minBarnTier === 3) nextMastery.a3 += 1;
            else nextMastery.a4 += 1;
          } else {
            remaining.push(animal);
          }
        }

        if (soldCount === 0) return null;

        const orderRes = applyTownOrderDeliveries(synced, settings, deliveries);
        if (orderRes.newlyReadyOrders.length === 1) {
          const neighbor = TOWN_NEIGHBORS_BY_ID.get(orderRes.newlyReadyOrders[0].neighborId);
          pushToast(
            `Town Order Ready for ${neighbor?.name || 'a neighbor'}! Open Orders to claim your bonus.`,
            'success'
          );
        } else if (orderRes.newlyReadyOrders.length > 1) {
          pushToast(
            `${orderRes.newlyReadyOrders.length} Town Orders Ready! Open Orders to deliver & claim.`,
            'success'
          );
        }

        const nextPlots = synced.farmPlots.map((p, idx) =>
          idx === plotIndex
            ? {
                ...p,
                raisedAnimals: remaining,
              }
            : p
        );

        return {
          nextFarm: {
            ...synced,
            money: synced.money + earnedTotal,
            totalEarned: synced.totalEarned + earnedTotal,
            totalHarvests: synced.totalHarvests + soldCount,
            farmPlots: nextPlots,
            mastery: nextMastery,
            ...(orderRes.changed ? { townOrders: orderRes.nextTownOrders } : {}),
            ...(surgeCount > 0
              ? { achievementStats: bumpAchievementStats(synced, { surgeSales: surgeCount }) }
              : {}),
          },
          sound: 'harvest',
          toast: {
            text: `Sold ${soldCount} mature ${
              soldCount === 1 ? 'animal' : 'animals'
            } for +${formatCurrency(earnedTotal)}!`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist, pushToast]
  );

  const handleReleaseAnimal = useCallback(
    (plotIndex: number, animalInstanceId: string) => {
      void ensureSignedInAndPersist(`release_animal:${animalInstanceId}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const targetPlot = synced.farmPlots[plotIndex];
        if (!targetPlot || !Array.isArray(targetPlot.raisedAnimals)) return null;
        if (!targetPlot.raisedAnimals.some((a) => a.id === animalInstanceId)) return null;

        const nextPlots = synced.farmPlots.map((p, idx) =>
          idx === plotIndex
            ? {
                ...p,
                raisedAnimals: (p.raisedAnimals || []).filter((a) => a.id !== animalInstanceId),
              }
            : p
        );

        return {
          nextFarm: {
            ...synced,
            farmPlots: nextPlots,
          },
          toast: { text: 'Released immature animal from barn ($0 earned).', tone: 'warning' },
        };
      });
    },
    [ensureSignedInAndPersist]
  );

  const handleBuyFeed = useCallback(
    (feedId: string, quantity: number) => {
      const feedDef = FEED_CATALOG.find((f) => f.id === feedId);
      if (!feedDef) return;
      const feed = getEffectiveFeed(feedDef, settings);
      const totalCost = feed.price * quantity;

      void ensureSignedInAndPersist(`buy_feed:${feedId}x${quantity}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        if (!hasAnyBarn(synced)) {
          return {
            nextFarm: synced,
            toast: { text: 'Build a barn first before buying animal feed.', tone: 'warning' },
          };
        }
        if (!isFeedUnlocked(synced, feed)) {
          return {
            nextFarm: synced,
            toast: {
              text: `Unlock ${feed.name} first for ${formatCurrency(feed.unlockCost)}.`,
              tone: 'warning',
            },
          };
        }
        if (synced.money < totalCost) {
          return {
            nextFarm: synced,
            toast: { text: 'Save more coins to purchase this feed.', tone: 'warning' },
          };
        }
        setSelectedFeedId(feedId);
        return {
          nextFarm: {
            ...synced,
            money: synced.money - totalCost,
            feedInventory: {
              ...(synced.feedInventory || {}),
              [feedId]: (synced.feedInventory?.[feedId] || 0) + quantity,
            },
          },
          sound: 'buy',
          toast: {
            text: `Bought ${quantity}× ${feed.name} for ${formatCurrency(totalCost)}.`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleUnlockFeed = useCallback(
    (feedId: string) => {
      const feedDef = FEED_CATALOG.find((f) => f.id === feedId);
      if (!feedDef) return;
      const feed = getEffectiveFeed(feedDef, settings);
      if (feed.unlockCost <= 0) return;

      void ensureSignedInAndPersist(`unlock_feed:${feedId}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        if (!hasAnyBarn(synced)) {
          return {
            nextFarm: synced,
            toast: { text: 'Build a barn first to unlock animal feed.', tone: 'warning' },
          };
        }
        if (isFeedUnlocked(synced, feed)) return null;
        if (synced.money < feed.unlockCost) {
          return {
            nextFarm: synced,
            toast: {
              text: `Need ${formatCurrency(feed.unlockCost - synced.money)} more to unlock ${feed.name}.`,
              tone: 'warning',
            },
          };
        }
        return {
          nextFarm: {
            ...synced,
            money: synced.money - feed.unlockCost,
            unlockedFeeds: Array.from(new Set([...(synced.unlockedFeeds || []), feed.id])),
          },
          sound: 'reward',
          toast: {
            text: `Unlocked ${feed.name}! You can now purchase it in the Feed shop.`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleApplyFeed = useCallback(
    (plotIndex: number, feedId: string, animalInstanceId?: string) => {
      const feedDef = FEED_CATALOG.find((f) => f.id === feedId);
      if (!feedDef) return;
      const feed = getEffectiveFeed(feedDef, settings);

      void ensureSignedInAndPersist(`apply_feed:${feedId}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const owned = synced.feedInventory?.[feedId] || 0;
        if (owned <= 0) {
          return {
            nextFarm: synced,
            toast: { text: `No ${feed.name} left — buy more in the Shop.`, tone: 'warning' },
          };
        }

        const targetPlot = synced.farmPlots[plotIndex];
        if (!targetPlot || !getBarnById(targetPlot.barnId)) {
          return {
            nextFarm: synced,
            toast: { text: 'No barn on this farm to feed animals.', tone: 'warning' },
          };
        }

        const nowTs = Date.now();

        let affected = 0;
        let blockedByCap = false;
        const nextAnimals = (targetPlot.raisedAnimals || []).map((animal) => {
          const isTarget = feed.appliesToAll || animal.id === animalInstanceId;
          if (!isTarget) return animal;

          const state = getAnimalGrowthState(animal, settings, nowTs);
          if (state.isMature) return animal;

          if ((animal.feedsApplied?.length || 0) >= MAX_FEEDS_PER_ANIMAL) {
            blockedByCap = true;
            return animal;
          }

          affected++;
          const newSpeed = Math.min(10, Math.max(animal.speedMultiplier || 1, feed.speedMultiplier));
          const boostedProgress = Math.min(1, state.progress + feed.instantBoostPct / 100);
          return {
            ...animal,
            boughtAt: nowTs,
            speedMultiplier: newSpeed,
            bonusProgress: boostedProgress,
            feedsApplied: Array.from(new Set([...(animal.feedsApplied || []), feed.id])),
          };
        });

        if (affected === 0) {
          return {
            nextFarm: synced,
            toast: {
              text: blockedByCap
                ? 'Those growing animals already have feed applied (max 1 feed per animal).'
                : 'No untreated growing animals in this barn needed feed right now.',
              tone: 'warning',
            },
          };
        }

        const nextPlots = synced.farmPlots.map((p, idx) =>
          idx === plotIndex ? { ...p, raisedAnimals: nextAnimals } : p
        );
        const nextFeedInventory = { ...(synced.feedInventory || {}) };
        if (owned - 1 > 0) {
          nextFeedInventory[feedId] = owned - 1;
        } else {
          delete nextFeedInventory[feedId];
        }

        return {
          nextFarm: {
            ...synced,
            feedInventory: nextFeedInventory,
            farmPlots: nextPlots,
            achievementStats: bumpAchievementStats(synced, { feedsUsed: 1 }),
          },
          sound: 'chemical',
          toast: {
            text: `Fed ${feed.name} to ${affected} ${
              affected === 1 ? 'animal' : 'animals'
            } (${feed.speedMultiplier}× speed)!`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleClaimDailyReward = useCallback(() => {
    const todayKey = getTodayDateKey();
    const adventure = getDailyAdventureForDate(todayKey);

    void ensureSignedInAndPersist('claim_daily_reward', (current) => {
      const adv = ensureTodayAdventure(current.dailyAdventure, todayKey);
      if (adv.rewardClaimed || !adv.completedSteps.every(Boolean)) return null;

      const perks = getVillagePerkBonuses(current);
      const netWorth = computeFarmNetWorth(current, settings, Date.now(), perks.extraWitherMs);
      const rewardMoney = computeDailyRewardMoney(netWorth.total, settings);

      const nextSeeds = { ...current.seedInventory };
      for (const [sid, qty] of Object.entries(adventure.rewardSeeds)) {
        nextSeeds[sid] = (nextSeeds[sid] || 0) + qty;
      }
      const nextChems = { ...current.chemicalInventory };
      for (const [cid, qty] of Object.entries(adventure.rewardChemicals)) {
        nextChems[cid] = (nextChems[cid] || 0) + qty;
      }

      return {
        nextFarm: {
          ...current,
          money: current.money + rewardMoney,
          totalEarned: current.totalEarned + rewardMoney,
          seedInventory: nextSeeds,
          chemicalInventory: nextChems,
          adventureStreak: (current.adventureStreak || 0) + 1,
          dailyAdventure: {
            ...adv,
            rewardClaimed: true,
          },
        },
        sound: 'reward',
        toast: {
          text: `Daily Tasks Complete! Earned ${formatCurrency(rewardMoney)} (1/50 of Net Worth) + bonus supplies!`,
          tone: 'success',
        },
      };
    });
  }, [settings, ensureSignedInAndPersist]);

  const handleClaimAchievement = useCallback(
    (achievementId: string) => {
      void ensureSignedInAndPersist(`claim_achievement:${achievementId}`, (current) => {
        const evaluated = evaluateAllAchievements(current, settings);
        const match = evaluated.find((entry) => entry.def.id === achievementId);
        if (!match || !match.isClaimable) return null;

        const reward = match.def.rewardMoney;
        const nextClaimed = Array.from(
          new Set([...(current.claimedAchievements || []), achievementId])
        );

        return {
          nextFarm: {
            ...current,
            money: current.money + reward,
            totalEarned: current.totalEarned + reward,
            claimedAchievements: nextClaimed,
          },
          sound: 'reward',
          toast: {
            text: `Achievement Claimed: ${match.def.title} (+${formatCurrency(reward)})!`,
            tone: 'success',
          },
        };
      });
    },
    [ensureSignedInAndPersist, settings]
  );

  const handleClaimAllAchievements = useCallback(() => {
    void ensureSignedInAndPersist('claim_achievement:all', (current) => {
      const claimable = getClaimableAchievements(current, settings);
      if (claimable.length === 0) return null;

      const totalReward = claimable.reduce((sum, entry) => sum + entry.def.rewardMoney, 0);
      const nextClaimed = Array.from(
        new Set([
          ...(current.claimedAchievements || []),
          ...claimable.map((entry) => entry.def.id),
        ])
      );

      return {
        nextFarm: {
          ...current,
          money: current.money + totalReward,
          totalEarned: current.totalEarned + totalReward,
          claimedAchievements: nextClaimed,
        },
        sound: 'reward',
        toast: {
          text: `Claimed ${claimable.length} ${
            claimable.length === 1 ? 'achievement' : 'achievements'
          } for +${formatCurrency(totalReward)}!`,
          tone: 'success',
        },
      };
    });
  }, [ensureSignedInAndPersist, settings]);

  const handleDeliverTownOrder = useCallback(
    (orderId: string) => {
      void ensureSignedInAndPersist(`deliver_order:${orderId}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const base = ensureTownOrders(synced, settings);
        const idx = base.orders.findIndex((o) => o.id === orderId);
        if (idx === -1) return null;

        const order = base.orders[idx];
        if (!isOrderReadyToDeliver(order)) {
          return {
            nextFarm: current,
            toast: {
              text: 'Harvest or sell the remaining items first to complete this order.',
              tone: 'warning',
            },
          };
        }

        const prevStars = base.stars;
        const nextStars = prevStars + order.rewardStars;
        const newlyUnlockedPerk = VILLAGE_PERKS.find(
          (p) => prevStars < p.requiredStars && nextStars >= p.requiredStars
        );

        const nextChems = { ...synced.chemicalInventory };
        const nextFeeds = { ...(synced.feedInventory || {}) };
        let bonusItemText = '';
        if (order.rewardItemKind === 'chemical' && order.rewardItemId && order.rewardItemQty) {
          nextChems[order.rewardItemId] =
            (nextChems[order.rewardItemId] || 0) + order.rewardItemQty;
          const chemName =
            CHEMICAL_CATALOG.find((c) => c.id === order.rewardItemId)?.name || order.rewardItemId;
          bonusItemText = ` + ${order.rewardItemQty}× ${chemName}`;
        } else if (order.rewardItemKind === 'feed' && order.rewardItemId && order.rewardItemQty) {
          nextFeeds[order.rewardItemId] =
            (nextFeeds[order.rewardItemId] || 0) + order.rewardItemQty;
          const feedName =
            FEED_CATALOG.find((f) => f.id === order.rewardItemId)?.name || order.rewardItemId;
          bonusItemText = ` + ${order.rewardItemQty}× ${feedName}`;
        }

        const excludedNeighbors = new Set(base.orders.map((o) => o.neighborId));
        const replacement = generateTownOrder(
          synced,
          settings,
          base.nextSeq,
          excludedNeighbors,
          hasAnyBarn(synced) && idx === MAX_ACTIVE_TOWN_ORDERS - 1
        );
        const nextOrders = base.orders.map((o, i) => (i === idx ? replacement : o));
        const neighbor = TOWN_NEIGHBORS_BY_ID.get(order.neighborId);

        if (newlyUnlockedPerk) {
          pushToast(
            `Village Perk Unlocked: ${newlyUnlockedPerk.title}! ${newlyUnlockedPerk.description}`,
            'success'
          );
        }

        return {
          nextFarm: {
            ...synced,
            money: synced.money + order.rewardMoney,
            totalEarned: synced.totalEarned + order.rewardMoney,
            chemicalInventory: nextChems,
            ...(Object.keys(nextFeeds).length > 0 ? { feedInventory: nextFeeds } : {}),
            townOrders: {
              stars: nextStars,
              completedCount: base.completedCount + 1,
              nextSeq: base.nextSeq + 1,
              orders: nextOrders,
            },
          },
          sound: 'reward',
          toast: {
            text: `Delivered to ${neighbor?.name || 'Neighbor'}! +${formatCurrency(
              order.rewardMoney
            )}${bonusItemText} & +${order.rewardStars}★`,
            tone: 'success',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist, pushToast]
  );

  const handleSkipTownOrder = useCallback(
    (orderId: string) => {
      void ensureSignedInAndPersist(`skip_order:${orderId}`, (current) => {
        const synced = syncActivePlotToFarm(current);
        const nextTownOrders = skipTownOrderById(synced, settings, orderId);
        if (!nextTownOrders) return null;
        return {
          nextFarm: {
            ...synced,
            townOrders: nextTownOrders,
          },
          sound: 'plant',
          toast: {
            text: 'Swapped in a fresh neighbor request!',
            tone: 'default',
          },
        };
      });
    },
    [settings, ensureSignedInAndPersist]
  );

  const handleSaveFarmPreferences = useCallback(
    async (farmName: string, soundEnabled: boolean, showTimers: boolean) => {
      await ensureSignedInAndPersist('save_preferences', (current) => ({
        nextFarm: {
          ...current,
          farmName,
          preferences: { soundEnabled, showTimers },
        },
        toast: { text: 'Farm settings saved!', tone: 'success' },
      }));
    },
    [ensureSignedInAndPersist]
  );

  const handleResetMyFarm = useCallback(async () => {
    await ensureSignedInAndPersist('reset_farm', (current) => ({
      nextFarm: createDefaultFarm(current.ownerId, user?.displayName),
      toast: { text: 'Your farm has been reset to a fresh 4×4 plot.', tone: 'default' },
    }));
  }, [ensureSignedInAndPersist, user?.displayName]);

  const handleSaveGlobalSettings = useCallback(
    async (next: GlobalGameSettings) => {
      if (!auth.currentUser || !isAdmin) return;
      try {
        debugLog('info', 'firestore', 'Saving global gameSettings', {
          globalGrowthRate: next.globalGrowthRate,
          updatedBy: next.updatedBy,
        });
        await setDoc(doc(db, 'gameSettings', 'global'), next);
        pushToast('Global settings updated live for all players!', 'success');
      } catch (err) {
        const info = buildFirestoreErrorInfo(err, OperationType.WRITE, 'gameSettings/global');
        debugLog('error', 'firestore', 'Failed to save global gameSettings', info);
        setSyncError(`Failed to save global settings (${info.code || info.error}).`);
        handleFirestoreError(err, OperationType.WRITE, 'gameSettings/global');
      }
    },
    [isAdmin, pushToast]
  );

  const handleToggleUserAdminRole = useCallback(
    async (target: UserAccount) => {
      if (!auth.currentUser || !isAdmin) return;
      if (target.email === BOOTSTRAP_ADMIN_EMAIL || target.uid === auth.currentUser.uid) {
        return;
      }
      const nextRole = target.role === 'admin' ? 'player' : 'admin';
      try {
        await updateDoc(doc(db, 'users', target.uid), {
          role: nextRole,
          updatedAt: Date.now(),
        });
        pushToast(
          `${target.displayName || target.email} is now ${
            nextRole === 'admin' ? 'an Administrator' : 'a Player'
          }.`,
          'success'
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
      }
    },
    [isAdmin, pushToast]
  );

  const handleInstallPwa = useCallback(async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }, [installPrompt]);

  const buildCurrentSnapshotContext = useCallback((): DebugSnapshotContext => {
    const nowTs = Date.now();
    const cropGrowthPreview = farmRef.current.plantedCrops.map((crop) => ({
      ...crop,
      computedGrowth: getCropGrowthState(crop, settings, nowTs),
    }));
    const activePlot = farmRef.current.farmPlots[farmRef.current.activeFarmIndex];
    const animalsGrowthPreview = (activePlot?.raisedAnimals || []).map((animal) => ({
      ...animal,
      computedGrowth: getAnimalGrowthState(animal, settings, nowTs),
    }));

    return {
      appVersion: APP_VERSION,
      firebaseConfigSummary: getSafeFirebaseConfigSummary(),
      authState: {
        authReady,
        isSignedIn: Boolean(user),
        uid: user?.uid || null,
        emailVerified: user?.emailVerified ?? null,
        isAdmin,
        userAccountRole: userAccount?.role || null,
        providerIds: user?.providerData?.map((p) => p.providerId) || [],
      },
      syncState: {
        farmLoaded,
        inFlightWrites: inFlightWritesRef.current,
        lastWriteSuccessAt: lastWriteSuccessAt
          ? new Date(lastWriteSuccessAt).toISOString()
          : null,
        lastSyncError: syncError,
        authBannerMessage: authBanner?.message || null,
      },
      uiState: {
        activeTab,
        shopSubTab,
        activeTool,
        selectedSeedId,
        selectedChemicalId,
        rotated,
      },
      farmState: {
        ...farmRef.current,
        plantedCropsWithGrowth: cropGrowthPreview,
        activePlotAnimalsWithGrowth: animalsGrowthPreview,
      },
      globalSettings: settings,
    };
  }, [
    authReady,
    user,
    isAdmin,
    userAccount?.role,
    farmLoaded,
    lastWriteSuccessAt,
    syncError,
    authBanner?.message,
    activeTab,
    shopSubTab,
    activeTool,
    selectedSeedId,
    selectedChemicalId,
    rotated,
    settings,
  ]);

  // Keep ambient Cloud Logging context synced with live auth, UI, and farm state
  useEffect(() => {
    setDebugContext({
      appVersion: APP_VERSION,
      buildHash: __BUILD_HASH__,
      uid: user?.uid || null,
      isSignedIn: Boolean(user),
      isAdmin,
      userAccountRole: userAccount?.role || null,
      emailVerified: user?.emailVerified ?? null,
      farmLoaded,
      activeTab,
      activeTool,
      activeFarmIndex: farm.activeFarmIndex,
      farmCount: farm.farmPlots.length,
      money: farm.money,
    });
  }, [
    user,
    isAdmin,
    userAccount?.role,
    farmLoaded,
    activeTab,
    activeTool,
    farm.activeFarmIndex,
    farm.farmPlots.length,
    farm.money,
  ]);

  // Register diagnostic snapshot provider so errors and manual triggers stream full state to Cloud Logging
  useEffect(() => {
    return registerDebugSnapshotProvider(buildCurrentSnapshotContext);
  }, [buildCurrentSnapshotContext]);

  // Automatically stream one diagnostic snapshot per sign-in once the player's farm loads
  const initialSnapshotUidRef = useRef<string | null>(null);
  useEffect(() => {
    if (!user?.uid || !farmLoaded) {
      if (!user) {
        initialSnapshotUidRef.current = null;
      }
      return;
    }
    if (initialSnapshotUidRef.current === user.uid) return;
    initialSnapshotUidRef.current = user.uid;
    void streamDiagnosticSnapshot('farm_loaded');
  }, [user, farmLoaded]);

  const createCurrentDebugJson = useCallback(async () => {
    return buildDebugReport(buildCurrentSnapshotContext());
  }, [buildCurrentSnapshotContext]);

  const handleSendDiagnosticSnapshot = useCallback(async () => {
    const ok = await streamDiagnosticSnapshot('manual_settings_button');
    if (ok) {
      pushToast('Diagnostic snapshot streamed to Cloud Logging!', 'success');
    } else {
      pushToast('Snapshot queued — it will stream to Cloud Logging once back online.', 'warning');
    }
  }, [pushToast]);

  const handleDownloadDebugFile = useCallback(async () => {
    const json = await createCurrentDebugJson();
    const filename = triggerDebugFileDownload(json);
    pushToast(`Downloaded debug report: ${filename}`, 'success');
  }, [createCurrentDebugJson, pushToast]);

  const handleCopyDebugReport = useCallback(async () => {
    const json = await createCurrentDebugJson();
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(json);
      pushToast('Copied full debug report to clipboard!', 'success');
    } else {
      triggerDebugFileDownload(json);
      pushToast('Clipboard unavailable — downloaded debug file instead.', 'default');
    }
  }, [createCurrentDebugJson, pushToast]);

  const handleClearDebugLogs = useCallback(() => {
    clearDebugLogs();
    setSyncError(null);
    pushToast('Local debug log view cleared.', 'default');
  }, [pushToast]);

  // Compact daily adventure banner metrics
  const todayKey = getTodayDateKey();
  const todayAdventure = getDailyAdventureForDate(todayKey);
  const todayProgress = ensureTodayAdventure(farm.dailyAdventure, todayKey);
  const activeStepIdx = todayProgress.completedSteps.findIndex((d) => !d);
  const allStepsDone = activeStepIdx === -1;
  const adventureReadyToClaim = allStepsDone && !todayProgress.rewardClaimed;

  const achievementNetWorthTick = Math.floor(now / 5000);
  const claimableAchievementsCount = useMemo(
    () => getClaimableAchievements(farm, settings, now).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [farm, settings, achievementNetWorthTick]
  );
  const achievementsReadyCount =
    claimableAchievementsCount + (adventureReadyToClaim ? 1 : 0);

  const readyTownOrdersCount = useMemo(
    () => getReadyTownOrdersCount(farm, settings),
    [farm, settings]
  );

  const totalReadyAnimals = useMemo(() => {
    let ready = 0;
    for (const plot of farm.farmPlots || []) {
      if (!plot.barnId || !Array.isArray(plot.raisedAnimals)) continue;
      for (const animal of plot.raisedAnimals) {
        if (getAnimalGrowthState(animal, settings, now).isMature) {
          ready++;
        }
      }
    }
    return ready;
  }, [farm.farmPlots, settings, now]);

  // Compute upcoming harvest maturity waves across all owned farms whenever farm plots or settings change
  const scheduledHarvestWaves = useMemo<HarvestWave[]>(
    () => computeUpcomingHarvestWaves(farm, settings, Date.now()),
    [farm.farmPlots, farm.townOrders?.stars, settings]
  );

  const nextHarvestWave = useMemo<HarvestWave | null>(
    () => scheduledHarvestWaves.find((w) => w.at > now) || null,
    [scheduledHarvestWaves, now]
  );

  // Detect active Web Push subscription on this device when auth state changes
  useEffect(() => {
    let active = true;
    lastSyncedPushSigRef.current = '';
    if (!user) {
      setPushEnabled(false);
      return;
    }
    void (async () => {
      const sub = await getActivePushSubscription();
      if (!active) return;
      const granted =
        typeof Notification !== 'undefined' && Notification.permission === 'granted';
      setPushEnabled(Boolean(sub && granted));
    })();
    return () => {
      active = false;
    };
  }, [user]);

  // Sync upcoming harvest waves to the server so background push notifications fire even when the app is closed
  useEffect(() => {
    if (!user || !farmLoaded || !pushEnabled) return;
    const sig = `${user.uid}|${scheduledHarvestWaves
      .map((w) => `${w.at}:${w.count}:${w.cropName}:${w.farmName}`)
      .join(',')}`;
    if (sig === lastSyncedPushSigRef.current) return;

    const timer = window.setTimeout(() => {
      lastSyncedPushSigRef.current = sig;
      void syncHarvestPushSchedule(user, scheduledHarvestWaves, lastLocalNotifiedAtRef.current);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [user, farmLoaded, pushEnabled, scheduledHarvestWaves]);

  // Instant local service-worker notification when a crop matures while the tab is open in the background
  useEffect(() => {
    if (!user || !farmLoaded || !pushEnabled) return;
    if (typeof document === 'undefined' || document.visibilityState !== 'hidden') return;

    const dueWaves = scheduledHarvestWaves.filter(
      (w) => w.at <= now && w.at > lastLocalNotifiedAtRef.current
    );
    if (dueWaves.length === 0) return;

    const latestDue = dueWaves[dueWaves.length - 1];
    lastLocalNotifiedAtRef.current = latestDue.at;
    void showLocalHarvestNotification(latestDue);

    const remaining = scheduledHarvestWaves.filter((w) => w.at > latestDue.at);
    lastSyncedPushSigRef.current = `${user.uid}|${remaining
      .map((w) => `${w.at}:${w.count}:${w.cropName}:${w.farmName}`)
      .join(',')}`;
    void syncHarvestPushSchedule(user, remaining, latestDue.at);
  }, [user, farmLoaded, pushEnabled, scheduledHarvestWaves, now]);

  const handleEnablePush = useCallback(async () => {
    if (!user) {
      pushToast('Sign in with Google first to enable harvest notifications.', 'warning');
      return;
    }
    setPushBusy(true);
    try {
      const waves = computeUpcomingHarvestWaves(farmRef.current, settings, Date.now());
      const result = await subscribeToHarvestPush(user, waves);
      if (result.ok) {
        setPushEnabled(true);
        lastSyncedPushSigRef.current = `${user.uid}|${waves
          .map((w) => `${w.at}:${w.count}:${w.cropName}:${w.farmName}`)
          .join(',')}`;
        pushToast(result.message, 'success');
      } else {
        pushToast(result.message, 'warning');
      }
    } finally {
      setPushBusy(false);
    }
  }, [user, settings, pushToast]);

  const handleDisablePush = useCallback(async () => {
    setPushBusy(true);
    try {
      const result = await unsubscribeFromHarvestPush(user);
      if (result.ok) {
        setPushEnabled(false);
        lastSyncedPushSigRef.current = '';
        pushToast(result.message, 'default');
      } else {
        pushToast(result.message, 'warning');
      }
    } finally {
      setPushBusy(false);
    }
  }, [user, pushToast]);

  const handleSendTestPush = useCallback(async () => {
    if (!user) return;
    setPushBusy(true);
    try {
      const result = await sendTestPushNotification(user);
      pushToast(result.message, result.ok ? 'success' : 'warning');
    } finally {
      setPushBusy(false);
    }
  }, [user, pushToast]);

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand-lockup" onClick={() => setActiveTab('farm')}>
          <img src="/icon-192.png" alt="Mimi's Farm" className="brand-icon" />
          <div>
            <span className="brand-name">Mimi&apos;s Farm</span>
            {isAdmin && (
              <span className="brand-role-chip">
                <Shield size={11} /> Admin
              </span>
            )}
          </div>
        </div>

        <nav className="desktop-nav" aria-label="Main navigation">
          <button
            id="nav-farm"
            type="button"
            className={`nav-link ${activeTab === 'farm' ? 'active' : ''}`}
            onClick={() => setActiveTab('farm')}
          >
            <Sprout size={17} /> Farm
          </button>
          <button
            id="nav-barns"
            type="button"
            className={`nav-link ${activeTab === 'barns' ? 'active' : ''}`}
            onClick={() => setActiveTab('barns')}
          >
            <Home size={17} /> Barns
            {totalReadyAnimals > 0 && (
              <span className="nav-dot" aria-label={`${totalReadyAnimals} animals ready`} />
            )}
          </button>
          <button
            id="nav-shop"
            type="button"
            className={`nav-link ${activeTab === 'shop' ? 'active' : ''}`}
            onClick={() => setActiveTab('shop')}
          >
            <ShoppingBag size={17} /> Garden Shop
          </button>
          <button
            id="nav-orders"
            type="button"
            className={`nav-link ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <ClipboardList size={17} /> Orders
            {readyTownOrdersCount > 0 && (
              <span
                className="nav-count-badge"
                aria-label={`${readyTownOrdersCount} orders ready to deliver`}
              >
                {readyTownOrdersCount}
              </span>
            )}
          </button>
          <button
            id="nav-adventure"
            type="button"
            className={`nav-link ${activeTab === 'adventure' ? 'active' : ''}`}
            onClick={() => setActiveTab('adventure')}
          >
            <Trophy size={17} /> Achievements
            {achievementsReadyCount > 0 && (
              <span
                className="nav-count-badge"
                aria-label={`${achievementsReadyCount} rewards ready to claim`}
              >
                {achievementsReadyCount}
              </span>
            )}
          </button>
          <button
            id="nav-settings"
            type="button"
            className={`nav-link ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <SettingsIcon size={17} /> Settings
          </button>
        </nav>

        <div className="top-bar-right">
          <button
            id="btn-open-guide"
            type="button"
            className="guide-top-btn"
            onClick={() => setIsGuideOpen(true)}
            title="Mimi's Farm Guide & How to Play"
            aria-label="Open Mimi's Farm Guide"
          >
            <span className="guide-top-mimi-avatar" aria-hidden="true">
              <MimiArtwork variant="portrait" mood="guide" size={20} />
            </span>
            <span className="guide-top-btn-label">Mimi&apos;s Guide</span>
          </button>

          <div className="coin-pill" title="Available coins">
            <span className="coin-glyph" aria-hidden="true">
              $
            </span>
            <span className="coin-amount">{Math.round(farm.money).toLocaleString('en-US')}</span>
          </div>

          {installPrompt && !isInstalledPwa && (
            <button
              type="button"
              className="btn btn-soft btn-sm hide-mobile"
              onClick={handleInstallPwa}
              title="Install Mimi's Farm App"
            >
              <Download size={15} /> Install
            </button>
          )}

          {authReady &&
            (user ? (
              <button
                type="button"
                className={`account-chip ${activeTab === 'settings' ? 'active' : ''}`}
                onClick={() => setActiveTab('settings')}
                title="Account & Settings"
                aria-label="Open Account and Settings"
              >
                <span className="avatar-mini">
                  {(user.displayName || user.email || 'F').charAt(0).toUpperCase()}
                </span>
                <span className="hide-mobile">
                  {(user.displayName || 'Farmer').split(' ')[0]}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={`header-settings-btn ${activeTab === 'settings' ? 'active' : ''}`}
                  onClick={() => setActiveTab('settings')}
                  title="Settings"
                  aria-label="Open Settings"
                >
                  <SettingsIcon size={17} />
                </button>
                <button
                  id="btn-header-sign-in"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleSignIn}
                >
                  <LogIn size={15} /> Sign in
                </button>
              </>
            ))}
        </div>
      </header>

      {authBanner && (
        <div className="auth-alert-banner" role="alert">
          <span>{authBanner.message}</span>
          {authBanner.showExternalLink && (
            <a
              href={getStandaloneBrowserUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary btn-sm"
            >
              Open in Browser to Sign In <ExternalLink size={14} />
            </a>
          )}
        </div>
      )}

      {syncError && (
        <div className="sync-alert-banner" role="alert">
          <span className="sync-alert-text">
            <AlertTriangle size={16} /> {syncError}
          </span>
          <div className="sync-alert-actions">
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={handleSendDiagnosticSnapshot}
            >
              Send Snapshot
            </button>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setSyncError(null)}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {!user && authReady && (
        <div className="preview-sign-in-strip">
          <div className="preview-sign-in-mimi">
            <span className="mimi-avatar-frame is-sm" aria-hidden="true">
              <MimiArtwork variant="portrait" mood="wave" size={32} />
            </span>
            <span>
              <strong>Mimi:</strong> &ldquo;Hi there! Feel free to try out my starter plot — sign in
              with Google whenever you&apos;re ready to save our farm together!&rdquo;
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleSignIn}
          >
            Sign in with Google
          </button>
        </div>
      )}

      <main className="main-content">
        {/* Compact Daily Adventure Tracker Banner on Farm Tab (hidden once completed & claimed) */}
        {activeTab === 'farm' && !todayProgress.rewardClaimed && (
          <div
            className={`daily-ribbon ${adventureReadyToClaim ? 'is-ready' : ''}`}
            onClick={() => setActiveTab('adventure')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && setActiveTab('adventure')}
          >
            <div className="daily-ribbon-left">
              <span className="daily-ribbon-mimi" aria-hidden="true">
                <MimiArtwork
                  variant="portrait"
                  mood={adventureReadyToClaim ? 'cheer' : 'happy'}
                  size={30}
                />
              </span>
              <span className="daily-ribbon-badge">
                <Compass size={14} /> Mimi&apos;s Daily Chores
              </span>
              <strong>{todayAdventure.title}</strong>
              <span className="daily-ribbon-step">
                {adventureReadyToClaim
                  ? 'All steps checked off — tap to claim Mimi’s daily reward!'
                  : `Step ${activeStepIdx + 1}/${todayAdventure.steps.length}: ${
                      todayAdventure.steps[activeStepIdx].instruction
                    } (${todayProgress.stepCounts[activeStepIdx]}/${
                      todayAdventure.steps[activeStepIdx].target
                    })`}
              </span>
            </div>
            <span className="daily-ribbon-cta">
              {adventureReadyToClaim ? (
                <>
                  <Sparkles size={15} /> Claim Reward
                </>
              ) : (
                `${todayProgress.completedSteps.filter(Boolean).length}/${
                  todayAdventure.steps.length
                } Done →`
              )}
            </span>
          </div>
        )}

        {activeTab === 'farm' && (
          <FarmGrid
            farm={farm}
            settings={settings}
            now={now}
            activeTool={activeTool}
            onSelectTool={setActiveTool}
            selectedSeedId={selectedSeedId}
            onSelectSeedId={(id) => {
              setSelectedSeedId(id);
              setActiveTool('plant');
            }}
            selectedChemicalId={selectedChemicalId}
            onSelectChemicalId={(id) => {
              setSelectedChemicalId(id);
              setActiveTool('chemical');
            }}
            rotated={rotated}
            onToggleRotate={() => setRotated((r) => !r)}
            onPlant={handlePlant}
            onPlantAll={handlePlantAll}
            onHarvest={handleHarvest}
            onHarvestAll={handleHarvestAll}
            onUproot={handleUproot}
            onClearWithered={handleClearWithered}
            onClearAllWithered={handleClearAllWithered}
            onApplyChemical={handleApplyChemical}
            onCompostSoil={handleCompostSoil}
            onSwitchFarm={(idx) => handleSwitchFarm(idx, false)}
            onOpenShop={(sub) => {
              if (sub) setShopSubTab(sub);
              setActiveTab('shop');
            }}
            onOpenGuide={() => setIsGuideOpen(true)}
            floatingCoins={floatingCoins}
          />
        )}

        {activeTab === 'barns' && (
          <BarnYard
            farm={farm}
            settings={settings}
            now={now}
            selectedPlotIndex={selectedBarnPlotIdx}
            onSelectPlotIndex={setSelectedBarnPlotIdx}
            selectedFeedId={selectedFeedId}
            onSelectFeedId={setSelectedFeedId}
            onApplyFeed={handleApplyFeed}
            onSellAnimal={handleSellAnimal}
            onSellAllMatureAnimals={handleSellAllMatureAnimals}
            onReleaseAnimal={handleReleaseAnimal}
            onOpenShop={(sub, targetPlotIndex) => {
              if (typeof targetPlotIndex === 'number') {
                setSelectedBarnPlotIdx(targetPlotIndex);
              }
              setShopSubTab(sub);
              setActiveTab('shop');
            }}
          />
        )}

        {activeTab === 'shop' && (
          <GardenShop
            farm={farm}
            settings={settings}
            now={now}
            initialSubTab={shopSubTab}
            preferredBarnPlotIdx={selectedBarnPlotIdx}
            onBuySeed={handleBuySeed}
            onUnlockSeed={handleUnlockSeed}
            onBuyChemical={handleBuyChemical}
            onUnlockChemical={handleUnlockChemical}
            onBuyFeed={handleBuyFeed}
            onUnlockFeed={handleUnlockFeed}
            onExpandLand={handleExpandLand}
            onBuyFarm={handleBuyFarm}
            onBuyBarn={(plotIndex, barnId) => {
              setSelectedBarnPlotIdx(plotIndex);
              handleBuyBarn(plotIndex, barnId);
            }}
            onBuyAnimal={(plotIndex, animalId, quantity) => {
              setSelectedBarnPlotIdx(plotIndex);
              handleBuyAnimal(plotIndex, animalId, quantity);
            }}
            onSwitchFarm={handleSwitchFarm}
            onOpenBarn={(plotIndex) => {
              setSelectedBarnPlotIdx(plotIndex);
              setActiveTab('barns');
            }}
            onJumpToPlant={(seedId) => {
              setSelectedSeedId(seedId);
              setActiveTool('plant');
              setActiveTab('farm');
            }}
            onJumpToChemical={(chemId) => {
              setSelectedChemicalId(chemId);
              setActiveTool('chemical');
              setActiveTab('farm');
            }}
            onJumpToFeed={(feedId) => {
              setSelectedFeedId(feedId);
              const ownedBarns = getOwnedBarnPlots(farmRef.current);
              if (
                ownedBarns.length > 0 &&
                !ownedBarns.some((entry) => entry.plotIndex === selectedBarnPlotIdx)
              ) {
                setSelectedBarnPlotIdx(ownedBarns[0].plotIndex);
              }
              setActiveTab('barns');
            }}
          />
        )}

        {activeTab === 'orders' && (
          <TownOrdersBoard
            farm={farm}
            settings={settings}
            onDeliverOrder={handleDeliverTownOrder}
            onSkipOrder={handleSkipTownOrder}
            onGoToSeed={(seedId, hasInBag) => {
              if (hasInBag) {
                setSelectedSeedId(seedId);
                setActiveTool('plant');
                setActiveTab('farm');
              } else {
                setShopSubTab('seeds');
                setActiveTab('shop');
              }
            }}
            onGoToAnimal={() => {
              setShopSubTab('animals');
              setActiveTab('shop');
            }}
          />
        )}

        {activeTab === 'adventure' && (
          <DailyAdventurePanel
            farm={farm}
            settings={settings}
            now={now}
            onClaimReward={handleClaimDailyReward}
            onClaimAchievement={handleClaimAchievement}
            onClaimAllAchievements={handleClaimAllAchievements}
            onNavigateForStep={(actionType) => {
              if (actionType === 'buy_seed' || actionType === 'buy_seed_size') {
                setShopSubTab('seeds');
                setActiveTab('shop');
              } else if (actionType === 'buy_chemical') {
                setShopSubTab('chemicals');
                setActiveTab('shop');
              } else if (actionType === 'apply_chemical') {
                setActiveTool('chemical');
                setActiveTab('farm');
              } else {
                setActiveTool('plant');
                setActiveTab('farm');
              }
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsPage
            user={user}
            userAccount={userAccount}
            isAdmin={isAdmin}
            farm={farm}
            settings={settings}
            allUsers={allUsers}
            canInstallPwa={Boolean(installPrompt)}
            isInstalledPwa={isInstalledPwa}
            onInstallPwa={handleInstallPwa}
            onSignIn={handleSignIn}
            onSignOut={async () => {
              await signOutAccount();
              pushToast('Signed out.', 'default');
            }}
            onSaveFarmPreferences={handleSaveFarmPreferences}
            onResetMyFarm={handleResetMyFarm}
            onSaveGlobalSettings={handleSaveGlobalSettings}
            onToggleUserAdminRole={handleToggleUserAdminRole}
            onSendDiagnosticSnapshot={handleSendDiagnosticSnapshot}
            onDownloadDebugFile={handleDownloadDebugFile}
            onCopyDebugReport={handleCopyDebugReport}
            onClearDebugLogs={handleClearDebugLogs}
            lastSyncError={syncError}
            pushEnabled={pushEnabled}
            pushBusy={pushBusy}
            nextHarvestWave={nextHarvestWave}
            onEnablePush={handleEnablePush}
            onDisablePush={handleDisablePush}
            onSendTestPush={handleSendTestPush}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation (5 clean tabs: Farm, Barns, Shop, Orders, Achievements; Settings in header) */}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'farm' ? 'active' : ''}`}
          onClick={() => setActiveTab('farm')}
        >
          <Sprout size={20} />
          <span>Farm</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'barns' ? 'active' : ''}`}
          onClick={() => setActiveTab('barns')}
        >
          <Home size={20} />
          <span>Barns</span>
          {totalReadyAnimals > 0 && <span className="nav-dot" />}
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'shop' ? 'active' : ''}`}
          onClick={() => setActiveTab('shop')}
        >
          <ShoppingBag size={20} />
          <span>Shop</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          <ClipboardList size={20} />
          <span>Orders</span>
          {readyTownOrdersCount > 0 && (
            <span
              className="mobile-nav-count-badge"
              aria-label={`${readyTownOrdersCount} orders ready`}
            >
              {readyTownOrdersCount}
            </span>
          )}
        </button>
        <button
          type="button"
          className={`mobile-nav-item mobile-nav-achievements ${
            activeTab === 'adventure' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('adventure')}
        >
          <Trophy size={20} />
          <span>Achievements</span>
          {achievementsReadyCount > 0 && (
            <span
              className="mobile-nav-count-badge"
              aria-label={`${achievementsReadyCount} rewards ready`}
            >
              {achievementsReadyCount > 99 ? '99+' : achievementsReadyCount}
            </span>
          )}
        </button>
      </nav>

      {/* Game Guide Modal */}
      <GameGuideModal isOpen={isGuideOpen} onClose={() => setIsGuideOpen(false)} />

      {/* Toasts */}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone || 'default'}`}>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;
