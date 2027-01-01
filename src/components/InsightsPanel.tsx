import { FastForward } from 'lucide-react';
import type { CategorySummary, Subscription } from '../types';
import { formatMoney } from '../utils/calculations';
import { daysUntil, formatCountdown, formatPlainDate } from '../utils/temporal';

interface InsightsPanelProps {
  subscriptions: Subscription[];
  categoryBreakdown: CategorySummary[];
  displayCurrency: string;
  onAdvanceCycle: (sub: Subscription) => void;
}

export function InsightsPanel({
  subscriptions,
  categoryBreakdown,
  displayCurrency,
  onAdvanceCycle,
}: InsightsPanelProps) {
  const upcoming = subscriptions
    .filter((s) => s.status === 'active')
    .map((s) => ({ sub: s, days: daysUntil(s.nextBillingDate) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 5);

  return (
    <section className="insights-grid" aria-label="Renewals and category breakdown">
      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">Upcoming Renewals</h2>
          <span className="panel-subtitle">Next 5 active charges</span>
        </div>

        {upcoming.length === 0 ? (
          <p className="panel-subtitle">
            Add an active subscription to see upcoming billing dates here.
          </p>
        ) : (
          <ul className="upcoming-list">
            {upcoming.map(({ sub, days }) => {
              const countdown = formatCountdown(days);
              return (
                <li key={sub.id} className="upcoming-item">
                  <div className="upcoming-left">
                    <span
                      className="color-dot"
                      style={{ background: sub.color || '#0f766e' }}
                      aria-hidden="true"
                    />
                    <div className="upcoming-meta">
                      <div className="upcoming-name">{sub.name}</div>
                      <div className="upcoming-date">
                        {formatPlainDate(sub.nextBillingDate)}
                      </div>
                    </div>
                  </div>

                  <div className="upcoming-right">
                    <span className="mono" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                      {formatMoney(sub.cost, sub.currency)}
                    </span>
                    <span className={`badge badge-${countdown.tone}`}>
                      {countdown.label}
                    </span>
                    {days <= 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onAdvanceCycle(sub)}
                        title="Advance next billing date by one cycle"
                      >
                        <FastForward size={13} aria-hidden="true" />
                        <span>Renewed</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </article>

      <article className="panel-card">
        <div className="panel-header">
          <h2 className="panel-title">Spend by Category</h2>
          <span className="panel-subtitle">Normalized monthly ({displayCurrency})</span>
        </div>

        {categoryBreakdown.length === 0 ? (
          <p className="panel-subtitle">
            No active subscriptions to break down yet.
          </p>
        ) : (
          <ul className="category-list">
            {categoryBreakdown.map((item) => (
              <li key={item.category}>
                <div className="category-row-head">
                  <span className="category-label">
                    <span
                      className="color-dot"
                      style={{ background: item.color }}
                      aria-hidden="true"
                    />
                    <span>{item.category}</span>
                    <span className="panel-subtitle">({item.count})</span>
                  </span>
                  <span className="mono" style={{ fontSize: '0.82rem' }}>
                    {formatMoney(item.monthlyTotal, displayCurrency)}{' '}
                    <span className="panel-subtitle">
                      ({Math.round(item.share)}%)
                    </span>
                  </span>
                </div>
                <div className="category-track" aria-hidden="true">
                  <div
                    className="category-fill"
                    style={{
                      width: `${Math.max(4, Math.min(100, item.share))}%`,
                      background: item.color,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
