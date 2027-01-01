import { useRef } from 'react';
import {
  Download,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { BILLING_CYCLE_LABELS, SUBSCRIPTION_CATEGORIES } from '../config';
import type {
  SortOption,
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
} from '../types';
import { formatMoney, toMonthlyAmount } from '../utils/calculations';
import { daysUntil, formatCountdown, formatPlainDate } from '../utils/temporal';

interface SubscriptionListProps {
  subscriptions: Subscription[];
  totalCount: number;
  searchQuery: string;
  statusFilter: 'all' | SubscriptionStatus;
  categoryFilter: 'all' | SubscriptionCategory;
  sortBy: SortOption;
  onSearchChange: (q: string) => void;
  onStatusFilterChange: (s: 'all' | SubscriptionStatus) => void;
  onCategoryFilterChange: (c: 'all' | SubscriptionCategory) => void;
  onSortChange: (sort: SortOption) => void;
  onAdd: () => void;
  onEdit: (sub: Subscription) => void;
  onTogglePause: (sub: Subscription) => void;
  onRequestDelete: (sub: Subscription) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
}

const STATUS_TABS: Array<{ id: 'all' | SubscriptionStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'paused', label: 'Paused' },
  { id: 'cancelled', label: 'Cancelled' },
];

export function SubscriptionList({
  subscriptions,
  totalCount,
  searchQuery,
  statusFilter,
  categoryFilter,
  sortBy,
  onSearchChange,
  onStatusFilterChange,
  onCategoryFilterChange,
  onSortChange,
  onAdd,
  onEdit,
  onTogglePause,
  onRequestDelete,
  onExportJson,
  onImportJson,
}: SubscriptionListProps) {
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const getInitials = (name: string) => {
    const words = name.trim().split(/\s+/);
    if (words.length >= 2) {
      return `${words[0][0]}${words[1][0]}`.toUpperCase();
    }
    return name.trim().slice(0, 2).toUpperCase();
  };

  return (
    <section className="subs-section" aria-label="Subscriptions list">
      <div className="subs-toolbar">
        <div className="subs-toolbar-top">
          <div>
            <h2 className="panel-title">All Subscriptions</h2>
            <span className="panel-subtitle">
              Showing {subscriptions.length} of {totalCount}
            </span>
          </div>

          <div className="subs-toolbar-actions">
            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              aria-label="Import subscriptions JSON file"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onImportJson(file);
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => importInputRef.current?.click()}
              title="Import subscriptions from a JSON backup"
            >
              <Upload size={14} aria-hidden="true" />
              <span>Import</span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onExportJson}
              disabled={totalCount === 0}
              title="Download a JSON backup of your subscriptions"
            >
              <Download size={14} aria-hidden="true" />
              <span>Export</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={onAdd}>
              <Plus size={16} aria-hidden="true" />
              <span>Add Subscription</span>
            </button>
          </div>
        </div>

        <div className="subs-filters">
          <div className="search-wrap">
            <Search size={15} aria-hidden="true" />
            <label htmlFor="sub-search" className="visually-hidden">
              Search subscriptions
            </label>
            <input
              id="sub-search"
              type="search"
              className="search-input"
              placeholder="Search name, category, payment method…"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <div className="status-pills" role="group" aria-label="Filter by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`status-pill-btn ${statusFilter === tab.id ? 'active' : ''}`}
                aria-pressed={statusFilter === tab.id}
                onClick={() => onStatusFilterChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <label htmlFor="category-filter" className="visually-hidden">
            Filter by category
          </label>
          <select
            id="category-filter"
            className="filter-select"
            value={categoryFilter}
            onChange={(e) =>
              onCategoryFilterChange(e.target.value as 'all' | SubscriptionCategory)
            }
          >
            <option value="all">All categories</option>
            {SUBSCRIPTION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label htmlFor="sort-select" className="visually-hidden">
            Sort subscriptions
          </label>
          <select
            id="sort-select"
            className="filter-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as SortOption)}
          >
            <option value="renewal">Sort: Next renewal</option>
            <option value="cost-desc">Sort: Cost (High → Low)</option>
            <option value="cost-asc">Sort: Cost (Low → High)</option>
            <option value="name">Sort: Name (A → Z)</option>
          </select>
        </div>
      </div>

      {subscriptions.length === 0 ? (
        <div className="empty-state">
          <h3>
            {totalCount === 0
              ? 'No subscriptions tracked yet'
              : 'No matching subscriptions'}
          </h3>
          <p>
            {totalCount === 0
              ? 'Add your first subscription and it will automatically sync to your Google Drive.'
              : 'Try adjusting your search query or clearing your status and category filters.'}
          </p>
          {totalCount === 0 && (
            <button type="button" className="btn btn-primary" onClick={onAdd}>
              <Plus size={16} aria-hidden="true" />
              <span>Add your first subscription</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="table-wrap">
            <table className="subs-table">
              <thead>
                <tr>
                  <th scope="col">Service</th>
                  <th scope="col">Cost</th>
                  <th scope="col">Next Renewal</th>
                  <th scope="col">Payment</th>
                  <th scope="col">Status</th>
                  <th scope="col" style={{ textAlign: 'right' }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {subscriptions.map((sub) => {
                  const days = daysUntil(sub.nextBillingDate);
                  const countdown = formatCountdown(days);
                  const monthlyEq = toMonthlyAmount(sub.cost, sub.billingCycle);
                  const cycleShort = BILLING_CYCLE_LABELS[sub.billingCycle].short;

                  return (
                    <tr key={sub.id}>
                      <td>
                        <div className="service-cell">
                          <div
                            className="service-avatar"
                            style={{ background: sub.color || '#0f766e' }}
                            aria-hidden="true"
                          >
                            {getInitials(sub.name)}
                          </div>
                          <div>
                            <div className="service-name-row">
                              <span>{sub.name}</span>
                              {sub.url && (
                                <a
                                  href={sub.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={`Open ${sub.name} billing page`}
                                  aria-label={`Open ${sub.name} billing page`}
                                >
                                  <ExternalLink size={13} aria-hidden="true" />
                                </a>
                              )}
                            </div>
                            <div className="service-meta">
                              {sub.category}
                              {sub.notes ? ` · ${sub.notes}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="cost-main mono">
                          {formatMoney(sub.cost, sub.currency)}{' '}
                          <span className="service-meta">{cycleShort}</span>
                        </div>
                        {sub.billingCycle !== 'monthly' && (
                          <div className="cost-sub mono">
                            ≈ {formatMoney(monthlyEq, sub.currency)}/mo
                          </div>
                        )}
                      </td>

                      <td>
                        <div className="tabular" style={{ fontWeight: 500 }}>
                          {formatPlainDate(sub.nextBillingDate)}
                        </div>
                        {sub.status === 'active' && (
                          <span
                            className={`badge badge-${countdown.tone}`}
                            style={{ marginTop: '0.2rem' }}
                          >
                            {countdown.label}
                          </span>
                        )}
                      </td>

                      <td>
                        <div>{sub.paymentMethod || '—'}</div>
                        <div className="service-meta">
                          {sub.autoRenew ? 'Auto-renew' : 'Manual renewal'}
                        </div>
                      </td>

                      <td>
                        <span className={`badge badge-${sub.status}`}>
                          {sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                        </span>
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => onEdit(sub)}
                            title={`Edit ${sub.name}`}
                            aria-label={`Edit ${sub.name}`}
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </button>

                          {sub.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="btn btn-ghost btn-icon"
                              onClick={() => onTogglePause(sub)}
                              title={
                                sub.status === 'active'
                                  ? `Pause ${sub.name}`
                                  : `Resume ${sub.name}`
                              }
                              aria-label={
                                sub.status === 'active'
                                  ? `Pause ${sub.name}`
                                  : `Resume ${sub.name}`
                              }
                            >
                              {sub.status === 'active' ? (
                                <Pause size={15} aria-hidden="true" />
                              ) : (
                                <Play size={15} aria-hidden="true" />
                              )}
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn btn-ghost btn-icon"
                            onClick={() => onRequestDelete(sub)}
                            title={`Delete ${sub.name}`}
                            aria-label={`Delete ${sub.name}`}
                            style={{ color: 'var(--danger)' }}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mobile-cards">
            {subscriptions.map((sub) => {
              const days = daysUntil(sub.nextBillingDate);
              const countdown = formatCountdown(days);
              const monthlyEq = toMonthlyAmount(sub.cost, sub.billingCycle);
              const cycleShort = BILLING_CYCLE_LABELS[sub.billingCycle].short;

              return (
                <article key={sub.id} className="sub-mobile-card">
                  <div className="sub-mobile-top">
                    <div className="service-cell">
                      <div
                        className="service-avatar"
                        style={{ background: sub.color || '#0f766e' }}
                        aria-hidden="true"
                      >
                        {getInitials(sub.name)}
                      </div>
                      <div className="service-info">
                        <div className="service-name-row">
                          <span>{sub.name}</span>
                          {sub.url && (
                            <a
                              href={sub.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Open ${sub.name} billing page`}
                              aria-label={`Open ${sub.name} billing page`}
                            >
                              <ExternalLink size={13} aria-hidden="true" />
                            </a>
                          )}
                        </div>
                        <div className="service-meta">
                          {sub.category}
                          {sub.paymentMethod ? ` · ${sub.paymentMethod}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="sub-mobile-price">
                      <div className="cost-main mono">
                        {formatMoney(sub.cost, sub.currency)}
                        <span className="service-meta">{cycleShort}</span>
                      </div>
                      {sub.billingCycle !== 'monthly' && (
                        <div className="cost-sub mono">
                          ≈ {formatMoney(monthlyEq, sub.currency)}/mo
                        </div>
                      )}
                      <span className={`badge badge-${sub.status}`}>
                        {sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  <div className="sub-mobile-bottom">
                    <div className="sub-mobile-renewal">
                      <div className="service-meta">
                        Next: {formatPlainDate(sub.nextBillingDate)}
                      </div>
                      {sub.status === 'active' && (
                        <span className={`badge badge-${countdown.tone}`}>
                          {countdown.label}
                        </span>
                      )}
                    </div>

                    <div className="row-actions">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => onEdit(sub)}
                      >
                        Edit
                      </button>
                      {sub.status !== 'cancelled' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onTogglePause(sub)}
                        >
                          {sub.status === 'active' ? 'Pause' : 'Resume'}
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon"
                        onClick={() => onRequestDelete(sub)}
                        aria-label={`Delete ${sub.name}`}
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
