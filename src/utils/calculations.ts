import {
  CATEGORY_COLORS,
  SUBSCRIPTION_CATEGORIES,
  SUPPORTED_CURRENCIES,
} from '../config';
import type {
  BillingCycle,
  CategorySummary,
  DashboardSettings,
  DashboardSummary,
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
  SubscriptionsPayload,
  ThemePreference,
} from '../types';
import { daysUntil, todayPlainDate } from './temporal';

const CURRENCY_RATE_MAP = new Map(
  SUPPORTED_CURRENCIES.map((c) => [c.code, c.perUsd])
);

const VALID_CYCLES = new Set<BillingCycle>([
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
]);

const VALID_STATUSES = new Set<SubscriptionStatus>([
  'active',
  'paused',
  'cancelled',
]);

const VALID_CATEGORIES = new Set<SubscriptionCategory>(SUBSCRIPTION_CATEGORIES);
const VALID_THEMES = new Set<ThemePreference>(['system', 'light', 'dark']);

export function toMonthlyAmount(cost: number, cycle: BillingCycle): number {
  switch (cycle) {
    case 'weekly':
      return (cost * 52) / 12;
    case 'monthly':
      return cost;
    case 'quarterly':
      return cost / 3;
    case 'yearly':
      return cost / 12;
  }
}

export function toYearlyAmount(cost: number, cycle: BillingCycle): number {
  switch (cycle) {
    case 'weekly':
      return cost * 52;
    case 'monthly':
      return cost * 12;
    case 'quarterly':
      return cost * 4;
    case 'yearly':
      return cost;
  }
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string
): number {
  const from = fromCurrency.toUpperCase();
  const to = toCurrency.toUpperCase();
  if (from === to) return amount;

  const fromRate = CURRENCY_RATE_MAP.get(from) ?? 1;
  const toRate = CURRENCY_RATE_MAP.get(to) ?? 1;
  const inUsd = amount / fromRate;
  return inUsd * toRate;
}

export function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: currency.toUpperCase(),
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

export function computeSummary(
  subscriptions: Subscription[],
  displayCurrency: string,
  todayIso?: string
): DashboardSummary {
  const today = todayIso ?? todayPlainDate();
  const active = subscriptions.filter((s) => s.status === 'active');
  const pausedCount = subscriptions.filter((s) => s.status === 'paused').length;
  const cancelledCount = subscriptions.filter((s) => s.status === 'cancelled').length;

  const activeCurrencies = new Set(active.map((s) => s.currency.toUpperCase()));
  const hasMixedCurrencies =
    activeCurrencies.size > 1 ||
    (activeCurrencies.size === 1 && !activeCurrencies.has(displayCurrency.toUpperCase()));

  let monthlyTotal = 0;
  let yearlyTotal = 0;
  let dueNext30DaysTotal = 0;
  let dueNext30DaysCount = 0;
  let nextRenewal: { subscription: Subscription; days: number } | null = null;

  const categoryTotals = new Map<
    SubscriptionCategory,
    { monthlyTotal: number; count: number }
  >();

  for (const sub of active) {
    const monthlyConverted = convertCurrency(
      toMonthlyAmount(sub.cost, sub.billingCycle),
      sub.currency,
      displayCurrency
    );
    const yearlyConverted = convertCurrency(
      toYearlyAmount(sub.cost, sub.billingCycle),
      sub.currency,
      displayCurrency
    );

    monthlyTotal += monthlyConverted;
    yearlyTotal += yearlyConverted;

    const existingCat = categoryTotals.get(sub.category) ?? {
      monthlyTotal: 0,
      count: 0,
    };
    existingCat.monthlyTotal += monthlyConverted;
    existingCat.count += 1;
    categoryTotals.set(sub.category, existingCat);

    const diff = daysUntil(sub.nextBillingDate, today);
    if (diff >= 0 && diff <= 30) {
      dueNext30DaysCount += 1;
      dueNext30DaysTotal += convertCurrency(sub.cost, sub.currency, displayCurrency);
    }

    if (
      diff >= 0 &&
      (nextRenewal === null || diff < nextRenewal.days)
    ) {
      nextRenewal = { subscription: sub, days: diff };
    }
  }

  // If all active subscriptions are overdue, fall back to the soonest (least overdue) one
  if (nextRenewal === null && active.length > 0) {
    let soonest = active[0];
    let soonestDays = daysUntil(soonest.nextBillingDate, today);
    for (let i = 1; i < active.length; i++) {
      const d = daysUntil(active[i].nextBillingDate, today);
      if (d > soonestDays) {
        soonest = active[i];
        soonestDays = d;
      }
    }
    nextRenewal = { subscription: soonest, days: soonestDays };
  }

  const categoryBreakdown: CategorySummary[] = Array.from(categoryTotals.entries())
    .map(([category, info]) => ({
      category,
      monthlyTotal: info.monthlyTotal,
      count: info.count,
      share: monthlyTotal > 0 ? (info.monthlyTotal / monthlyTotal) * 100 : 0,
      color: CATEGORY_COLORS[category] ?? '#64748b',
    }))
    .sort((a, b) => b.monthlyTotal - a.monthlyTotal);

  return {
    monthlyTotal,
    yearlyTotal,
    dueNext30DaysTotal,
    dueNext30DaysCount,
    activeCount: active.length,
    pausedCount,
    cancelledCount,
    hasMixedCurrencies,
    nextRenewal,
    categoryBreakdown,
  };
}

