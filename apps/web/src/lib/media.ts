import breakpoints from '@/styles/breakpoints.css?raw';

export function media(name: string): string {
  const query = new RegExp(`@custom-media\\s+--${name}\\s+([^;]+);`).exec(breakpoints)?.[1].trim();
  if (!query) throw new Error(`styles/breakpoints.css has no --${name}`);
  return query;
}
