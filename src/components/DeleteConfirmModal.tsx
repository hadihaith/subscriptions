import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import type { Subscription } from '../types';
import { attachDialogLightDismissFallback } from '../utils/formA11y';

interface DeleteConfirmModalProps {
  subscription: Subscription | null;
  onCancel: () => void;
  onConfirm: (subscription: Subscription) => void;
}

export function DeleteConfirmModal({
  subscription,
  onCancel,
  onConfirm,
}: DeleteConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onCancel();
    };

    dialog.addEventListener('close', handleClose);
    const detach = attachDialogLightDismissFallback(dialog);

    return () => {
      dialog.removeEventListener('close', handleClose);
      detach();
    };
  }, [onCancel]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (subscription && !dialog.open) {
      dialog.showModal();
    } else if (!subscription && dialog.open) {
      dialog.close();
    }
  }, [subscription]);

  return (
    <dialog
      ref={dialogRef}
      className="dialog-sm"
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="dialog-header">
        <h1 id={titleId} className="dialog-title">
          Remove Subscription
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

      <div className="dialog-body">
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
          Are you sure you want to remove{' '}
          <strong style={{ color: 'var(--text)' }}>{subscription?.name}</strong>?
          This will immediately update your subscription list.
        </p>
      </div>

      <div className="dialog-footer">
        <button
          type="button"
          className="btn btn-secondary"
          autoFocus
          onClick={() => dialogRef.current?.close()}
        >
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-danger"
          onClick={() => {
            if (subscription) {
              onConfirm(subscription);
            }
          }}
        >
          Remove
        </button>
      </div>
    </dialog>
  );
}
