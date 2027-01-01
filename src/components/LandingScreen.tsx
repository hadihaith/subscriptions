import {
  ArrowLeft,
  BarChart3,
  Cloud,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { HOME_SITE_URL } from '../config';

interface LandingScreenProps {
  isSigningIn: boolean;
  error: string | null;
  onSignIn: () => void;
  onTryDemo: () => void;
}

const GITHUB_REPO_URL = 'https://github.com/hadihaith/subscriptions';

export function LandingScreen({
  isSigningIn,
  error,
  onSignIn,
  onTryDemo,
}: LandingScreenProps) {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <Cloud size={18} />
            </div>
            <div>
              <div className="brand-title">Subscriptions</div>
              <div className="brand-domain">subscriptions.hadihaidar.tech</div>
            </div>
          </div>

          <nav className="landing-nav-links" aria-label="Landing navigation">
            <a
              href={HOME_SITE_URL}
              className="home-back-link"
              aria-label="Visit owner website (hadihaidar.tech)"
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Owner website</span>
            </a>
            <a href="./privacy.html" className="landing-link">
              Privacy
            </a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-link"
            >
              GitHub
            </a>
          </nav>
        </div>
      </header>

      <main className="landing-main">
        <section className="landing-hero" aria-labelledby="landing-heading">
          <div className="landing-badge">
            <Cloud size={14} aria-hidden="true" />
            <span>Free · Private · Google Drive Sync</span>
          </div>

          <h1 id="landing-heading" className="landing-hero-title">
            Track your subscriptions. Own your data.
          </h1>
          <p className="landing-hero-subtitle">
            A simple personal subscription dashboard for monthly spend, upcoming
            renewals, and categories—saved directly to a single JSON file in
            your own Google Drive.
          </p>

          {error && (
            <div
              className="banner banner-error"
              role="alert"
              style={{ maxWidth: '520px', margin: '0 auto 1.25rem', textAlign: 'left' }}
            >
              <span>{error}</span>
            </div>
          )}

          <div className="landing-cta-row">
            <button
              type="button"
              className="btn btn-primary btn-google-cta"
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
              className="btn btn-secondary btn-demo-cta"
              onClick={onTryDemo}
              disabled={isSigningIn}
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>Preview Demo Mode</span>
            </button>
          </div>
        </section>

        <section className="landing-pillars" aria-label="Key privacy and product highlights">
          <article className="pillar-card">
            <div className="pillar-icon" aria-hidden="true">
              <ShieldCheck size={18} />
            </div>
            <h2>Private Google Drive file</h2>
            <p>
              Uses only the restricted <code>drive.file</code> scope to sync{' '}
              <code>subscriptions-dashboard-data.json</code>—cannot see any
              other files in your Drive.
            </p>
          </article>

          <article className="pillar-card">
            <div className="pillar-icon" aria-hidden="true">
              <Lock size={18} />
            </div>
            <h2>Zero servers or localStorage</h2>
            <p>
              Runs 100% in your browser with no external database, cookies, or
              tracking. Your token stays in tab memory and clears on sign-out.
            </p>
          </article>

          <article className="pillar-card">
            <div className="pillar-icon" aria-hidden="true">
              <BarChart3 size={18} />
            </div>
            <h2>Clear recurring insights</h2>
            <p>
              Monthly and yearly totals, 30-day renewal countdowns, category
              breakdowns, multi-currency estimates, and JSON backup export.
            </p>
          </article>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <span>Static frontend on GitHub Pages · No backend servers</span>
          <nav className="footer-links" aria-label="Footer links">
            <a href="./privacy.html">Privacy Policy</a>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Source Code
            </a>
            <a href={HOME_SITE_URL}>hadihaidar.tech</a>
            <a href="mailto:hadih62005@outlook.com">Contact</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
