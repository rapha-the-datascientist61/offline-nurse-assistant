// Fixed palette tuned for white text on top.
const PALETTE = [
  '#0F766E', // teal
  '#1D4ED8', // blue
  '#7C3AED', // violet
  '#BE185D', // pink
  '#B45309', // amber
  '#15803D', // green
] as const;

export function avatarColorFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % PALETTE.length;
  return PALETTE[idx]!;
}
