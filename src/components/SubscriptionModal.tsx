import { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import {
  ACCENT_SWATCHES,
  BILLING_CYCLE_LABELS,
  CATEGORY_COLORS,
  SUBSCRIPTION_CATEGORIES,
  SUPPORTED_CURRENCIES,
} from '../config';
import type {
  BillingCycle,
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
} from '../types';
import {
  formatMoney,
  toMonthlyAmount,
  toYearlyAmount,
} from '../utils/calculations';
import {
  attachDialogLightDismissFallback,
  attachFormValidation,
} from '../utils/formA11y';
import { todayPlainDate } from '../utils/temporal';

export interface SubscriptionFormValues {
  name: string;
  cost: number;
  currency: string;
  billingCycle: BillingCycle;
  nextBillingDate: string;
  category: SubscriptionCategory;
  status: SubscriptionStatus;
  paymentMethod?: string;
  url?: string;
  notes?: string;
  color: string;
  autoRenew: boolean;
}

interface SubscriptionModalProps {
  open: boolean;
  editing: Subscription | null;
  defaultCurrency: string;
  onClose: () => void;
  onSave: (values: SubscriptionFormValues) => void;
}

export function SubscriptionModal({
  open,
  editing,
  defaultCurrency,
  onClose,
  onSave,
}: SubscriptionModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const idPrefix = useId();

  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [currency, setCurrency] = useState(defaultCurrency);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [nextBillingDate, setNextBillingDate] = useState(() => todayPlainDate());
  const [category, setCategory] = useState<SubscriptionCategory>('Software');
  const [status, setStatus] = useState<SubscriptionStatus>('active');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [color, setColor] = useState(ACCENT_SWATCHES[0]);
  const [autoRenew, setAutoRenew] = useState(true);

  useEffect(() => {
    if (!open) return;

    if (editing) {
      setName(editing.name);
      setCost(String(editing.cost));
      setCurrency(editing.currency);
      setBillingCycle(editing.billingCycle);
      setNextBillingDate(editing.nextBillingDate);
      setCategory(editing.category);
      setStatus(editing.status);
      setPaymentMethod(editing.paymentMethod ?? '');
      setUrl(editing.url ?? '');
      setNotes(editing.notes ?? '');
      setColor(editing.color ?? CATEGORY_COLORS[editing.category] ?? ACCENT_SWATCHES[0]);
      setAutoRenew(editing.autoRenew);
    } else {
      setName('');
      setCost('');
      setCurrency(defaultCurrency);
      setBillingCycle('monthly');
      setNextBillingDate(todayPlainDate());
      setCategory('Software');
      setStatus('active');
      setPaymentMethod('');
      setUrl('');
      setNotes('');
      setColor(ACCENT_SWATCHES[0]);
      setAutoRenew(true);
    }
  }, [open, editing, defaultCurrency]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);
    const detachLightDismiss = attachDialogLightDismissFallback(dialog);

    return () => {
      dialog.removeEventListener('close', handleClose);
      detachLightDismiss();
    };
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const form = formRef.current;
    if (!open || !form) return;
    return attachFormValidation(form);
  }, [open, editing]);

  const parsedCost = Number(cost);
  const validCost = Number.isFinite(parsedCost) && parsedCost >= 0 ? parsedCost : 0;
  const monthlyPreview = toMonthlyAmount(validCost, billingCycle);
  const yearlyPreview = toYearlyAmount(validCost, billingCycle);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = formRef.current;
    if (form && !form.checkValidity()) {
      form.reportValidity();
      return;
    }

    onSave({
      name: name.trim(),
      cost: Number(parsedCost.toFixed(3)),
      currency,
      billingCycle,
      nextBillingDate,
      category,
      status,
      paymentMethod: paymentMethod.trim() || undefined,
      url: url.trim() || undefined,
      notes: notes.trim() || undefined,
      color,
      autoRenew,
    });
  };

  const titleId = `${idPrefix}-title`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id={titleId} className="dialog-title">
          {editing ? 'Edit Subscription' : 'Add Subscription'}
        </h1>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} noValidate>
        <div className="dialog-body">
          <div className="field">
            <label htmlFor={`${idPrefix}-name`}>Service Name</label>
            <span id={`${idPrefix}-name-hint`} className="field-hint">
              Example: Netflix, GitHub Copilot, iCloud+
            </span>
            <input
              id={`${idPrefix}-name`}
              type="text"
              required
              autoFocus
              maxLength={80}
              aria-describedby={`${idPrefix}-name-hint`}
              data-error={`${idPrefix}-name-error`}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <div id={`${idPrefix}-name-error`} className="error-msg">
              <span role="img" aria-label="Error">
                ⚠
              </span>{' '}
              Enter a subscription name.
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor={`${idPrefix}-cost`}>Cost per Cycle</label>
              <span id={`${idPrefix}-cost-hint`} className="field-hint">
                Enter 0 or higher
              </span>
              <input
                id={`${idPrefix}-cost`}
                type="number"
                required
                min="0"
                step="0.001"
                inputMode="decimal"
                aria-describedby={`${idPrefix}-cost-hint`}
                data-error={`${idPrefix}-cost-error`}
                value={cost}
                onChange={(e) => setCost(e.target.value)}
              />
              <div id={`${idPrefix}-cost-error`} className="error-msg">
                <span role="img" aria-label="Error">
                  ⚠
                </span>{' '}
                Enter a valid non-negative amount.
              </div>
            </div>

            <div className="field">
              <label htmlFor={`${idPrefix}-currency`}>Currency</label>
              <span className="field-hint">Billing currency</span>
              <select
                id={`${idPrefix}-currency`}
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor={`${idPrefix}-cycle`}>Billing Cycle</label>
              <select
                id={`${idPrefix}-cycle`}
                value={billingCycle}
                onChange={(e) => setBillingCycle(e.target.value as BillingCycle)}
              >
                {(Object.keys(BILLING_CYCLE_LABELS) as BillingCycle[]).map(
                  (cycle) => (
                    <option key={cycle} value={cycle}>
                      {BILLING_CYCLE_LABELS[cycle].label}
                    </option>
                  )
                )}
              </select>
            </div>

            <div className="field">
              <label htmlFor={`${idPrefix}-date`}>Next Billing Date</label>
              <input
                id={`${idPrefix}-date`}
                type="date"
                required
                data-error={`${idPrefix}-date-error`}
                value={nextBillingDate}
                onChange={(e) => setNextBillingDate(e.target.value)}
              />
              <div id={`${idPrefix}-date-error`} className="error-msg">
                <span role="img" aria-label="Error">
                  ⚠
                </span>{' '}
                Choose the next billing date.
              </div>
            </div>
          </div>

          <div className="cost-preview" aria-live="polite">
            <span>
              Monthly eq.: <strong>{formatMoney(monthlyPreview, currency)}</strong>
            </span>
            <span>
              Yearly eq.: <strong>{formatMoney(yearlyPreview, currency)}</strong>
            </span>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor={`${idPrefix}-category`}>Category</label>
              <select
                id={`${idPrefix}-category`}
                value={category}
                onChange={(e) => {
                  const nextCat = e.target.value as SubscriptionCategory;
                  setCategory(nextCat);
                  if (!editing) {
                    setColor(CATEGORY_COLORS[nextCat] ?? ACCENT_SWATCHES[0]);
                  }
                }}
              >
                {SUBSCRIPTION_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor={`${idPrefix}-status`}>Status</label>
              <select
                id={`${idPrefix}-status`}
                value={status}
                onChange={(e) => setStatus(e.target.value as SubscriptionStatus)}
              >
                <option value="active">Active</option>
                <option value="paused">Paused</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="field">
              <label htmlFor={`${idPrefix}-payment`}>
                Payment Method (optional)
              </label>
              <span id={`${idPrefix}-payment-hint`} className="field-hint">
                Example: Visa ••4242, Apple Pay
              </span>
              <input
                id={`${idPrefix}-payment`}
                type="text"
                maxLength={60}
                aria-describedby={`${idPrefix}-payment-hint`}
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
            </div>

            <div className="field">
              <label htmlFor={`${idPrefix}-url`}>Manage URL (optional)</label>
              <span id={`${idPrefix}-url-hint`} className="field-hint">
                Include https://
              </span>
              <input
                id={`${idPrefix}-url`}
                type="url"
                aria-describedby={`${idPrefix}-url-hint`}
                data-error={`${idPrefix}-url-error`}
                placeholder="https://..."
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <div id={`${idPrefix}-url-error`} className="error-msg">
                <span role="img" aria-label="Error">
                  ⚠
                </span>{' '}
                Enter a full URL starting with https:// or http://.
              </div>
            </div>
          </div>

          <div className="field">
            <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
              Badge Color
            </span>
            <div className="swatch-row" role="group" aria-label="Badge color">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className="swatch-btn"
                  style={{ background: hex }}
                  aria-label={`Select color ${hex}`}
                  aria-pressed={color.toLowerCase() === hex.toLowerCase()}
                  onClick={() => setColor(hex)}
                />
              ))}
            </div>
          </div>

          <div className="field">
            <label htmlFor={`${idPrefix}-notes`}>Notes (optional)</label>
            <textarea
              id={`${idPrefix}-notes`}
              rows={2}
              maxLength={240}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={autoRenew}
              onChange={(e) => setAutoRenew(e.target.checked)}
            />
            <span>Automatically renews on billing date</span>
          </label>
        </div>

        <div className="dialog-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => dialogRef.current?.close()}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            {editing ? 'Save Changes' : 'Add Subscription'}
          </button>
        </div>
      </form>
    </dialog>
  );
}
