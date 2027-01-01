/**
 * Synchronizes ARIA invalid state, dynamic aria-describedby error linking,
 * polite live announcements, and :user-invalid fallback for older browsers.
 */
export function attachFormValidation(form: HTMLFormElement): () => void {
  const supportsUserInvalid =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('selector(:user-invalid)');

  const dirtyState = new WeakMap<
    HTMLElement,
    { hasInteracted: boolean; hasBlurred: boolean }
  >();
  const flagged = new WeakSet<HTMLElement>();
  const announced = new WeakSet<HTMLElement>();

  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.className = 'visually-hidden';
  document.body.append(announcer);

  let announceTimer: number | undefined;
  let announcedField: HTMLElement | null = null;

  const isFormControl = (
    el: EventTarget | null
  ): el is HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement =>
    el instanceof HTMLElement && el.matches('input, select, textarea');

  const spokenText = (node: HTMLElement): string => {
    const copy = node.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return (copy.textContent || '').replace(/\s+/g, ' ').trim();
  };

  const linkError = (el: HTMLElement, shown: boolean) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) {
      el.setAttribute('aria-describedby', ids.join(' '));
    } else {
      el.removeAttribute('aria-describedby');
    }
  };

  const announceError = (
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  ) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const errorEl = document.getElementById(errorId);
    if (!errorEl) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    window.clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = window.setTimeout(() => {
      announcer.textContent = label + spokenText(errorEl);
    }, 500);
  };

  const syncAria = (
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
    shouldAnnounce = false
  ) => {
    const invalid = supportsUserInvalid
      ? el.matches(':user-invalid')
      : el.classList.contains('user-invalid-fallback');

    if (invalid) {
      if (shouldAnnounce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        window.clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  const updateFallbackClasses = (
    el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  ) => {
    if (supportsUserInvalid) return;
    const isValid = el.validity.valid;
    el.classList.toggle('user-invalid-fallback', !isValid);
    el.classList.toggle('user-valid-fallback', isValid);
  };

  form.querySelectorAll('input, select, textarea').forEach((node) => {
    if (isFormControl(node)) {
      node.setAttribute('aria-invalid', 'false');
      linkError(node, false);
    }
  });

  const onBlur = (e: Event) => {
    if (!isFormControl(e.target)) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(e.target) ?? {
        hasInteracted: false,
        hasBlurred: false,
      };
      state.hasBlurred = true;
      dirtyState.set(e.target, state);
      if (state.hasInteracted) {
        updateFallbackClasses(e.target);
      }
    }
    syncAria(e.target, true);
  };

  const onInput = (e: Event) => {
    if (!isFormControl(e.target)) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(e.target) ?? {
        hasInteracted: false,
        hasBlurred: false,
      };
      state.hasInteracted = true;
      dirtyState.set(e.target, state);
      if (state.hasBlurred) {
        updateFallbackClasses(e.target);
      }
    }
    if (e.target.hasAttribute('aria-invalid')) {
      syncAria(e.target, false);
    }
  };

  const onChange = (e: Event) => {
    if (!isFormControl(e.target)) return;
    if (!supportsUserInvalid) {
      const state = dirtyState.get(e.target) ?? {
        hasInteracted: false,
        hasBlurred: false,
      };
      state.hasInteracted = true;
      dirtyState.set(e.target, state);
      if (state.hasBlurred) {
        updateFallbackClasses(e.target);
      }
    }
    syncAria(e.target, true);
  };

  const onInvalid = (e: Event) => {
    if (!isFormControl(e.target)) return;
    if (!supportsUserInvalid) {
      dirtyState.set(e.target, { hasInteracted: true, hasBlurred: true });
      updateFallbackClasses(e.target);
    }
    announced.add(e.target);
    syncAria(e.target, false);
  };

  const onReset = () => {
    window.setTimeout(() => {
      form.querySelectorAll('input, select, textarea').forEach((node) => {
        if (!isFormControl(node)) return;
        dirtyState.delete(node);
        node.classList.remove('user-invalid-fallback', 'user-valid-fallback');
        syncAria(node, false);
      });
    });
  };

  form.addEventListener('blur', onBlur, true);
  form.addEventListener('input', onInput);
  form.addEventListener('change', onChange, true);
  form.addEventListener('invalid', onInvalid, true);
  form.addEventListener('reset', onReset, true);

  return () => {
    window.clearTimeout(announceTimer);
    announcer.remove();
    form.removeEventListener('blur', onBlur, true);
    form.removeEventListener('input', onInput);
    form.removeEventListener('change', onChange, true);
    form.removeEventListener('invalid', onInvalid, true);
    form.removeEventListener('reset', onReset, true);
  };
}

/**
 * Fallback light-dismiss for browsers without native <dialog closedby="any"> (e.g., Safari).
 * Requires both pointerdown and pointerup outside the dialog bounding box so text selection
 * drags ending on the backdrop do not accidentally dismiss the dialog.
 */
export function attachDialogLightDismissFallback(
  dialog: HTMLDialogElement
): () => void {
  if ('closedBy' in HTMLDialogElement.prototype) {
    return () => {};
  }

  const isOutside = (e: PointerEvent) => {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  let pressedOutside = false;

  const onPointerDown = (e: PointerEvent) => {
    pressedOutside = isOutside(e);
  };

  const onPointerUp = (e: PointerEvent) => {
    if (pressedOutside && isOutside(e)) {
      dialog.close();
    }
    pressedOutside = false;
  };

  dialog.addEventListener('pointerdown', onPointerDown);
  dialog.addEventListener('pointerup', onPointerUp);

  return () => {
    dialog.removeEventListener('pointerdown', onPointerDown);
    dialog.removeEventListener('pointerup', onPointerUp);
  };
}
