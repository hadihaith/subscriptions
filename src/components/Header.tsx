import {
  ArrowLeft,
  CheckCircle2,
  Cloud,
  ExternalLink,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  Sun,
  AlertTriangle,
} from 'lucide-react';
import { HOME_SITE_URL, SUPPORTED_CURRENCIES } from '../config';
import type { DriveUser, SyncState, ThemePreference } from '../types';

interface HeaderProps {
  isDemoMode: boolean;
  user: DriveUser | null;
  fileId: string | null;
  syncState: SyncState;
  lastSyncedLabel: string | null;
  displayCurrency: string;
  theme: ThemePreference;
  onChangeCurrency: (currency: string) => void;
  onCycleTheme: () => void;
  onRefreshFromDrive: () => void;
  onReconnect: () => void;
  onRetrySave: () => void;
  onSignOut: () => void;
}

export function Header({
  isDemoMode,
  user,
  fileId,
  syncState,
  lastSyncedLabel,
  displayCurrency,
  theme,
  onChangeCurrency,
  onCycleTheme,
  onRefreshFromDrive,
  onReconnect,
  onRetrySave,
  onSignOut,
}: HeaderProps) {
  const themeLabel =
    theme === 'system'
      ? 'Theme: System'
      : theme === 'light'
        ? 'Theme: Light'
        : 'Theme: Dark';

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand-group">
          <a
            href={HOME_SITE_URL}
            className="btn btn-ghost btn-sm home-nav-link"
            title="Owner website (hadihaidar.tech)"
            aria-label="Visit owner website (hadihaidar.tech)"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Owner website</span>
          </a>
          <span className="brand-divider" aria-hidden="true" />
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Cloud size={18} />
            </div>
            <div>
              <h1 className="brand-title">Subscriptions</h1>
              <div className="brand-domain">subscriptions.hadihaidar.tech</div>
            </div>
          </div>
        </div>

        <div className="topbar-controls">
          {isDemoMode ? (
            <span className="sync-pill warn">Demo Mode · unsaved</span>
          ) : syncState === 'saving' || syncState === 'loading' ? (
            <span className="sync-pill saving" aria-live="polite">
              <RefreshCw size={13} className="spin" aria-hidden="true" />
              <span>{syncState === 'loading' ? 'Loading Drive…' : 'Saving…'}</span>
            </span>
          ) : syncState === 'expired' ? (
            <button
              type="button"
              className="sync-pill warn"
              onClick={onReconnect}
            >
              <AlertTriangle size={13} aria-hidden="true" />
              <span>Session expired · Reconnect</span>
            </button>
          ) : syncState === 'error' ? (
            <button
              type="button"
              className="sync-pill error"
              onClick={onRetrySave}
            >
              <AlertTriangle size={13} aria-hidden="true" />
              <span>Sync failed · Retry</span>
            </button>
          ) : (
            <span className="sync-pill synced" aria-live="polite">
              <CheckCircle2 size={13} aria-hidden="true" />
              <span>
                Synced{lastSyncedLabel ? ` · ${lastSyncedLabel}` : ' to Drive'}
              </span>
            </span>
          )}

          {!isDemoMode && (
            <>
              <button
                type="button"
                className="btn btn-ghost btn-icon"
                onClick={onRefreshFromDrive}
                disabled={syncState === 'loading' || syncState === 'saving'}
                title="Refresh latest data from Google Drive"
                aria-label="Refresh latest data from Google Drive"
              >
                <RefreshCw
                  size={16}
                  className={syncState === 'loading' ? 'spin' : undefined}
                  aria-hidden="true"
                />
              </button>

              {fileId && (
                <a
                  href={`https://drive.google.com/file/d/${encodeURIComponent(fileId)}/view`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-ghost btn-icon"
                  title="Open JSON file in Google Drive"
                  aria-label="Open JSON file in Google Drive"
                >
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              )}
            </>
          )}

          <label className="visually-hidden" htmlFor="display-currency-select">
            Display currency
          </label>
          <select
            id="display-currency-select"
            className="currency-select"
            value={displayCurrency}
            onChange={(e) => onChangeCurrency(e.target.value)}
            title="Summary display currency"
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="btn btn-ghost btn-icon"
            onClick={onCycleTheme}
            title={`${themeLabel} (click to switch)`}
            aria-label={themeLabel}
          >
            {theme === 'light' ? (
              <Sun size={16} aria-hidden="true" />
            ) : theme === 'dark' ? (
              <Moon size={16} aria-hidden="true" />
            ) : (
              <Monitor size={16} aria-hidden="true" />
            )}
          </button>

          {isDemoMode ? (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onReconnect}
            >
              Connect Google Drive
            </button>
          ) : (
            <>
              {user && (
                <div className="user-chip" title={user.emailAddress || user.displayName}>
                  {user.photoLink ? (
                    <img
                      src={user.photoLink}
                      alt=""
                      className="user-avatar"
                      referrerPolicy="no-referrer"
                    />
                  ) : null}
                  <span className="user-name">
                    {user.displayName || user.emailAddress || 'Google Drive'}
                  </span>
                </div>
              )}

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={onSignOut}
              >
                <LogOut size={14} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
