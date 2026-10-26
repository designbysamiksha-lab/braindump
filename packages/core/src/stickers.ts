// The sticker sheet. Each sticker is drawn in a 64×64 box with chunky lines,
// then given a cream die-cut border when it's shown (web SVG and app react-native-svg).
// fill: 'tint' = light version of the sticker colour, 'ink' = solid colour.

import type { Shape } from './doodles';

/** A circle as a path, so every shape is just a path. */
const circ = (cx: number, cy: number, r: number) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;

export interface StickerArt {
  label: string;
  /** drawn stickers */
  shapes?: Shape[];
  /** word stickers, written in the handwriting font */
  word?: string;
}

export const STICKERS: Record<string, StickerArt> = {
  coffee: {
    label: 'Coffee to go',
    shapes: [
      { d: 'M21 22 L43 22 L40 56 L24 56 Z', fill: 'tint' },
      { d: 'M17 14 L47 14 L45 22 L19 22 Z', fill: 'ground' },
      { d: 'M22.4 31 L41.6 31 L40.6 43 L23.4 43 Z', fill: 'ground' },
      { d: 'M32 40.5 C28 37.5 28.5 34 31 34.5 C31.6 34.6 32 35.2 32 35.6 C32 35.2 32.4 34.6 33 34.5 C35.5 34 36 37.5 32 40.5 Z', fill: 'ink' },
    ],
  },
  mug: {
    label: 'Mug',
    shapes: [
      { d: 'M44 27 L48 27 C54 27 54 41 48 41 L44 41' },
      { d: 'M14 19 L44 19 L44 49 C44 52 42 55 38 55 L20 55 C16 55 14 52 14 49 Z', fill: 'tint' },
      { d: 'M22 25 L22 49 M29 25 L29 49 M36 25 L36 49' },
      { d: 'M24 13 Q21 9 24 5 M34 13 Q31 9 34 5' },
    ],
  },
  croissant: {
    label: 'Croissant',
    shapes: [
      { d: 'M7 40 C11 21 53 21 57 40 C51 46 45 38 41 45 C37 36 27 36 23 45 C19 38 13 46 7 40 Z', fill: 'tint' },
      { d: 'M24 29 L26.5 41 M32 27 L32 39 M40 29 L37.5 41' },
    ],
  },
  cupcake: {
    label: 'Cupcake',
    shapes: [
      { d: 'M16 34 L48 34 L43 57 L21 57 Z', fill: 'tint' },
      { d: 'M24 34 L26 57 M32 34 L32 57 M40 34 L38 57' },
      { d: 'M13 34 C10 25 21 19 27 21 C29 13 39 12 42 20 C50 18 55 28 51 34 Z', fill: 'ground' },
      { d: circ(35, 12, 4), fill: 'ink' },
    ],
  },
  popcorn: {
    label: 'Popcorn',
    shapes: [
      { d: circ(23, 24, 7), fill: 'ground' },
      { d: circ(41, 24, 7), fill: 'ground' },
      { d: circ(27, 15, 6), fill: 'ground' },
      { d: circ(38, 15, 6), fill: 'ground' },
      { d: circ(32, 21, 8), fill: 'ground' },
      { d: 'M17 28 L47 28 L43 58 L21 58 Z', fill: 'tint' },
      { d: 'M27 28 L28.5 58 M37 28 L35.5 58' },
    ],
  },
  cherries: {
    label: 'Cherries',
    shapes: [
      { d: 'M22 38 C24 25 31 15 40 11 M42 40 C40 29 38 19 40 11' },
      { d: 'M40 11 C46 4 56 6 58 12 C50 16 44 15 40 11 Z', fill: 'tint' },
      { d: circ(22, 46, 9), fill: 'tint' },
      { d: circ(42, 48, 9), fill: 'tint' },
      { d: 'M18 43 Q19 41 21 40.5 M38 45 Q39 43 41 42.5' },
    ],
  },
  sparkle: {
    label: 'Sparkle',
    shapes: [{ d: 'M32 5 C34 24 40 30 59 32 C40 34 34 40 32 59 C30 40 24 34 5 32 C24 30 30 24 32 5 Z', fill: 'tint' }],
  },
  stars: {
    label: 'Two stars',
    shapes: [
      { d: 'M22 10 L27 22 L40 22 L30 30 L34 43 L22 35 L10 43 L14 30 L4 22 L17 22 Z', fill: 'tint' },
      { d: 'M46 30 L49.5 38.5 L59 38.5 L51.5 44 L54.5 53 L46 47.5 L37.5 53 L40.5 44 L33 38.5 L42.5 38.5 Z', fill: 'tint' },
    ],
  },
  flower: {
    label: 'Flower',
    shapes: [
      { d: circ(32, 16, 10), fill: 'tint' },
      { d: circ(47, 27, 10), fill: 'tint' },
      { d: circ(41, 45, 10), fill: 'tint' },
      { d: circ(23, 45, 10), fill: 'tint' },
      { d: circ(17, 27, 10), fill: 'tint' },
      { d: circ(32, 32, 8), fill: 'ground' },
      { d: circ(32, 32, 2.5), fill: 'ink' },
    ],
  },
  heart: {
    label: 'Heart',
    shapes: [
      { d: 'M32 55 C10 41 5 28 11 18 C17 9 29 10 32 20 C35 10 47 9 53 18 C59 28 54 41 32 55 Z', fill: 'tint' },
      { d: 'M18 21 Q20 17 24 17' },
    ],
  },
  cat: {
    label: 'Cat',
    shapes: [
      { d: 'M13 24 L15 8 L26 17 C30 16 34 16 38 17 L49 8 L51 24 C57 33 54 52 32 53 C10 52 7 33 13 24 Z', fill: 'tint' },
      { d: 'M24 32 L24 35.5 M40 32 L40 35.5' },
      { d: 'M28 41 Q30 44 32 41 Q34 44 36 41' },
      { d: 'M16 38 L7 36 M16 42 L8 44 M48 38 L57 36 M48 42 L56 44' },
    ],
  },
  sun: {
    label: 'Sun',
    shapes: [
      { d: 'M32 4 L32 12 M32 52 L32 60 M4 32 L12 32 M52 32 L60 32 M12 12 L18 18 M46 46 L52 52 M12 52 L18 46 M46 18 L52 12' },
      { d: circ(32, 32, 13), fill: 'tint' },
      { d: 'M27 30 L27 32 M37 30 L37 32 M27 37 Q32 41 37 37' },
    ],
  },
  moon: {
    label: 'Moon',
    shapes: [
      { d: 'M40 7 C21 9 11 30 19 46 C27 60 50 59 57 44 C41 48 28 36 32 22 C34 15 36 11 40 7 Z', fill: 'tint' },
      { d: 'M50 14 L50 22 M46 18 L54 18' },
    ],
  },
  balloon: {
    label: 'Balloon',
    shapes: [
      { d: 'M32 52 C27 56 37 58 32 62' },
      { d: 'M32 5 C18 5 12 17 14 28 C16 40 26 46 32 48 C38 46 48 40 50 28 C52 17 46 5 32 5 Z', fill: 'tint' },
      { d: 'M28.5 48 L32 53 L35.5 48 Z', fill: 'ink' },
      { d: 'M22 16 Q24 12 28 11' },
    ],
  },
  camera: {
    label: 'Camera',
    shapes: [
      { d: 'M21 20 L25 12 L39 12 L43 20 Z', fill: 'ground' },
      { d: 'M8 20 L56 20 C58 20 60 22 60 24 L60 50 C60 52 58 54 56 54 L8 54 C6 54 4 52 4 50 L4 24 C4 22 6 20 8 20 Z', fill: 'tint' },
      { d: circ(32, 37, 11), fill: 'ground' },
      { d: circ(32, 37, 5), fill: 'ink' },
      { d: 'M48 27 L54 27' },
    ],
  },
  music: {
    label: 'Music notes',
    shapes: [
      { d: 'M26 48 L26 17 L51 11 L51 42' },
      { d: 'M26 17 L51 11 L51 19 L26 25 Z', fill: 'ink' },
      { d: circ(20, 48, 7), fill: 'tint' },
      { d: circ(45, 42, 7), fill: 'tint' },
    ],
  },
  plane: {
    label: 'Paper plane',
    shapes: [
      { d: 'M5 33 L59 12 L45 53 L34 41 Z', fill: 'tint' },
      { d: 'M34 41 L59 12 M34 41 L32 54 L39 46' },
    ],
  },
  ticket: {
    label: 'Ticket',
    shapes: [
      { d: 'M6 18 L58 18 L58 27 C54 27 54 37 58 37 L58 46 L6 46 L6 37 C10 37 10 27 6 27 Z', fill: 'tint' },
      { d: 'M45 21 L45 43', dash: '3 3' },
      { d: 'M15 28 L36 28 M15 35 L30 35' },
    ],
  },
  yay: { label: 'yay!', word: 'yay!' },
  bestday: { label: 'best day', word: 'best day' },
  xoxo: { label: 'xoxo', word: 'xoxo' },
  missyou: { label: 'miss you', word: 'miss you' },
  core: { label: 'core memory', word: 'core memory' },
  lol: { label: 'lol', word: 'lol' },
};

export const STICKER_KEYS = Object.keys(STICKERS);

export function stickerArt(name: string): StickerArt {
  return STICKERS[name] ?? STICKERS.sparkle;
}

/** The die-cut border around each sticker, in viewBox units. */
export const STICKER_EDGE = 9;
