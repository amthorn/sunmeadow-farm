import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Bug,
  Check,
  Cloud,
  Copy,
  Download,
  LogIn,
  LogOut,
  RotateCcw,
  Save,
  Send,
  Shield,
  Sliders,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  CHEMICAL_CATALOG,
  createDefaultGlobalSettings,
  formatCurrency,
  formatDuration,
  getEffectiveChemical,
  getEffectiveSeed,
  SEED_CATALOG,
} from '../game/catalog';
import { getPushEnvironmentStatus, HarvestWave } from '../game/pushNotifications';
import {
  ChemicalOverride,
  GlobalGameSettings,
  PlantOverride,
  PlayerFarm,
  UserAccount,
} from '../game/types';
import { BOOTSTRAP_ADMIN_EMAIL } from '../firebase';
import {
  CloudLogStreamStatus,
  DebugLogEntry,
  getCloudLogStatus,
  getDebugLogEntries,
  subscribeDebugLogs,
} from '../debug/debugLogger';

interface SettingsPageProps {
  user: User | null;
  userAccount: UserAccount | null;
  isAdmin: boolean;
  farm: PlayerFarm;
  settings: GlobalGameSettings;
  allUsers: UserAccount[];
  canInstallPwa: boolean;
  isInstalledPwa: boolean;
  onInstallPwa: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onSaveFarmPreferences: (
    farmName: string,
    soundEnabled: boolean,
    showTimers: boolean
  ) => Promise<void>;
  onResetMyFarm: () => Promise<void>;
  onSaveGlobalSettings: (next: GlobalGameSettings) => Promise<void>;
  onToggleUserAdminRole: (targetUser: UserAccount) => Promise<void>;
  onSendDiagnosticSnapshot: () => Promise<void>;
  onDownloadDebugFile: () => Promise<void>;
  onCopyDebugReport: () => Promise<void>;
  onClearDebugLogs: () => void;
  lastSyncError: string | null;
  pushEnabled: boolean;
  pushBusy: boolean;
  nextHarvestWave: HarvestWave | null;
  onEnablePush: () => Promise<void>;
  onDisablePush: () => Promise<void>;
  onSendTestPush: () => Promise<void>;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  userAccount,
  isAdmin,
  farm,
  settings,
  allUsers,
  canInstallPwa,
  isInstalledPwa,
  onInstallPwa,
  onSignIn,
  onSignOut,
  onSaveFarmPreferences,
  onResetMyFarm,
  onSaveGlobalSettings,
  onToggleUserAdminRole,
  onSendDiagnosticSnapshot,
  onDownloadDebugFile,
  onCopyDebugReport,
  onClearDebugLogs,
  lastSyncError,
  pushEnabled,
  pushBusy,
  nextHarvestWave,
  onEnablePush,
  onDisablePush,
  onSendTestPush,
}) => {
  const [farmName, setFarmName] = useState(farm.farmName);
  const [soundEnabled, setSoundEnabled] = useState(farm.preferences.soundEnabled);
  const [showTimers, setShowTimers] = useState(farm.preferences.showTimers);
  const [confirmReset, setConfirmReset] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const pushEnv = getPushEnvironmentStatus();

  // Admin draft state
  const [draft, setDraft] = useState<GlobalGameSettings>(settings);
  const [savingGlobal, setSavingGlobal] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  // Live debug diagnostics & Cloud Logging status
  const [debugEntries, setDebugEntries] = useState<DebugLogEntry[]>(() =>
    getDebugLogEntries()
  );
  const [cloudLogStatus, setCloudLogStatus] = useState<CloudLogStreamStatus>(() =>
    getCloudLogStatus()
  );
  const [sendingSnapshot, setSendingSnapshot] = useState(false);
  const [exportingDebug, setExportingDebug] = useState(false);

  useEffect(() => {
    setDebugEntries(getDebugLogEntries());
    setCloudLogStatus(getCloudLogStatus());
    return subscribeDebugLogs(() => {
      setDebugEntries(getDebugLogEntries());
      setCloudLogStatus(getCloudLogStatus());
    });
  }, []);

  useEffect(() => {
    setFarmName(farm.farmName);
    setSoundEnabled(farm.preferences.soundEnabled);
    setShowTimers(farm.preferences.showTimers);
  }, [farm.farmName, farm.preferences.soundEnabled, farm.preferences.showTimers]);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handlePersonalSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPersonal(true);
    try {
      await onSaveFarmPreferences(
        farmName.trim().slice(0, 60) || 'Sunmeadow Homestead',
        soundEnabled,
        showTimers
      );
    } finally {
      setSavingPersonal(false);
    }
  };

  const updatePlantOverride = (seedId: string, patch: Partial<PlantOverride>) => {
    setDraft((prev) => ({
      ...prev,
      plantOverrides: {
        ...prev.plantOverrides,
        [seedId]: {
          ...prev.plantOverrides[seedId],
          ...patch,
        },
      },
    }));
  };

  const updateChemicalOverride = (chemId: string, patch: Partial<ChemicalOverride>) => {
    setDraft((prev) => ({
      ...prev,
      chemicalOverrides: {
        ...prev.chemicalOverrides,
        [chemId]: {
          ...prev.chemicalOverrides[chemId],
          ...patch,
        },
      },
    }));
  };

  const handleSaveAdminSettings = async () => {
    setSavingGlobal(true);
    setSavedBanner(false);
    try {
      const safeAdminName = (user?.displayName || 'Administrator')
        .replace(/@/g, ' ')
        .trim()
        .slice(0, 100) || 'Administrator';
      await onSaveGlobalSettings({
        ...draft,
        globalGrowthRate: Math.min(20, Math.max(0.1, Number(draft.globalGrowthRate) || 1)),
        globalSeedPriceMultiplier: Math.min(
          10,
          Math.max(0.1, Number(draft.globalSeedPriceMultiplier) || 1)
        ),
        globalHarvestPayoutMultiplier: Math.min(
          10,
          Math.max(0.1, Number(draft.globalHarvestPayoutMultiplier) || 1)
        ),
        landCostMultiplier: Math.min(
          10,
          Math.max(0.1, Number(draft.landCostMultiplier) || 1)
        ),
        dailyRewardMultiplier: Math.min(
          10,
          Math.max(0.1, Number(draft.dailyRewardMultiplier) || 1)
        ),
        updatedAt: Date.now(),
        updatedBy: safeAdminName,
      });
      setSavedBanner(true);
      setTimeout(() => setSavedBanner(false), 3000);
    } finally {
      setSavingGlobal(false);
    }
  };

  const handleResetAdminDefaults = () => {
    const defaults = createDefaultGlobalSettings();
    const safeAdminName = (user?.displayName || 'Administrator')
      .replace(/@/g, ' ')
      .trim()
      .slice(0, 100) || 'Administrator';
    setDraft({
      ...defaults,
      updatedBy: safeAdminName,
    });
  };

  const formattedBuildTime = (() => {
    const parsed = new Date(__BUILD_TIME__);
    if (Number.isNaN(parsed.getTime())) return __BUILD_TIME__;
    return parsed.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  })();

  return (
    <section className="page-section" aria-label="Settings">
      <div className="section-header settings-page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Manage your personal farm, install the app on your device, and configure global
            farm balance rules.
          </p>
        </div>

        <div
          id="settings-build-meta"
          className="build-meta-badge"
          aria-label="Application build information"
          title={`Build #${__BUILD_HASH__} (${__BUILD_TIME__})`}
        >
          <div className="build-meta-row">
            <span className="build-meta-label">Build</span>
            <code className="build-meta-value">#{__BUILD_HASH__}</code>
          </div>
          <div className="build-meta-row">
            <span className="build-meta-label">Built</span>
            <time className="build-meta-value" dateTime={__BUILD_TIME__}>
              {formattedBuildTime}
            </time>
          </div>
        </div>
      </div>

      <div className="settings-grid">
        {/* Account & Personal Farm */}
        <div className="settings-card">
          <div className="settings-card-header">
            <h2>Your Account & Farm</h2>
            {isAdmin && (
              <span className="admin-badge">
                <Shield size={13} /> Administrator
              </span>
            )}
          </div>

          <div className="account-box">
            {user ? (
              <>
                <div className="account-identity">
                  <div className="avatar-circle">
                    {(user.displayName || user.email || 'F').charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <strong>{user.displayName || 'Farmer'}</strong>
                    <span>{user.email}</span>
                  </div>
                </div>
                <button
                  id="btn-sign-out"
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={onSignOut}
                >
                  <LogOut size={15} /> Sign Out
                </button>
              </>
            ) : (
              <>
                <div className="account-identity">
                  <div>
                    <strong>Not signed in yet</strong>
                    <span>
                      Sign in with Google to save your personal farm and unlock admin tools.
                    </span>
                  </div>
                </div>
                <button
                  id="btn-settings-sign-in"
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={onSignIn}
                >
                  <LogIn size={15} /> Sign in with Google
                </button>
              </>
            )}
          </div>

          <form className="settings-form" onSubmit={handlePersonalSave}>
            <label className="field-group">
              <span>Farm Name</span>
              <input
                id="input-farm-name"
                type="text"
                maxLength={60}
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                placeholder="Sunmeadow Homestead"
              />
            </label>

            <label className="toggle-row">
              <div>
                <strong>Sound Effects</strong>
                <span>Subtle garden chimes on planting, tonics, and harvests</span>
              </div>
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
              />
            </label>

            <label className="toggle-row">
              <div>
                <strong>Show Live Crop Timers</strong>
                <span>Display countdown timers directly on growing soil tiles</span>
              </div>
              <input
                type="checkbox"
                checked={showTimers}
                onChange={(e) => setShowTimers(e.target.checked)}
              />
            </label>

            <div className="form-actions-row">
              <button
                id="btn-save-personal-settings"
                type="submit"
                className="btn btn-primary"
                disabled={savingPersonal}
              >
                <Save size={15} /> {savingPersonal ? 'Saving...' : 'Save Farm Settings'}
              </button>
            </div>
          </form>

          <div className="divider-line" />

          {/* Crop Harvest Push Notifications */}
          <div className="push-settings-box" role="region" aria-label="Crop Harvest Notifications">
            <div className="push-settings-header">
              <div className="push-settings-title">
                {pushEnabled ? <BellRing size={19} /> : <Bell size={19} />}
                <strong>Crop Harvest Push Notifications</strong>
              </div>
              <span className={`push-status-pill ${pushEnabled ? 'is-on' : ''}`}>
                {pushEnabled ? 'On for This Device' : 'Off'}
              </span>
            </div>

            <p className="push-settings-desc">
              Receive a push notification on your phone or computer when crops finish growing and
              are ready to harvest — even when Mimi&apos;s Farm is closed.
            </p>

            {pushEnabled && nextHarvestWave && (
              <div className="push-next-alert-line">
                Next scheduled alert:{' '}
                <strong>
                  {nextHarvestWave.count > 1
                    ? `${nextHarvestWave.count} ${nextHarvestWave.cropName}`
                    : nextHarvestWave.cropName}
                </strong>{' '}
                on <strong>{nextHarvestWave.farmName}</strong> in{' '}
                <strong>{formatDuration(Math.max(0, nextHarvestWave.at - Date.now()))}</strong>
              </div>
            )}

            {!user ? (
              <p className="push-hint-note">
                Sign in with Google above to turn on harvest push notifications.
              </p>
            ) : pushEnv.needsIosHomeScreen ? (
              <p className="push-hint-note">
                <strong>iPhone / iPad step:</strong> Tap Safari&apos;s <strong>Share</strong>{' '}
                button, choose <strong>Add to Home Screen</strong>, then open Mimi&apos;s Farm from
                your Home Screen to turn on lock-screen alerts.
              </p>
            ) : !pushEnv.supported ? (
              <p className="push-hint-note">
                This browser does not support Web Push notifications. Try Chrome, Edge, Safari (Home
                Screen App on iPhone/iPad), or Firefox.
              </p>
            ) : pushEnv.permission === 'denied' ? (
              <p className="push-hint-note">
                Notifications are currently blocked for this site. Please allow notifications for
                Mimi&apos;s Farm in your browser or device settings, then reload.
              </p>
            ) : pushEnabled ? (
              <div className="push-actions-row">
                <button
                  id="btn-push-test"
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pushBusy}
                  onClick={onSendTestPush}
                >
                  <BellRing size={15} /> {pushBusy ? 'Working...' : 'Send Test Alert'}
                </button>
                <button
                  id="btn-push-disable"
                  type="button"
                  className="btn btn-soft btn-sm"
                  disabled={pushBusy}
                  onClick={onDisablePush}
                >
                  <BellOff size={15} /> Turn Off
                </button>
              </div>
            ) : (
              <div className="push-actions-row">
                <button
                  id="btn-push-enable"
                  type="button"
                  className="btn btn-harvest"
                  disabled={pushBusy}
                  onClick={onEnablePush}
                >
                  <Bell size={16} /> {pushBusy ? 'Enabling...' : 'Enable Harvest Notifications'}
                </button>
              </div>
            )}
          </div>

          <div className="divider-line" />

          <div className="pwa-install-row">
            <div>
              <strong>Install App (PWA)</strong>
              <p>
                {isInstalledPwa
                  ? "Mimi's Farm is running as an installed app."
                  : "Add Mimi's Farm to your home screen for full-screen play and quick access."}
              </p>
            </div>
            {canInstallPwa && !isInstalledPwa && (
              <button
                id="btn-install-pwa"
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onInstallPwa}
              >
                <Download size={15} /> Install App
              </button>
            )}
          </div>

          <div className="divider-line" />

          <div className="danger-zone">
            <div>
              <strong>Reset My Farm</strong>
              <p>Starts your personal farm over at $120 and a 4×4 plot.</p>
            </div>
            {!confirmReset ? (
              <button
                type="button"
                className="btn btn-danger-outline btn-sm"
                onClick={() => setConfirmReset(true)}
              >
                <Trash2 size={14} /> Reset Farm
              </button>
            ) : (
              <div className="confirm-group">
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={async () => {
                    await onResetMyFarm();
                    setConfirmReset(false);
                  }}
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  className="btn btn-soft btn-sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Active Global Balance Summary */}
        <div className="settings-card">
          <div className="settings-card-header">
            <h2>
              <Sliders size={18} /> Active World Rules
            </h2>
            <span className="muted-meta">
              Updated by {settings.updatedBy || 'System Defaults'}
            </span>
          </div>
          <p className="card-desc">
            These global settings apply live to every player’s farm. Administrators can adjust
            rates and individual crop pricing below.
          </p>
          <div className="world-rules-grid">
            <div className="rule-tile">
              <span>Growth Speed</span>
              <strong>{settings.globalGrowthRate.toFixed(2)}×</strong>
            </div>
            <div className="rule-tile">
              <span>Seed Cost Scale</span>
              <strong>{settings.globalSeedPriceMultiplier.toFixed(2)}×</strong>
            </div>
            <div className="rule-tile">
              <span>Harvest Payout</span>
              <strong>{settings.globalHarvestPayoutMultiplier.toFixed(2)}×</strong>
            </div>
            <div className="rule-tile">
              <span>Land Cost Scale</span>
              <strong>{settings.landCostMultiplier.toFixed(2)}×</strong>
            </div>
            <div className="rule-tile">
              <span>Daily Rewards</span>
              <strong>{settings.dailyRewardMultiplier.toFixed(2)}×</strong>
            </div>
          </div>

          {!isAdmin && (
            <div className="info-callout">
              <Shield size={16} />
              <span>
                {user
                  ? `Signed in as ${userAccount?.role || 'player'}. Only administrators can modify global crop pricing and growth rates for all players.`
                  : 'Sign in with an administrator account to edit global pricing and growth rates for all users.'}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Cloud Logging & Diagnostics */}
      {(() => {
        const errorLogs = debugEntries.filter((e) => e.level === 'error');
        const warnLogs = debugEntries.filter((e) => e.level === 'warn');
        const latestError = errorLogs[errorLogs.length - 1] || null;
        const formattedLastSent = cloudLogStatus.lastSentAt
          ? new Date(cloudLogStatus.lastSentAt).toLocaleTimeString(undefined, {
              hour: 'numeric',
              minute: '2-digit',
              second: '2-digit',
            })
          : null;
        return (
          <div className="settings-card debug-card">
            <div className="settings-card-header">
              <h2>
                <Bug size={18} /> Cloud Logging &amp; Diagnostics
              </h2>
              <div className="debug-status-badges">
                <span
                  className={`debug-status-pill ${
                    cloudLogStatus.lastError ? 'has-errors' : 'is-live'
                  }`}
                >
                  <Cloud size={13} />
                  {cloudLogStatus.lastError
                    ? `Retry pending (${cloudLogStatus.queuedCount} queued)`
                    : cloudLogStatus.inFlight
                    ? `Streaming… (${cloudLogStatus.sentCount} sent)`
                    : `Cloud Logging Active · ${cloudLogStatus.sentCount} sent`}
                </span>
                <span className={`debug-status-pill ${errorLogs.length > 0 ? 'has-errors' : ''}`}>
                  {debugEntries.length} events · {errorLogs.length} errors · {warnLogs.length}{' '}
                  warnings
                </span>
              </div>
            </div>
            <p className="card-desc">
              All console logs, uncaught errors, auth and Firestore sync traces, and farm state
              snapshots stream automatically to Google Cloud Logging so issues can be investigated
              directly without exporting a debug file.
            </p>

            <div className="debug-cloud-meta">
              <span>
                Session: <code>{cloudLogStatus.sessionId}</code>
              </span>
              {formattedLastSent && <span>Last streamed: {formattedLastSent}</span>}
              {cloudLogStatus.queuedCount > 0 && (
                <span>Queued: {cloudLogStatus.queuedCount}</span>
              )}
              {cloudLogStatus.lastError && (
                <span>Last upload status: {cloudLogStatus.lastError}</span>
              )}
            </div>

            {(lastSyncError || latestError) && (
              <div className="debug-error-preview" role="alert">
                <strong>Latest Recorded Error (streamed to Cloud Logging):</strong>
                <code>
                  {lastSyncError ||
                    `[${latestError?.category}] ${latestError?.message}`}
                </code>
              </div>
            )}

            <div className="debug-actions-row">
              <button
                id="btn-send-cloud-snapshot"
                type="button"
                className="btn btn-primary"
                disabled={sendingSnapshot}
                onClick={async () => {
                  setSendingSnapshot(true);
                  try {
                    await onSendDiagnosticSnapshot();
                  } finally {
                    setSendingSnapshot(false);
                  }
                }}
              >
                <Send size={15} />
                {sendingSnapshot ? 'Streaming Snapshot...' : 'Send Diagnostic Snapshot'}
              </button>

              <button
                id="btn-download-debug-file"
                type="button"
                className="btn btn-soft"
                disabled={exportingDebug}
                onClick={async () => {
                  setExportingDebug(true);
                  try {
                    await onDownloadDebugFile();
                  } finally {
                    setExportingDebug(false);
                  }
                }}
              >
                <Download size={15} />
                {exportingDebug ? 'Building Report...' : 'Download Debug File (.json)'}
              </button>

              <button
                id="btn-copy-debug-report"
                type="button"
                className="btn btn-soft"
                onClick={onCopyDebugReport}
              >
                <Copy size={15} /> Copy Report
              </button>

              <button
                id="btn-clear-debug-logs"
                type="button"
                className="btn btn-soft btn-sm"
                onClick={onClearDebugLogs}
              >
                <Trash2 size={14} /> Clear Local View
              </button>
            </div>
          </div>
        );
      })()}

      {/* Full Administrator Console */}
      {isAdmin && (
        <div className="admin-console">
          <div className="admin-console-header">
            <div>
              <span className="admin-badge">
                <Shield size={13} /> Global Administrator Controls
              </span>
              <h2>Control All Players’ Economy & Growth</h2>
              <p>
                Changes saved here take effect immediately across every user’s farm in real
                time.
              </p>
            </div>
            <div className="admin-header-buttons">
              <button
                type="button"
                className="btn btn-soft"
                onClick={handleResetAdminDefaults}
              >
                <RotateCcw size={15} /> Reset Defaults
              </button>
              <button
                id="btn-save-global-settings"
                type="button"
                className="btn btn-primary"
                disabled={savingGlobal}
                onClick={handleSaveAdminSettings}
              >
                {savedBanner ? <Check size={16} /> : <Save size={16} />}
                {savingGlobal
                  ? 'Publishing...'
                  : savedBanner
                  ? 'Saved for All Users!'
                  : 'Save for All Users'}
              </button>
            </div>
          </div>

          {/* Global Multipliers */}
          <div className="admin-section">
            <h3>Global Multipliers</h3>
            <div className="multiplier-grid">
              <label className="field-group">
                <span>Global Growth Rate ({draft.globalGrowthRate}×)</span>
                <input
                  id="admin-global-growth-rate"
                  type="number"
                  min={0.1}
                  max={20}
                  step={0.1}
                  value={draft.globalGrowthRate}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      globalGrowthRate: parseFloat(e.target.value) || 0.1,
                    }))
                  }
                />
                <small>Higher = plants grow faster for everyone (2.0 = twice as fast)</small>
              </label>

              <label className="field-group">
                <span>Seed Cost Multiplier ({draft.globalSeedPriceMultiplier}×)</span>
                <input
                  id="admin-global-seed-price"
                  type="number"
                  min={0.1}
                  max={10}
                  step={0.1}
                  value={draft.globalSeedPriceMultiplier}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      globalSeedPriceMultiplier: parseFloat(e.target.value) || 0.1,
                    }))
                  }
                />
                <small>Scales all seed prices in the Garden Shop</small>
              </label>

              <label className="field-group">
                <span>Harvest Value Multiplier ({draft.globalHarvestPayoutMultiplier}×)</span>
                <input
                  id="admin-global-harvest-payout"
                  type="number"
                  min={0.1}
                  max={10}
                  step={0.1}
                  value={draft.globalHarvestPayoutMultiplier}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      globalHarvestPayoutMultiplier: parseFloat(e.target.value) || 0.1,
                    }))
                  }
                />
                <small>Scales money earned from mature harvests</small>
              </label>

              <label className="field-group">
                <span>Land Cost Multiplier ({draft.landCostMultiplier}×)</span>
                <input
                  id="admin-land-cost-mult"
                  type="number"
                  min={0.1}
                  max={10}
                  step={0.1}
                  value={draft.landCostMultiplier}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      landCostMultiplier: parseFloat(e.target.value) || 0.1,
                    }))
                  }
                />
                <small>Scales land expansion costs</small>
              </label>

              <label className="field-group">
                <span>Daily Reward Multiplier ({draft.dailyRewardMultiplier}×)</span>
                <input
                  id="admin-daily-reward-mult"
                  type="number"
                  min={0.1}
                  max={10}
                  step={0.1}
                  value={draft.dailyRewardMultiplier}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      dailyRewardMultiplier: parseFloat(e.target.value) || 0.1,
                    }))
                  }
                />
                <small>Scales daily adventure coin payouts</small>
              </label>
            </div>
          </div>

          {/* Per-Plant Controls */}
          <div className="admin-section">
            <h3>Per-Plant Cost, Payout & Growth Time</h3>
            <div className="table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Plant</th>
                    <th>Size</th>
                    <th>Base Seed Cost ($)</th>
                    <th>Base Harvest ($)</th>
                    <th>Base Grow Time (sec)</th>
                    <th>Effective Live</th>
                    <th>In Shop</th>
                  </tr>
                </thead>
                <tbody>
                  {SEED_CATALOG.map((seed) => {
                    const ov = draft.plantOverrides[seed.id] || {};
                    const eff = getEffectiveSeed(seed, draft);
                    return (
                      <tr key={seed.id}>
                        <td>
                          <strong>{seed.name}</strong>
                        </td>
                        <td>
                          <span className={`footprint-tag fp-${seed.footprint}`}>
                            {seed.footprint.replace('x', '×')}
                          </span>
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            max={10000000}
                            value={ov.seedCost ?? seed.seedCost}
                            onChange={(e) =>
                              updatePlantOverride(seed.id, {
                                seedCost: Math.max(1, parseInt(e.target.value, 10) || 1),
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            max={50000000}
                            value={ov.harvestValue ?? seed.harvestValue}
                            onChange={(e) =>
                              updatePlantOverride(seed.id, {
                                harvestValue: Math.max(1, parseInt(e.target.value, 10) || 1),
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={3}
                            max={172800}
                            value={ov.growSeconds ?? seed.growSeconds}
                            onChange={(e) =>
                              updatePlantOverride(seed.id, {
                                growSeconds: Math.max(3, parseInt(e.target.value, 10) || 3),
                              })
                            }
                          />
                        </td>
                        <td className="mono-cell">
                          {formatCurrency(eff.seedCost)} → {formatCurrency(eff.harvestValue)} ·{' '}
                          {formatDuration(eff.growSeconds * 1000)}
                        </td>
                        <td>
                          <input
                            type="checkbox"
                            checked={ov.enabled !== false}
                            onChange={(e) =>
                              updatePlantOverride(seed.id, { enabled: e.target.checked })
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Per-Chemical Controls */}
          <div className="admin-section">
            <h3>Growth Chemical Pricing & Potency</h3>
            <div className="table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Chemical</th>
                    <th>Scope</th>
                    <th>Price ($)</th>
                    <th>Speed Multiplier (×)</th>
                  </tr>
                </thead>
                <tbody>
                  {CHEMICAL_CATALOG.map((chem) => {
                    const ov = draft.chemicalOverrides[chem.id] || {};
                    const eff = getEffectiveChemical(chem, draft);
                    return (
                      <tr key={chem.id}>
                        <td>
                          <strong>{chem.name}</strong>
                        </td>
                        <td>{chem.appliesToAll ? 'Entire Farm' : 'Single Crop'}</td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            max={100000}
                            value={ov.price ?? eff.basePrice}
                            onChange={(e) =>
                              updateChemicalOverride(chem.id, {
                                price: Math.max(1, parseInt(e.target.value, 10) || 1),
                              })
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min={1.1}
                            max={10}
                            step={0.1}
                            value={ov.speedMultiplier ?? eff.baseSpeedMultiplier}
                            onChange={(e) =>
                              updateChemicalOverride(chem.id, {
                                speedMultiplier: Math.max(
                                  1.1,
                                  parseFloat(e.target.value) || 1.1
                                ),
                              })
                            }
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Admin Role Management */}
          <div className="admin-section">
            <h3>
              <Users size={17} /> Administrator Access ({allUsers.length} Registered Players)
            </h3>
            <div className="roster-list">
              {allUsers.map((acct) => {
                const isOwner = acct.email === BOOTSTRAP_ADMIN_EMAIL;
                const isSelf = acct.uid === user?.uid;
                return (
                  <div key={acct.uid} className="roster-row">
                    <div>
                      <strong>{acct.displayName || 'Farmer'}</strong>
                      <span>{acct.email}</span>
                    </div>
                    <div className="roster-actions">
                      <span className={`role-pill ${acct.role}`}>
                        {acct.role === 'admin' ? 'Admin' : 'Player'}
                      </span>
                      {!isOwner && !isSelf && (
                        <button
                          type="button"
                          className="btn btn-soft btn-sm"
                          onClick={() => onToggleUserAdminRole(acct)}
                        >
                          <UserCheck size={14} />
                          {acct.role === 'admin' ? 'Remove Admin' : 'Make Admin'}
                        </button>
                      )}
                      {isOwner && <span className="muted-meta">Primary Owner</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
