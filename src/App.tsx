import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ArrowUpRight, RefreshCw } from 'lucide-react';
import {
  createDemoSubscriptions,
  GOOGLE_CLIENT_ID,
  HOME_SITE_URL,
} from './config';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { Header } from './components/Header';
import { InsightsPanel } from './components/InsightsPanel';
import { LandingScreen } from './components/LandingScreen';
import { SubscriptionList } from './components/SubscriptionList';
import {
  SubscriptionModal,
  type SubscriptionFormValues,
} from './components/SubscriptionModal';
import { SummaryCards } from './components/SummaryCards';
import {
  DriveAuthError,
  loadOrInitDashboard,
  readDataFile,
  updateDataFile,
} from './services/drive';
import { requestDriveAccessToken } from './services/googleAuth';
import type {
  DriveUser,
  SortOption,
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
  SubscriptionsPayload,
  SyncState,
  ThemePreference,
} from './types';
import {
  computeSummary,
  convertCurrency,
  createEmptyPayload,
  normalizePayload,
  toMonthlyAmount,
} from './utils/calculations';
import { advanceBillingDate, daysUntil, todayPlainDate } from './utils/temporal';

const THEME_ORDER: ThemePreference[] = ['system', 'light', 'dark'];

export function App() {
  // Strictly in-memory session state (zero localStorage / sessionStorage / cookies)
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [tokenExpiresAt, setTokenExpiresAt] = useState<number>(0);
  const [fileId, setFileId] = useState<string | null>(null);
  const [user, setUser] = useState<DriveUser | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [payload, setPayload] = useState<SubscriptionsPayload>(() =>
    createEmptyPayload()
  );
  const [syncState, setSyncState] = useState<SyncState>('idle');
  const [lastSyncedTime, setLastSyncedTime] = useState<Date | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SubscriptionStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SubscriptionCategory>('all');
  const [sortBy, setSortBy] = useState<SortOption>('renewal');

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subscription | null>(null);
  const [deletingSub, setDeletingSub] = useState<Subscription | null>(null);

  // Serialized write queue so rapid edits never overwrite each other out of order
  const writeQueueRef = useRef<Promise<void>>(Promise.resolve());
  const latestPayloadRef = useRef<SubscriptionsPayload>(payload);
  latestPayloadRef.current = payload;

  // Apply theme preference to root element
  useEffect(() => {
    const theme = payload.settings.theme;
    if (theme === 'system') {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
  }, [payload.settings.theme]);

  const persistToDrive = useCallback(
    (nextPayload: SubscriptionsPayload, tokenOverride?: string, fileIdOverride?: string) => {
      const token = tokenOverride ?? accessToken;
      const targetFileId = fileIdOverride ?? fileId;
      if (!token || !targetFileId) return;

      if (!tokenOverride && Date.now() >= tokenExpiresAt) {
        setSyncState('expired');
        setBannerError(
          'Your Google Drive session expired. Reconnect to save your latest changes.'
        );
        return;
      }

      setSyncState('saving');
      setBannerError(null);

      writeQueueRef.current = writeQueueRef.current
        .catch(() => {})
        .then(async () => {
          try {
            await updateDataFile(token, targetFileId, nextPayload);
            setSyncState('synced');
            setLastSyncedTime(new Date());
          } catch (err) {
            if (err instanceof DriveAuthError) {
              setSyncState('expired');
              setBannerError(err.message);
            } else {
              setSyncState('error');
              setBannerError(
                err instanceof Error
                  ? err.message
                  : 'Failed to save changes to Google Drive.'
              );
            }
          }
        });
    },
    [accessToken, fileId, tokenExpiresAt]
  );

  const commitPayload = useCallback(
    (updater: (prev: SubscriptionsPayload) => SubscriptionsPayload) => {
      const next = updater(latestPayloadRef.current);
      const stamped: SubscriptionsPayload = {
        ...next,
        updatedAt: new Date().toISOString(),
      };
      latestPayloadRef.current = stamped;
      setPayload(stamped);

      if (!isDemoMode && accessToken && fileId) {
        persistToDrive(stamped);
      }
    },
    [isDemoMode, accessToken, fileId, persistToDrive]
  );

  const handleSignIn = useCallback(async () => {
    setAuthError(null);
    setBannerError(null);
    setIsSigningIn(true);
    try {
      const tokenRes = await requestDriveAccessToken(GOOGLE_CLIENT_ID, '');
      setAccessToken(tokenRes.accessToken);
      setTokenExpiresAt(tokenRes.expiresAt);
      setIsDemoMode(false);
      setSyncState('loading');

      const loaded = await loadOrInitDashboard(tokenRes.accessToken);
      setFileId(loaded.fileId);
      setUser(loaded.user);
      setPayload(loaded.payload);
      latestPayloadRef.current = loaded.payload;
      setSyncState('synced');
      setLastSyncedTime(new Date());
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to connect to Google Drive.';
      setAuthError(msg);
      if (accessToken) {
        setBannerError(msg);
      }
    } finally {
      setIsSigningIn(false);
    }
  }, [accessToken]);

  const handleReconnectAndSave = useCallback(async () => {
    setBannerError(null);
    setIsSigningIn(true);
    try {
      const tokenRes = await requestDriveAccessToken(GOOGLE_CLIENT_ID, '');
      setAccessToken(tokenRes.accessToken);
      setTokenExpiresAt(tokenRes.expiresAt);

      if (isDemoMode || !fileId) {
        setIsDemoMode(false);
        setSyncState('loading');
        const loaded = await loadOrInitDashboard(tokenRes.accessToken);
        setFileId(loaded.fileId);
        setUser(loaded.user);
        setPayload(loaded.payload);
        latestPayloadRef.current = loaded.payload;
        setSyncState('synced');
        setLastSyncedTime(new Date());
      } else {
        persistToDrive(latestPayloadRef.current, tokenRes.accessToken, fileId);
      }
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'Could not reconnect to Google Drive.'
      );
    } finally {
      setIsSigningIn(false);
    }
  }, [fileId, isDemoMode, persistToDrive]);

  const handleRefreshFromDrive = useCallback(async () => {
    if (!accessToken || !fileId) return;
    if (Date.now() >= tokenExpiresAt) {
      setSyncState('expired');
      setBannerError('Your Google Drive session expired. Reconnect to refresh.');
      return;
    }

    setSyncState('loading');
    setBannerError(null);
    try {
      const fresh = await readDataFile(accessToken, fileId);
      setPayload(fresh);
      latestPayloadRef.current = fresh;
      setSyncState('synced');
      setLastSyncedTime(new Date());
    } catch (err) {
      if (err instanceof DriveAuthError) {
        setSyncState('expired');
        setBannerError(err.message);
      } else {
        setSyncState('error');
        setBannerError(
          err instanceof Error ? err.message : 'Failed to refresh from Drive.'
        );
      }
    }
  }, [accessToken, fileId, tokenExpiresAt]);

  const handleSignOut = useCallback(() => {
    // Intentionally do NOT revoke the OAuth grant so the user doesn't have to
    // re-approve the consent screen next time; simply clear all in-memory state.
    setAccessToken(null);
    setTokenExpiresAt(0);
    setFileId(null);
    setUser(null);
    setIsDemoMode(false);
    setSyncState('idle');
    setLastSyncedTime(null);
    setBannerError(null);
    setAuthError(null);
    setPayload(createEmptyPayload());
  }, []);

  const handleTryDemo = useCallback(() => {
    const demoPayload: SubscriptionsPayload = {
      schemaVersion: 1,
      updatedAt: new Date().toISOString(),
      settings: {
        displayCurrency: 'USD',
        theme: 'system',
      },
      subscriptions: createDemoSubscriptions(todayPlainDate()),
    };
    setPayload(demoPayload);
    latestPayloadRef.current = demoPayload;
    setIsDemoMode(true);
    setAuthError(null);
    setBannerError(null);
  }, []);

  const handleSaveSubscription = useCallback(
    (values: SubscriptionFormValues) => {
      const now = new Date().toISOString();
      if (editingSub) {
        commitPayload((prev) => ({
          ...prev,
          subscriptions: prev.subscriptions.map((sub) =>
            sub.id === editingSub.id
              ? {
                  ...sub,
                  ...values,
                  updatedAt: now,
                }
              : sub
          ),
        }));
      } else {
        const created: Subscription = {
          id: crypto.randomUUID(),
          ...values,
          createdAt: now,
          updatedAt: now,
        };
        commitPayload((prev) => ({
          ...prev,
          subscriptions: [created, ...prev.subscriptions],
        }));
      }
      setModalOpen(false);
      setEditingSub(null);
    },
    [editingSub, commitPayload]
  );

  const handleTogglePause = useCallback(
    (sub: Subscription) => {
      const nextStatus: SubscriptionStatus =
        sub.status === 'active' ? 'paused' : 'active';
      commitPayload((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((item) =>
          item.id === sub.id
            ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
            : item
        ),
      }));
    },
    [commitPayload]
  );

  const handleAdvanceCycle = useCallback(
    (sub: Subscription) => {
      const nextDate = advanceBillingDate(sub.nextBillingDate, sub.billingCycle, 1);
      commitPayload((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.map((item) =>
          item.id === sub.id
            ? {
                ...item,
                nextBillingDate: nextDate,
                updatedAt: new Date().toISOString(),
              }
            : item
        ),
      }));
    },
    [commitPayload]
  );

  const handleConfirmDelete = useCallback(
    (sub: Subscription) => {
      commitPayload((prev) => ({
        ...prev,
        subscriptions: prev.subscriptions.filter((item) => item.id !== sub.id),
      }));
      setDeletingSub(null);
    },
    [commitPayload]
  );

  const handleChangeCurrency = useCallback(
    (displayCurrency: string) => {
      commitPayload((prev) => ({
        ...prev,
        settings: { ...prev.settings, displayCurrency },
      }));
    },
    [commitPayload]
  );

  const handleCycleTheme = useCallback(() => {
    commitPayload((prev) => {
      const idx = THEME_ORDER.indexOf(prev.settings.theme);
      const nextTheme = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
      return {
        ...prev,
        settings: { ...prev.settings, theme: nextTheme },
      };
    });
  }, [commitPayload]);

  const handleExportJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `subscriptions-backup-${todayPlainDate()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [payload]);

  const handleImportJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const parsed: unknown = JSON.parse(text);
        const normalized = normalizePayload(parsed);
        commitPayload(() => normalized);
        setBannerError(null);
      } catch {
        setBannerError('Selected file is not a valid subscriptions JSON backup.');
      }
    },
    [commitPayload]
  );

  const summary = useMemo(
    () =>
      computeSummary(payload.subscriptions, payload.settings.displayCurrency),
    [payload.subscriptions, payload.settings.displayCurrency]
  );

  const filteredSubscriptions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const displayCurrency = payload.settings.displayCurrency;

    const list = payload.subscriptions.filter((sub) => {
      if (statusFilter !== 'all' && sub.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && sub.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        sub.name.toLowerCase().includes(q) ||
        sub.category.toLowerCase().includes(q) ||
        (sub.paymentMethod ?? '').toLowerCase().includes(q) ||
        (sub.notes ?? '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'cost-desc' || sortBy === 'cost-asc') {
        const aMonthly = convertCurrency(
          toMonthlyAmount(a.cost, a.billingCycle),
          a.currency,
          displayCurrency
        );
        const bMonthly = convertCurrency(
          toMonthlyAmount(b.cost, b.billingCycle),
          b.currency,
          displayCurrency
        );
        return sortBy === 'cost-desc'
          ? bMonthly - aMonthly
          : aMonthly - bMonthly;
      }
      // Default: soonest renewal first
      return daysUntil(a.nextBillingDate) - daysUntil(b.nextBillingDate);
    });
  }, [
    payload.subscriptions,
    payload.settings.displayCurrency,
    searchQuery,
    statusFilter,
    categoryFilter,
    sortBy,
  ]);

  const lastSyncedLabel = lastSyncedTime
    ? lastSyncedTime.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  if (!accessToken && !isDemoMode) {
    return (
      <LandingScreen
        isSigningIn={isSigningIn}
        error={authError}
        onSignIn={handleSignIn}
        onTryDemo={handleTryDemo}
      />
    );
  }

  return (
    <div className="app-shell">
      <Header
        isDemoMode={isDemoMode}
        user={user}
        fileId={fileId}
        syncState={syncState}
        lastSyncedLabel={lastSyncedLabel}
        displayCurrency={payload.settings.displayCurrency}
        theme={payload.settings.theme}
        onChangeCurrency={handleChangeCurrency}
        onCycleTheme={handleCycleTheme}
        onRefreshFromDrive={handleRefreshFromDrive}
        onReconnect={handleReconnectAndSave}
        onRetrySave={() => persistToDrive(latestPayloadRef.current)}
        onSignOut={handleSignOut}
      />

      <main className="main-content">
        {isDemoMode && (
          <div className="banner banner-info" role="status">
            <span className="banner-text">
              You are viewing Demo Mode. Changes stay in tab memory only and are
              not saved to Google Drive.
            </span>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={handleReconnectAndSave}
              disabled={isSigningIn}
            >
              {isSigningIn ? (
                <>
                  <RefreshCw size={14} className="spin" aria-hidden="true" />
                  <span>Connecting…</span>
                </>
              ) : (
                <span>Sign in with Google Drive</span>
              )}
            </button>
          </div>
        )}

        {bannerError && (
          <div
            className={`banner ${syncState === 'expired' ? 'banner-warn' : 'banner-error'}`}
            role="alert"
          >
            <span className="banner-text">
              <AlertTriangle size={16} aria-hidden="true" />
              <span>{bannerError}</span>
            </span>
            {syncState === 'expired' ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleReconnectAndSave}
              >
                Reconnect &amp; Save
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => persistToDrive(latestPayloadRef.current)}
              >
                Retry Save
              </button>
            )}
          </div>
        )}

        <SummaryCards
          summary={summary}
          displayCurrency={payload.settings.displayCurrency}
        />

        <InsightsPanel
          subscriptions={payload.subscriptions}
          categoryBreakdown={summary.categoryBreakdown}
          displayCurrency={payload.settings.displayCurrency}
          onAdvanceCycle={handleAdvanceCycle}
        />

        <SubscriptionList
          subscriptions={filteredSubscriptions}
          totalCount={payload.subscriptions.length}
          searchQuery={searchQuery}
          statusFilter={statusFilter}
          categoryFilter={categoryFilter}
          sortBy={sortBy}
          onSearchChange={setSearchQuery}
          onStatusFilterChange={setStatusFilter}
          onCategoryFilterChange={setCategoryFilter}
          onSortChange={setSortBy}
          onAdd={() => {
            setEditingSub(null);
            setModalOpen(true);
          }}
          onEdit={(sub) => {
            setEditingSub(sub);
            setModalOpen(true);
          }}
          onTogglePause={handleTogglePause}
          onRequestDelete={(sub) => setDeletingSub(sub)}
          onExportJson={handleExportJson}
          onImportJson={handleImportJson}
        />
      </main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>Subscriptions Dashboard · Synced to your own Google Drive</span>
          <nav className="footer-links" aria-label="Dashboard footer links">
            <a href="./privacy.html">Privacy Policy</a>
            <a
              href="https://github.com/hadihaith/subscriptions"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            <a
              href={HOME_SITE_URL}
              className="btn btn-secondary btn-sm footer-owner-btn"
              aria-label="Visit owner website (hadihaidar.tech)"
            >
              <span>Owner website</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          </nav>
        </div>
      </footer>

      <SubscriptionModal
        open={modalOpen}
        editing={editingSub}
        defaultCurrency={payload.settings.displayCurrency}
        onClose={() => {
          setModalOpen(false);
          setEditingSub(null);
        }}
        onSave={handleSaveSubscription}
      />

      <DeleteConfirmModal
        subscription={deletingSub}
        onCancel={() => setDeletingSub(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
