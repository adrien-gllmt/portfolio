const roots = () => document.querySelectorAll<HTMLElement>('[data-disclosure]');

function parts(root: HTMLElement) {
  const button = root.querySelector<HTMLButtonElement>('button[aria-controls]')!;
  const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
  return { button, panel };
}

function setOpen(root: HTMLElement, open: boolean) {
  const { button, panel } = parts(root);
  button.setAttribute('aria-expanded', String(open));
  panel.hidden = !open;
}

function closeAll(except?: HTMLElement) {
  roots().forEach((r) => r !== except && setOpen(r, false));
}

document.addEventListener('click', (e) => {
  const target = e.target as Element;
  const root = target.closest<HTMLElement>('[data-disclosure]');
  if (root && target.closest('button[aria-controls]')) {
    const { button } = parts(root);
    const open = button.getAttribute('aria-expanded') !== 'true';
    closeAll(root);
    setOpen(root, open);
    return;
  }
  if (!root) closeAll();
});

document.addEventListener(
  'keydown',
  (e) => {
    if (e.key !== 'Escape') return;
    const open = [...roots()].find((r) => parts(r).button.getAttribute('aria-expanded') === 'true');
    if (!open) return;
    setOpen(open, false);
    parts(open).button.focus();
    e.stopPropagation(); // the phone menu listens too: close only the popover
  },
  { capture: true },
);

document.addEventListener('focusin', (e) => {
  const root = (e.target as Element).closest<HTMLElement>('[data-disclosure]');
  closeAll(root ?? undefined);
});

export {};
