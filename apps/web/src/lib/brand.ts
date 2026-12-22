// The paths overlap: drawn one by one, never merged (merging cuts holes) or edited
import svg from './ag-logo.svg?raw';

export const LOGO_W = 67;
export const LOGO_H = 43;
export const logoPaths: string[] = [...svg.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]);

export const gArcPath = logoPaths.find((d) => d.startsWith('M32.2386 12.2014'));
if (!gArcPath) throw new Error('brand: the G arc is no longer in ag-logo.svg');

export const G_CENTER = [51.63, 23.42] as const;
export const G_RADIUS = 22.64;
export const G_RINGS = [25.6, 28.6, 31.6];