export function createEmptyPayload(): SubscriptionsPayload {
  return {
    schemaVersion: 1,
    updatedAt: new Date().toISOString(),
    settings: {
      displayCurrency: 'USD',
      theme: 'system',
    },
    subscriptions: [],
  };
}

function isPlainDateString(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  try {
    globalThis.Temporal.PlainDate.from(value);
    return true;
  } catch {
    return false;
  }
}

export function normalizePayload(raw: unknown): SubscriptionsPayload {
  const fallback = createEmptyPayload();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const obj = raw as Record<string, unknown>;
  const rawSettings = (obj.settings ?? {}) as Record<string, unknown>;

  const displayCurrency =
    typeof rawSettings.displayCurrency === 'string' &&
    CURRENCY_RATE_MAP.has(rawSettings.displayCurrency.toUpperCase())
      ? rawSettings.displayCurrency.toUpperCase()
      : 'USD';

  const theme: ThemePreference = VALID_THEMES.has(rawSettings.theme as ThemePreference)
    ? (rawSettings.theme as ThemePreference)
    : 'system';

  const settings: DashboardSettings = { displayCurrency, theme };

  const rawList = Array.isArray(obj.subscriptions)
    ? obj.subscriptions
    : Array.isArray(raw)
      ? raw
      : [];

  const today = todayPlainDate();
  const now = new Date().toISOString();

  const subscriptions: Subscription[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name.trim() : '';
    if (!name) continue;

    const costNum = Number(rec.cost);
    const cost = Number.isFinite(costNum) && costNum >= 0 ? costNum : 0;

    const currency =
      typeof rec.currency === 'string' && rec.currency.trim().length === 3
        ? rec.currency.trim().toUpperCase()
        : displayCurrency;

    const billingCycle: BillingCycle = VALID_CYCLES.has(rec.billingCycle as BillingCycle)
      ? (rec.billingCycle as BillingCycle)
      : 'monthly';

    const status: SubscriptionStatus = VALID_STATUSES.has(
      rec.status as SubscriptionStatus
    )
      ? (rec.status as SubscriptionStatus)
      : 'active';

    const category: SubscriptionCategory = VALID_CATEGORIES.has(
      rec.category as SubscriptionCategory
    )
      ? (rec.category as SubscriptionCategory)
      : 'Other';

    const nextBillingDate = isPlainDateString(rec.nextBillingDate)
      ? rec.nextBillingDate
      : today;

    subscriptions.push({
      id:
        typeof rec.id === 'string' && rec.id.trim()
          ? rec.id.trim()
          : crypto.randomUUID(),
      name,
      cost,
      currency,
      billingCycle,
      nextBillingDate,
      category,
      status,
      paymentMethod:
        typeof rec.paymentMethod === 'string' && rec.paymentMethod.trim()
          ? rec.paymentMethod.trim()
          : undefined,
      url:
        typeof rec.url === 'string' && rec.url.trim()
          ? rec.url.trim()
          : undefined,
      notes:
        typeof rec.notes === 'string' && rec.notes.trim()
          ? rec.notes.trim()
          : undefined,
      color:
        typeof rec.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(rec.color)
          ? rec.color
          : CATEGORY_COLORS[category],
      autoRenew: typeof rec.autoRenew === 'boolean' ? rec.autoRenew : true,
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : now,
      updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : now,
    });
  }

  return {
    schemaVersion: 1,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : now,
    settings,
    subscriptions,
  };
}
