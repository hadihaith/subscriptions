import { CalendarClock, CreditCard, TrendingUp, Wallet } from 'lucide-react';
import type { DashboardSummary } from '../types';
import { formatMoney } from '../utils/calculations';
import { formatCountdown, formatPlainDate } from '../utils/temporal';

interface SummaryCardsProps {
  summary: DashboardSummary;
  displayCurrency: string;
}

export function SummaryCards({ summary, displayCurrency }: SummaryCardsProps) {
  const nextCountdown = summary.nextRenewal
    ? formatCountdown(summary.nextRenewal.days)
    : null;

  return (
    <section className="kpi-grid" aria-label="Subscription spend summary">
      <article className="kpi-card">
        <div className="kpi-head">
          <span>Monthly Spend</span>
          <Wallet size={16} aria-hidden="true" />
        </div>
        <div className="kpi-value tabular">
          {formatMoney(summary.monthlyTotal, displayCurrency)}
        </div>
        <div className="kpi-sub">
          {summary.activeCount} active
          {summary.pausedCount > 0 ? ` · ${summary.pausedCount} paused` : ''}
          {summary.hasMixedCurrencies ? ` · est. in ${displayCurrency}` : ''}
        </div>
      </article>

      <article className="kpi-card">
        <div className="kpi-head">
          <span>Yearly Projection</span>
          <TrendingUp size={16} aria-hidden="true" />
        </div>
        <div className="kpi-value tabular">
          {formatMoney(summary.yearlyTotal, displayCurrency)}
        </div>
        <div className="kpi-sub">
          Annualized active recurring cost
        </div>
      </article>

      <article className="kpi-card">
        <div className="kpi-head">
          <span>Due Next 30 Days</span>
          <CreditCard size={16} aria-hidden="true" />
        </div>
        <div className="kpi-value tabular">
          {formatMoney(summary.dueNext30DaysTotal, displayCurrency)}
        </div>
        <div className="kpi-sub">
          {summary.dueNext30DaysCount}{' '}
          {summary.dueNext30DaysCount === 1 ? 'charge' : 'charges'} upcoming
        </div>
      </article>

      <article className="kpi-card">
        <div className="kpi-head">
          <span>Next Renewal</span>
          <CalendarClock size={16} aria-hidden="true" />
        </div>
        {summary.nextRenewal && nextCountdown ? (
          <>
            <div
              className="kpi-value"
              style={{
                fontSize: '1.25rem',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
              title={summary.nextRenewal.subscription.name}
            >
              {summary.nextRenewal.subscription.name}
            </div>
            <div className="kpi-sub">
              {formatPlainDate(summary.nextRenewal.subscription.nextBillingDate)}{' '}
              · <strong>{nextCountdown.label}</strong>
            </div>
          </>
        ) : (
          <>
            <div className="kpi-value">—</div>
            <div className="kpi-sub">No active renewals scheduled</div>
          </>
        )}
      </article>
    </section>
  );
}
