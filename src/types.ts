export type BillingCycle = 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type SubscriptionStatus = 'active' | 'paused' | 'cancelled';

export type SubscriptionCategory =
  | 'Streaming'
  | 'Software'
  | 'Cloud & Hosting'
  | 'AI & Dev Tools'
  | 'Gaming'
  | 'Productivity'
  | 'Music & Audio'
  | 'News & Reading'
  | 'Fitness & Health'
  | 'Utilities'
  | 'Other';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface Subscription {
  id: string;
  name: string;
  cost: number;
  currency: string;
  billingCycle: BillingCycle;
  nextBillingDate: string; // ISO PlainDate YYYY-MM-DD
  category: SubscriptionCategory;
  status: SubscriptionStatus;
  paymentMethod?: string;
  url?: string;
  notes?: string;
  color?: string;
  autoRenew: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardSettings {
  displayCurrency: string;
  theme: ThemePreference;
}

export interface SubscriptionsPayload {
  schemaVersion: 1;
  updatedAt: string;
  settings: DashboardSettings;
  subscriptions: Subscription[];
}

export interface DriveUser {
  displayName?: string;
  emailAddress?: string;
  photoLink?: string;
}

export type SyncState = 'idle' | 'loading' | 'saving' | 'synced' | 'error' | 'expired';

export type SortOption = 'renewal' | 'cost-desc' | 'cost-asc' | 'name';

export interface CategorySummary {
  category: SubscriptionCategory;
  monthlyTotal: number;
  count: number;
  share: number; // 0..100
  color: string;
}

export interface DashboardSummary {
  monthlyTotal: number;
  yearlyTotal: number;
  dueNext30DaysTotal: number;
  dueNext30DaysCount: number;
  activeCount: number;
  pausedCount: number;
  cancelledCount: number;
  hasMixedCurrencies: boolean;
  nextRenewal: {
    subscription: Subscription;
    days: number;
  } | null;
  categoryBreakdown: CategorySummary[];
}
