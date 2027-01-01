import type { Subscription, SubscriptionCategory, BillingCycle } from './types';

export const GOOGLE_CLIENT_ID: string =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '692614891103-hlu1jvp4nd6gr7bbhc4qm1ndemuc9qte.apps.googleusercontent.com';

export const HOME_SITE_URL = 'https://hadihaidar.tech';

export const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const DRIVE_FILE_NAME = 'subscriptions-dashboard-data.json';

export interface CurrencyMeta {
  code: string;
  label: string;
  /** Approximate units per 1 USD for cross-currency summary estimates */
  perUsd: number;
}

export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  { code: 'USD', label: 'USD ($)', perUsd: 1 },
  { code: 'KWD', label: 'KWD (KD)', perUsd: 0.307 },
  { code: 'EUR', label: 'EUR (€)', perUsd: 0.92 },
  { code: 'GBP', label: 'GBP (£)', perUsd: 0.79 },
  { code: 'SAR', label: 'SAR (﷼)', perUsd: 3.75 },
  { code: 'AED', label: 'AED (د.إ)', perUsd: 3.6725 },
  { code: 'CAD', label: 'CAD ($)', perUsd: 1.38 },
  { code: 'AUD', label: 'AUD ($)', perUsd: 1.54 },
  { code: 'JPY', label: 'JPY (¥)', perUsd: 154 },
];

export const SUBSCRIPTION_CATEGORIES: SubscriptionCategory[] = [
  'Streaming',
  'Software',
  'Cloud & Hosting',
  'AI & Dev Tools',
  'Gaming',
  'Productivity',
  'Music & Audio',
  'News & Reading',
  'Fitness & Health',
  'Utilities',
  'Other',
];

export const BILLING_CYCLE_LABELS: Record<BillingCycle, { label: string; short: string }> = {
  weekly: { label: 'Weekly', short: '/wk' },
  monthly: { label: 'Monthly', short: '/mo' },
  quarterly: { label: 'Quarterly', short: '/qtr' },
  yearly: { label: 'Yearly', short: '/yr' },
};

export const CATEGORY_COLORS: Record<SubscriptionCategory, string> = {
  Streaming: '#e11d48',
  Software: '#2563eb',
  'Cloud & Hosting': '#0891b2',
  'AI & Dev Tools': '#7c3aed',
  Gaming: '#9333ea',
  Productivity: '#0f766e',
  'Music & Audio': '#16a34a',
  'News & Reading': '#d97706',
  'Fitness & Health': '#ea580c',
  Utilities: '#475569',
  Other: '#64748b',
};

export const ACCENT_SWATCHES: string[] = [
  '#0f766e',
  '#2563eb',
  '#7c3aed',
  '#e11d48',
  '#ea580c',
  '#d97706',
  '#16a34a',
  '#475569',
];

export function createDemoSubscriptions(todayIso: string): Subscription[] {
  const now = new Date().toISOString();
  const baseDate = globalThis.Temporal.PlainDate.from(todayIso);
  const offset = (days: number) => baseDate.add({ days }).toString();

  return [
    {
      id: 'demo-1',
      name: 'GitHub Copilot Pro',
      cost: 10,
      currency: 'USD',
      billingCycle: 'monthly',
      nextBillingDate: offset(3),
      category: 'AI & Dev Tools',
      status: 'active',
      paymentMethod: 'Visa ••4242',
      url: 'https://github.com/settings/billing',
      notes: 'Individual developer plan',
      color: '#7c3aed',
      autoRenew: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo-2',
      name: 'Cloudflare Registrar',
      cost: 10.44,
      currency: 'USD',
      billingCycle: 'yearly',
      nextBillingDate: offset(42),
      category: 'Cloud & Hosting',
      status: 'active',
      paymentMethod: 'Visa ••4242',
      url: 'https://dash.cloudflare.com',
      notes: 'hadihaidar.tech domain renewal',
      color: '#0891b2',
      autoRenew: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo-3',
      name: 'Spotify Premium',
      cost: 11.99,
      currency: 'USD',
      billingCycle: 'monthly',
      nextBillingDate: offset(9),
      category: 'Music & Audio',
      status: 'active',
      paymentMethod: 'Apple Pay',
      url: 'https://www.spotify.com/account',
      notes: 'Individual plan',
      color: '#16a34a',
      autoRenew: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo-4',
      name: 'Netflix Standard',
      cost: 15.49,
      currency: 'USD',
      billingCycle: 'monthly',
      nextBillingDate: offset(0),
      category: 'Streaming',
      status: 'active',
      paymentMethod: 'Mastercard ••8810',
      url: 'https://www.netflix.com/youraccount',
      notes: '1080p ad-free',
      color: '#e11d48',
      autoRenew: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo-5',
      name: 'Notion Plus',
      cost: 96,
      currency: 'USD',
      billingCycle: 'yearly',
      nextBillingDate: offset(118),
      category: 'Productivity',
      status: 'active',
      paymentMethod: 'Visa ••4242',
      url: 'https://www.notion.so',
      notes: 'Annual billing discount',
      color: '#0f766e',
      autoRenew: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo-6',
      name: 'PlayStation Plus Extra',
      cost: 39.99,
      currency: 'USD',
      billingCycle: 'quarterly',
      nextBillingDate: offset(19),
      category: 'Gaming',
      status: 'paused',
      paymentMethod: 'PayPal',
      url: 'https://www.playstation.com',
      notes: 'Paused until next major release',
      color: '#2563eb',
      autoRenew: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'demo-7',
      name: 'iCloud+ 200GB',
      cost: 2.99,
      currency: 'USD',
      billingCycle: 'monthly',
      nextBillingDate: offset(-2),
      category: 'Cloud & Hosting',
      status: 'active',
      paymentMethod: 'Apple Pay',
      url: 'https://www.icloud.com',
      notes: 'Device backups and Private Relay',
      color: '#2563eb',
      autoRenew: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
