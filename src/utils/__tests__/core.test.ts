import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  advanceBillingDate,
  daysUntil,
  ensureTemporal,
  formatCountdown,
} from '../temporal';
import {
  computeSummary,
  normalizePayload,
  toMonthlyAmount,
  toYearlyAmount,
} from '../calculations';
import {
  createDataFile,
  DriveAuthError,
  findDataFile,
  updateDataFile,
} from '../../services/drive';
import type { Subscription } from '../../types';

beforeAll(async () => {
  await ensureTemporal();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('temporal billing date utilities', () => {
  it('advances weekly, monthly, quarterly, and yearly billing dates without TZ drift', () => {
    expect(advanceBillingDate('2026-01-10', 'weekly')).toBe('2026-01-17');
    expect(advanceBillingDate('2026-01-31', 'monthly')).toBe('2026-02-28');
    expect(advanceBillingDate('2024-01-31', 'monthly')).toBe('2024-02-29');
    expect(advanceBillingDate('2026-01-31', 'quarterly')).toBe('2026-04-30');
    expect(advanceBillingDate('2024-02-29', 'yearly')).toBe('2025-02-28');
  });

  it('computes exact day differentials and countdown tones', () => {
    expect(daysUntil('2026-05-10', '2026-05-05')).toBe(5);
    expect(daysUntil('2026-05-03', '2026-05-05')).toBe(-2);
    expect(formatCountdown(-2)).toEqual({ label: 'Overdue 2d', tone: 'overdue' });
    expect(formatCountdown(0)).toEqual({ label: 'Due today', tone: 'urgent' });
    expect(formatCountdown(1)).toEqual({ label: 'Tomorrow', tone: 'urgent' });
    expect(formatCountdown(5)).toEqual({ label: 'In 5 days', tone: 'soon' });
    expect(formatCountdown(20)).toEqual({ label: 'In 20 days', tone: 'normal' });
  });
});

describe('subscription calculations & normalization', () => {
  const sampleSubs: Subscription[] = [
    {
      id: '1',
      name: 'Cloud',
      cost: 120,
      currency: 'USD',
      billingCycle: 'yearly',
      nextBillingDate: '2026-05-20',
      category: 'Cloud & Hosting',
      status: 'active',
      autoRenew: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: '2',
      name: 'Streaming',
      cost: 15,
      currency: 'USD',
      billingCycle: 'monthly',
      nextBillingDate: '2026-05-08',
      category: 'Streaming',
      status: 'active',
      autoRenew: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: '3',
      name: 'Paused Gym',
      cost: 50,
      currency: 'USD',
      billingCycle: 'monthly',
      nextBillingDate: '2026-05-06',
      category: 'Fitness & Health',
      status: 'paused',
      autoRenew: false,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ];

  it('normalizes monthly and yearly amounts across cycles', () => {
    expect(toMonthlyAmount(120, 'yearly')).toBeCloseTo(10, 5);
    expect(toYearlyAmount(10, 'monthly')).toBeCloseTo(120, 5);
    expect(toMonthlyAmount(30, 'quarterly')).toBeCloseTo(10, 5);
    expect(toYearlyAmount(10, 'weekly')).toBeCloseTo(520, 5);
  });

  it('computes summary excluding paused/cancelled and sorts categories descending', () => {
    const summary = computeSummary(sampleSubs, 'USD', '2026-05-05');
    expect(summary.activeCount).toBe(2);
    expect(summary.pausedCount).toBe(1);
    expect(summary.monthlyTotal).toBeCloseTo(25, 5);
    expect(summary.yearlyTotal).toBeCloseTo(300, 5);
    expect(summary.dueNext30DaysCount).toBe(2);
    expect(summary.dueNext30DaysTotal).toBeCloseTo(135, 5);
    expect(summary.hasMixedCurrencies).toBe(false);
    expect(summary.nextRenewal?.subscription.id).toBe('2');
    expect(summary.categoryBreakdown[0].category).toBe('Streaming');
    expect(summary.categoryBreakdown[1].category).toBe('Cloud & Hosting');
  });

  it('flags mixed currencies when active subscriptions differ from display currency', () => {
    const mixed: Subscription[] = [
      ...sampleSubs,
      {
        id: '4',
        name: 'Kuwait Fiber',
        cost: 10,
        currency: 'KWD',
        billingCycle: 'monthly',
        nextBillingDate: '2026-05-12',
        category: 'Utilities',
        status: 'active',
        autoRenew: true,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ];
    const summary = computeSummary(mixed, 'USD', '2026-05-05');
    expect(summary.hasMixedCurrencies).toBe(true);
  });

  it('normalizes malformed or partial payloads safely', () => {
    const normalized = normalizePayload({
      settings: { displayCurrency: 'KWD', theme: 'dark' },
      subscriptions: [
        { name: 'Test App', cost: '9.99', billingCycle: 'monthly' },
        { name: '' },
      ],
    });
    expect(normalized.schemaVersion).toBe(1);
    expect(normalized.settings.displayCurrency).toBe('KWD');
    expect(normalized.settings.theme).toBe('dark');
    expect(normalized.subscriptions).toHaveLength(1);
    expect(normalized.subscriptions[0].name).toBe('Test App');
    expect(normalized.subscriptions[0].currency).toBe('KWD');
  });
});

describe('Google Drive REST v3 client', () => {
  it('finds an existing data file', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          files: [{ id: 'file-123', name: 'subscriptions-dashboard-data.json' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const found = await findDataFile('token-abc');
    expect(found?.id).toBe('file-123');
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/drive/v3/files?');
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer token-abc');
  });

  it('creates a multipart/related JSON file on Drive', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ id: 'new-file-1', name: 'subscriptions-dashboard-data.json' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    vi.stubGlobal('fetch', fetchMock);

    const created = await createDataFile('token-abc', {
      schemaVersion: 1,
      updatedAt: '2026-01-01T00:00:00Z',
      settings: { displayCurrency: 'USD', theme: 'system' },
      subscriptions: [],
    });
    expect(created.id).toBe('new-file-1');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('uploadType=multipart');
    expect(init.method).toBe('POST');
    expect(String(init.body)).toContain('subscriptions-dashboard-data.json');
  });

  it('patches an existing Drive file via uploadType=media', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: 'file-123', modifiedTime: '2026-01-02T00:00:00Z' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    vi.stubGlobal('fetch', fetchMock);

    const res = await updateDataFile('token-abc', 'file-123', {
      schemaVersion: 1,
      updatedAt: '2026-01-02T00:00:00Z',
      settings: { displayCurrency: 'USD', theme: 'dark' },
      subscriptions: [],
    });
    expect(res.modifiedTime).toBe('2026-01-02T00:00:00Z');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/files/file-123?uploadType=media');
    expect(init.method).toBe('PATCH');
  });

  it('throws DriveAuthError on HTTP 401', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('Unauthorized', { status: 401 }))
    );

    await expect(findDataFile('expired-token')).rejects.toBeInstanceOf(DriveAuthError);
  });
});
