import type { Temporal as TemporalNS } from 'temporal-polyfill';
import type { BillingCycle } from '../types';

declare global {
  // eslint-disable-next-line no-var
  var Temporal: typeof TemporalNS;
}

let temporalReady: Promise<void> | null = null;

/**
 * Feature-detects native Temporal and dynamically loads temporal-polyfill
 * only when native support is absent.
 */
export function ensureTemporal(): Promise<void> {
  if (typeof globalThis.Temporal !== 'undefined') {
    return Promise.resolve();
  }
  if (!temporalReady) {
    temporalReady = import('temporal-polyfill').then((mod) => {
      if (typeof globalThis.Temporal === 'undefined') {
        globalThis.Temporal = mod.Temporal;
      }
    });
  }
  return temporalReady;
}

export function todayPlainDate(): string {
  return globalThis.Temporal.Now.plainDateISO().toString();
}

export function advanceBillingDate(
  isoDate: string,
  cycle: BillingCycle,
  steps = 1
): string {
  const date = globalThis.Temporal.PlainDate.from(isoDate);
  const duration =
    cycle === 'weekly'
      ? { weeks: steps }
      : cycle === 'monthly'
        ? { months: steps }
        : cycle === 'quarterly'
          ? { months: 3 * steps }
          : { years: steps };

  return date.add(duration, { overflow: 'constrain' }).toString();
}

export function daysUntil(isoDate: string, fromIsoDate?: string): number {
  const from = globalThis.Temporal.PlainDate.from(fromIsoDate ?? todayPlainDate());
  const target = globalThis.Temporal.PlainDate.from(isoDate);
  return from.until(target, { largestUnit: 'day' }).days;
}

export function formatPlainDate(isoDate: string): string {
  try {
    const date = globalThis.Temporal.PlainDate.from(isoDate);
    return date.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

export function formatCountdown(days: number): {
  label: string;
  tone: 'overdue' | 'urgent' | 'soon' | 'normal';
} {
  if (days < 0) {
    const abs = Math.abs(days);
    return {
      label: abs === 1 ? 'Overdue 1d' : `Overdue ${abs}d`,
      tone: 'overdue',
    };
  }
  if (days === 0) {
    return { label: 'Due today', tone: 'urgent' };
  }
  if (days === 1) {
    return { label: 'Tomorrow', tone: 'urgent' };
  }
  if (days <= 7) {
    return { label: `In ${days} days`, tone: 'soon' };
  }
  return { label: `In ${days} days`, tone: 'normal' };
}
