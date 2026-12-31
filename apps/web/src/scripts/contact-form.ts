import {
  type ContactError,
  type ContactField,
  contactError,
  contactFields,
  contactValue,
} from '@portfolio/shared/contact';

declare global {
  interface Window {
    umami?: { track: (event: string) => void };
  }
}

type Strings = { sending: string } & Record<ContactField, Partial<Record<ContactError, string>>>;

const check = (field: ContactField, value: string) => contactError(field, contactValue(field, value));

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-contact]')) {
  const strings: Strings = JSON.parse(form.dataset.strings ?? '{}');
  const opened = performance.now();
  const live = form.querySelector<HTMLElement>('[data-live]')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const control = (f: ContactField) => form.elements.namedItem(f) as HTMLInputElement | HTMLTextAreaElement;
  let busy = false;
  const TOAST_MS = 10_000;
  const LEAVE_MS = 200; // --duration-base
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const notices = [...form.querySelectorAll<HTMLElement>('[data-notice]')];
  const leaving = new Map<HTMLElement, number>();
  let shown: HTMLElement | null = null;
  let hovered = false;
  let clock: Animation | null = null;

  form.noValidate = true;

  function showError(f: ContactField, code: ContactError | null) {
    const input = control(f);
    const box = form.querySelector<HTMLElement>(`#${f}-error`)!;
    const ids = new Set((input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean));
    const text = code ? (strings[f][code] ?? '') : '';
    box.querySelector('.error-text')!.textContent = text;
    box.hidden = !code;
    if (code) {
      input.setAttribute('aria-invalid', 'true');
      ids.add(box.id);
    } else {
      input.removeAttribute('aria-invalid');
      ids.delete(box.id);
    }
    if (ids.size) input.setAttribute('aria-describedby', [...ids].join(' '));
    else input.removeAttribute('aria-describedby');
  }

  const tick = () => {
    if (!clock || !shown) return;
    if (document.hidden || hovered || shown.matches(':focus-within')) clock.pause();
    else clock.play();
  };
  document.addEventListener('visibilitychange', tick);

  const lineOf = (n: HTMLElement) => n.querySelector<HTMLElement>('.notice-time span')!;
  function show(n: HTMLElement) {
    clearTimeout(leaving.get(n));
    leaving.delete(n);
    n.classList.remove('is-leaving');
    if (!n.matches(':popover-open')) n.showPopover();
    shown = n;
    hovered = n.matches(':hover');
    const line = lineOf(n);
    for (const run of line.getAnimations()) run.cancel();
    clock = null;
    if (still.matches) return;
    clock = line.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], {
      duration: TOAST_MS,
      easing: 'linear',
      fill: 'forwards',
    });
    clock.onfinish = () => hide(n);
    tick();
  }
  function hide(n: HTMLElement) {
    if (!n.matches(':popover-open') || leaving.has(n)) return;
    if (shown === n) {
      shown = null;
      clock?.pause();
      clock = null;
    }
    n.classList.add('is-leaving');
    leaving.set(
      n,
      window.setTimeout(() => {
        leaving.delete(n);
        if (n.matches(':popover-open')) n.hidePopover();
        n.classList.remove('is-leaving');
        for (const run of lineOf(n).getAnimations()) run.cancel();
      }, LEAVE_MS),
    );
  }
  for (const n of notices) {
    const close = () => {
      if (n.contains(document.activeElement)) button.focus();
      hide(n);
    };
    const hover = (on: boolean) => () => {
      if (n !== shown) return;
      hovered = on;
      tick();
    };
    n.addEventListener('pointerenter', hover(true));
    n.addEventListener('pointerleave', hover(false));
    n.addEventListener('focusin', tick);
    n.addEventListener('focusout', () => setTimeout(tick));
    n.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
    n.querySelector('[data-close-notice]')?.addEventListener('click', close);
  }

  function showNotice(id: string | null) {
    for (const n of notices) if (n.dataset.notice !== id) hide(n);
    const next = id ? notices.find((n) => n.dataset.notice === id) : undefined;
    if (next) show(next);
    if (location.hash.startsWith('#contact-')) history.replaceState(null, '', location.pathname + location.search);
    // Emptied first, so the same outcome twice is announced twice
    live.textContent = '';
    if (next) setTimeout(() => (live.textContent = next.textContent?.replace(/\s+/g, ' ').trim() ?? ''), 50);
  }

  function showErrors(errors: Partial<Record<ContactField, ContactError>>) {
    for (const f of contactFields) showError(f, errors[f] ?? null);
    const first = contactFields.find((f) => errors[f]);
    if (first) control(first).focus();
  }

  form.dataset.ready = '';
  const fromAddress = () => {
    const id = location.hash.startsWith('#contact-') ? location.hash.slice('#contact-'.length) : null;
    if (id && notices.some((n) => n.dataset.notice === id)) showNotice(id);
  };
  fromAddress();
  window.addEventListener('hashchange', fromAddress);

  for (const f of contactFields) {
    control(f).addEventListener('input', () => {
      if (control(f).getAttribute('aria-invalid') === 'true') showError(f, check(f, control(f).value));
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    const errors: Partial<Record<ContactField, ContactError>> = {};
    for (const f of contactFields) {
      const code = check(f, control(f).value);
      if (code) errors[f] = code;
    }
    showErrors(errors);
    if (Object.keys(errors).length) return;

    busy = true;
    showNotice(null);
    const label = button.innerHTML;
    button.textContent = strings.sending;
    button.setAttribute('aria-busy', 'true');
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>;
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ ...data, elapsed: Math.round(performance.now() - opened) }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.ok) {
        form.reset();
        showNotice('sent');
        window.umami?.track('Message sent');
      } else if (res.status === 400 && body.errors) {
        showErrors(body.errors);
      } else {
        showNotice(res.status === 429 ? 'too-many' : 'failed');
      }
    } catch {
      showNotice('failed');
    } finally {
      busy = false;
      button.innerHTML = label;
      button.removeAttribute('aria-busy');
    }
  });
}
