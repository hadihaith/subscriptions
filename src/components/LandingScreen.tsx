import { ArrowLeft, Cloud, Lock, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { HOME_SITE_URL } from '../config';

interface LandingScreenProps {
  isSigningIn: boolean;
  error: string | null;
  onSignIn: () => void;
  onTryDemo: () => void;
}

export function LandingScreen({
  isSigningIn,
  error,
  onSignIn,
  onTryDemo,
}: LandingScreenProps) {
  return (
    <main className="landing-shell">
      <section className="landing-card" aria-labelledby="landing-heading">
        <div className="landing-top-row">
          <div className="landing-badge">
            <Cloud size={14} aria-hidden="true" />
            <span>subscriptions.hadihaidar.tech</span>
          </div>
          <a
            href={HOME_SITE_URL}
            className="home-back-link"
            aria-label="Return to hadihaidar.tech home"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>hadihaith</span>
          </a>
        </div>

        <h1 id="landing-heading" className="landing-title">
          Personal Subscription Dashboard
        </h1>
        <p className="landing-subtitle">
          Track recurring costs, renewal dates, and category spend—synced
          privately to your own Google Drive with zero database and zero browser
          local storage.
        </p>

        <ul className="landing-features">
          <li>
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              <strong>Private Drive file:</strong> Stores a single{' '}
              <code>subscriptions-dashboard-data.json</code> file using the
              restricted <code>drive.file</code> scope—cannot read any other
              files in your Drive.
            </span>
          </li>
          <li>
            <Lock size={16} aria-hidden="true" />
            <span>
              <strong>Zero localStorage or cookies:</strong> Your Google token
              stays strictly in tab memory and clears when you close or sign out.
            </span>
          </li>
          <li>
            <RefreshCw size={16} aria-hidden="true" />
            <span>
              <strong>Cross-device sync:</strong> Add, edit, pause, or remove
              subscriptions from desktop or mobile and stay in sync everywhere.
            </span>
          </li>
        </ul>

        {error && (
          <div
            className="banner banner-error"
            role="alert"
            style={{ marginBottom: '1rem' }}
          >
            <span>{error}</span>
          </div>
        )}

        <div className="landing-actions">
          <button
            type="button"
            className="btn btn-primary btn-google"
            onClick={onSignIn}
            disabled={isSigningIn}
          >
            {isSigningIn ? (
              <>
                <RefreshCw size={17} className="spin" aria-hidden="true" />
                <span>Connecting to Google Drive…</span>
              </>
            ) : (
              <>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.47-1.69 4.3-5.27 4.3-3.17 0-5.76-2.63-5.76-5.88s2.59-5.88 5.76-5.88c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.1 14.68 3.2 12.17 3.2 7.12 3.2 3.04 7.28 3.04 12.5s4.08 9.3 9.13 9.3c5.27 0 8.77-3.7 8.77-8.92 0-.6-.06-1.06-.19-1.78z"
                  />
                </svg>
                <span>Sign in with Google Drive</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onTryDemo}
            disabled={isSigningIn}
          >
            <Sparkles size={16} aria-hidden="true" />
            <span>Preview in Demo Mode (in-memory only)</span>
          </button>
        </div>

        <p className="landing-footer-note">
          Hosted as a static frontend on GitHub Pages. No backend servers
          receive your subscription data.
        </p>
      </section>
    </main>
  );
}
