import { decoSlots } from '@/lib/deco';

document.querySelectorAll<HTMLElement>('[data-filter-list]').forEach((root) => {
  const size = Number(root.dataset.pageSize) || 10;
  const plural = new Intl.PluralRules(document.documentElement.lang || undefined);
  const stack = root.dataset.layout === 'stack';
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-chip]')];
  const selects = [...root.querySelectorAll<HTMLSelectElement>('[data-select]')];
  const groups = [...root.querySelectorAll<HTMLElement>('[data-group]')].map((g) => [
    ...[...g.querySelectorAll<HTMLButtonElement>('[data-chip]')].map((c) => c.dataset.chip!),
    ...[...g.querySelectorAll<HTMLOptionElement>('[data-select] option')].map((o) => o.value).filter(Boolean),
  ]);
  const known = new Set(groups.flat());
  const items = [...root.querySelectorAll<HTMLElement>('[data-items] > li[data-tags]')];
  const decos = [...root.querySelectorAll<HTMLElement>('[data-deco-slot]')];
  const count = root.querySelector<HTMLElement>('[data-count]')!;
  const results = root.querySelector<HTMLElement>('#results')!;
  const clear = root.querySelector<HTMLButtonElement>('[data-clear]')!;
  const empty = root.querySelector<HTMLElement>('[data-empty]')!;
  const pager = root.querySelector<HTMLElement>('[data-pager]')!;
  const numberTpl = pager.querySelector<HTMLTemplateElement>('template[data-number]')!;
  const prev = pager.querySelector<HTMLAnchorElement>('[data-page="prev"]')!;
  const next = pager.querySelector<HTMLAnchorElement>('[data-page="next"]')!;
  const tagsOf = new Map(items.map((li) => [li, li.dataset.tags!.split(' ')]));

  const params = new URLSearchParams(location.search);
  const picked = new Set((params.get('tags') ?? '').split(',').filter((id) => known.has(id)));
  selects.forEach((sel) => {
    const ids = [...sel.options].map((o) => o.value).filter((v) => picked.has(v));
    ids.slice(1).forEach((id) => picked.delete(id));
  });
  let page = Math.max(1, Number(params.get('page')) || 1);

  root.querySelector<HTMLElement>('[data-controls]')!.hidden = false;

  const fits = (li: HTMLElement) =>
    groups.every((g) => {
      const chosen = g.filter((id) => picked.has(id));
      return chosen.length === 0 || chosen.some((id) => tagsOf.get(li)!.includes(id));
    });

  function setDisabled(a: HTMLAnchorElement, off: boolean) {
    if (off) {
      a.setAttribute('aria-disabled', 'true');
      a.tabIndex = -1;
      a.removeAttribute('href');
    } else {
      a.removeAttribute('aria-disabled');
      a.removeAttribute('tabindex');
      a.href = '#results';
    }
  }

  function render() {
    const matching = items.filter(fits);
    const pages = Math.max(1, Math.ceil(matching.length / size));
    page = Math.min(page, pages);
    const shown = matching.slice((page - 1) * size, page * size);

    items.forEach((li) => (li.hidden = !shown.includes(li)));
    chips.forEach((c) => c.setAttribute('aria-pressed', String(picked.has(c.dataset.chip!))));
    selects.forEach((sel) => (sel.value = [...sel.options].find((o) => o.value && picked.has(o.value))?.value ?? ''));

    const noun = plural.select(items.length) === 'one' ? root.dataset.one : root.dataset.many;
    count.textContent = picked.size
      ? `${matching.length} ${root.dataset.of} ${items.length} ${noun}`
      : `${items.length} ${noun}`;
    clear.hidden = picked.size === 0;
    empty.hidden = matching.length > 0;

    pager.hidden = pages < 2;
    pager.querySelectorAll('li.page-number').forEach((li) => li.remove());
    const nextLi = next.closest('li')!;
    for (let n = 1; n <= pages; n += 1) {
      const li = numberTpl.content.firstElementChild!.cloneNode(true) as HTMLLIElement;
      li.classList.add('page-number');
      const a = li.querySelector('a')!;
      a.dataset.page = String(n);
      a.querySelector('[data-n]')!.textContent = String(n);
      if (n === page) a.setAttribute('aria-current', 'page');
      nextLi.before(li);
    }
    setDisabled(prev, page === 1);
    setDisabled(next, page === pages);

    const slots = decoSlots(shown.length, decos.length, stack);
    decos.forEach((d, i) => {
      d.dataset.wide = slots[i].wide ? String(slots[i].wide) : '';
      d.dataset.narrow = slots[i].narrow ? String(slots[i].narrow) : '';
      d.style.setProperty('--row-wide', String(slots[i].wide ?? 1));
      d.style.setProperty('--row-narrow', String(slots[i].narrow ?? 1));
    });

    const url = new URL(location.href);
    picked.size ? url.searchParams.set('tags', [...picked].join(',')) : url.searchParams.delete('tags');
    page > 1 ? url.searchParams.set('page', String(page)) : url.searchParams.delete('page');
    history.replaceState(history.state, '', url);
  }

  root.addEventListener('change', (e) => {
    const sel = (e.target as Element).closest<HTMLSelectElement>('[data-select]');
    if (!sel) return;
    [...sel.options].forEach((o) => o.value && picked.delete(o.value));
    if (sel.value) picked.add(sel.value);
    page = 1;
    render();
  });

  root.addEventListener('click', (e) => {
    const target = e.target as Element;
    const chip = target.closest<HTMLButtonElement>('[data-chip]');
    if (chip) {
      const id = chip.dataset.chip!;
      picked.has(id) ? picked.delete(id) : picked.add(id);
      page = 1;
      render();
      return;
    }
    if (target.closest('[data-clear], [data-clear-empty]')) {
      picked.clear();
      page = 1;
      render();
      root.querySelector<HTMLElement>('[data-chip], [data-select]')?.focus();
      return;
    }
    const link = target.closest<HTMLAnchorElement>('[data-pager] a[data-page]');
    if (link && !link.hasAttribute('aria-disabled')) {
      e.preventDefault();
      const to = link.dataset.page;
      page = to === 'prev' ? page - 1 : to === 'next' ? page + 1 : Number(to);
      render();
      results.focus({ preventScroll: true });
      results.scrollIntoView({ block: 'start' });
    }
  });

  render();
});
