import palette from '@/styles/tokens/palette.css?raw';

const token = (name: string) => {
  const value = new RegExp(`--${name}:\\s*([^;]+);`).exec(palette)?.[1].trim();
  if (!value) throw new Error(`styles/tokens/palette.css has no --${name}`);
  return value;
};

export const pageColours = { day: token('graphite-50'), night: token('graphite-950') } as const;
