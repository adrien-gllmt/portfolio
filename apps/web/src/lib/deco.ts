export function decoRows(cards: number, across: number, every: number, most: number): number[] {
  const rows = Math.ceil(cards / across);
  const m = Math.min(2 * Math.max(0, Math.floor((rows - 1) / (2 * every) + 0.35)), most - (most % 2));
  const at: number[] = [];
  for (let i = 0; i < m; i += 1) at.push(rows - Math.round(((m - i) * (rows - 1)) / m));
  return at;
}

export interface DecoSlot {
  wide: number | null;
  narrow: number | null;
}

export function decoSlots(cards: number, slots: number, oneColumn = false): DecoSlot[] {
  const wide = oneColumn ? decoRowsBlog(cards, 9, [4, 8]) : decoRows(cards, 2, 1, slots);
  const narrow = oneColumn ? decoRowsBlog(cards, 7, [2, 6]) : decoRows(cards, 1, 2.5, slots);
  return Array.from({ length: slots }, (_, i) => ({ wide: wide[i] ?? null, narrow: narrow[i] ?? null }));
}

function decoRowsBlog(cards: number, from: number, rows: number[]): number[] {
  return cards >= from ? rows : [];
}

export const PAGE_SIZE = 10;
