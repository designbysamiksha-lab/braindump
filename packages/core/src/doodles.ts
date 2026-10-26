// Line doodles shared by web (SVG) and app (react-native-svg).
// Every shape is a path drawn with a 2px stroke in the current ink.
// fill: 'ink' = solid, 'tint' = light ink, 'ground' = paper colour, undefined = no fill.

import type { BankKind } from './types';

export type Fill = 'ink' | 'tint' | 'ground';
export interface Shape {
  d: string;
  fill?: Fill;
  /** draw the line in the paper colour (for marks on top of solid shapes) */
  stroke?: 'ground' | 'none';
  dash?: string;
}

export interface Drawing {
  viewBox: string;
  shapes: Shape[];
}

/** Cover doodles, drawn in a 40×40 box. Only the doodle itself is filled. */
export const COVER_SHAPES: Record<string, Shape[]> = {
  heart: [{ d: 'M20 33 C7 25 8 11 15 12 C17.5 12.5 19.3 14.3 20 16.5 C20.7 14.3 22.5 12.5 25 12 C32 11 33 25 20 33 Z', fill: 'ink' }],
  star: [{ d: 'M20 5 L24 15 L35 15 L26 22 L29 33 L20 26 L11 33 L14 22 L5 15 L16 15 Z', fill: 'ink' }],
  cup: [
    { d: 'M29 16 Q36 16 35 22 Q34 28 27 27' },
    { d: 'M9 12 L12 32 L26 32 L29 12 Z', fill: 'ink' },
    { d: 'M16 8 Q14 5 17 2 M23 8 Q21 5 24 2' },
  ],
  umbrella: [
    { d: 'M20 22 L20 34 Q20 37 17 36' },
    { d: 'M4 22 Q20 4 36 22 Q31 18 27 22 Q24 18 20 22 Q16 18 13 22 Q9 18 4 22 Z', fill: 'ink' },
  ],
  house: [
    { d: 'M9 19 L20 9 L31 19 L31 34 L9 34 Z', fill: 'ink' },
    { d: 'M5 21 L20 7 L35 21' },
    { d: 'M17 34 L17 26 L23 26 L23 34 Z', fill: 'ground' },
  ],
  plane: [{ d: 'M4 21 L36 7 L26 34 L20 24 Z', fill: 'ink' }],
  cat: [{ d: 'M8 35 Q6 15 12 5 L16 13 Q20 11.5 24 13 L28 5 Q34 15 32 35 Z', fill: 'ink' }],
  music: [
    { d: 'M15 30 L15 8 L32 5 L32 26' },
    { d: 'M15 30 Q15 26 11 26 Q7 26 7 30 Q7 34 11 34 Q15 34 15 30 Z', fill: 'ink' },
    { d: 'M32 26 Q32 22 28 22 Q24 22 24 26 Q24 30 28 30 Q32 30 32 26 Z', fill: 'ink' },
  ],
};

/** The bank itself, drawn in a 120×80 box. Box, board or book outline stays blank. */
export const KIND_SHAPES: Record<BankKind, { shapes: Shape[]; cover: { x: number; y: number; size: number } }> = {
  shoebox: {
    shapes: [
      { d: 'M14 36 Q60 33 106 36 L103 74 Q60 77 17 74 Z' },
      { d: 'M8 22 Q60 18 112 22 L110 36 Q60 33 10 36 Z', fill: 'ink' },
    ],
    cover: { x: 46, y: 41, size: 28 },
  },
  corkboard: {
    shapes: [
      { d: 'M46 12 L60 3 L74 12' },
      { d: 'M14 12 L106 12 L106 76 L14 76 Z' },
      { d: 'M21 19 L99 19 L99 69 L21 69 Z', dash: '3 3' },
      { d: 'M60 0.5 Q62.5 0.5 62.5 3 Q62.5 5.5 60 5.5 Q57.5 5.5 57.5 3 Q57.5 0.5 60 0.5 Z', fill: 'ink' },
      { d: 'M31 25 Q34 25 34 28 Q34 31 31 31 Q28 31 28 28 Q28 25 31 25 Z', fill: 'ink' },
      { d: 'M89 25 Q92 25 92 28 Q92 31 89 31 Q86 31 86 28 Q86 25 89 25 Z', fill: 'ink' },
    ],
    cover: { x: 45, y: 28, size: 30 },
  },
  scrapbook: {
    shapes: [
      { d: 'M100 10 L106 12 L106 76 L34 76 L30 72' },
      { d: 'M30 6 L100 6 L100 72 L30 72 Z' },
      { d: 'M22 6 L30 6 L30 72 L22 72 Z', fill: 'ink' },
    ],
    cover: { x: 50, y: 24, size: 30 },
  },
};

/** UI icons, drawn in a 24×24 box. */
export const ICONS: Record<string, Shape[]> = {
  back: [{ d: 'M15 5 Q10 9 7 12 Q10 15 15 19' }],
  forward: [{ d: 'M9 5 Q14 9 17 12 Q14 15 9 19' }],
  close: [{ d: 'M6 6 L18 18 M18 6 L6 18' }],
  plus: [{ d: 'M12 5 L12 19 M5 12 L19 12' }],
  more: [
    { d: 'M5 10.4 Q6.6 10.4 6.6 12 Q6.6 13.6 5 13.6 Q3.4 13.6 3.4 12 Q3.4 10.4 5 10.4 Z', fill: 'ink' },
    { d: 'M12 10.4 Q13.6 10.4 13.6 12 Q13.6 13.6 12 13.6 Q10.4 13.6 10.4 12 Q10.4 10.4 12 10.4 Z', fill: 'ink' },
    { d: 'M19 10.4 Q20.6 10.4 20.6 12 Q20.6 13.6 19 13.6 Q17.4 13.6 17.4 12 Q17.4 10.4 19 10.4 Z', fill: 'ink' },
  ],
  shelf: [{ d: 'M3 9 L21 9 L20 21 L4 21 Z' }, { d: 'M2 4 L22 4 L22 9 L2 9 Z', fill: 'ink' }],
  clock: [
    { d: 'M12 2 Q21 3 22 12 Q21 21 12 22 Q3 21 2 12 Q3 3 12 2 Z', fill: 'ink' },
    { d: 'M12 7 L12 12 L16 14', stroke: 'ground' },
  ],
  person: [
    { d: 'M12 3 Q17 3 17 8 Q17 13 12 13 Q7 13 7 8 Q7 3 12 3 Z', fill: 'ink' },
    { d: 'M3 22 Q4 15 12 15 Q20 15 21 22 Z', fill: 'ink' },
  ],
  download: [
    { d: 'M12 2 Q21 3 22 12 Q21 21 12 22 Q3 21 2 12 Q3 3 12 2 Z', fill: 'ink' },
    { d: 'M12 6 L12 15 M8 11 L12 15 L16 11 M7 18 L17 18', stroke: 'ground' },
  ],
  mic: [
    { d: 'M12 2 Q15 2 15 7 L15 11 Q15 15 12 15 Q9 15 9 11 L9 7 Q9 2 12 2 Z', fill: 'ink' },
    { d: 'M5 10 Q5 18 12 18 Q19 18 19 10 M12 18 L12 22' },
  ],
  play: [{ d: 'M7 4 L19 12 L7 20 Z', fill: 'ink' }],
  pause: [{ d: 'M7 4 L10 4 L10 20 L7 20 Z M14 4 L17 4 L17 20 L14 20 Z', fill: 'ink' }],
  stop: [{ d: 'M6 6 L18 6 L18 18 L6 18 Z', fill: 'ink' }],
  pen: [{ d: 'M4 20 L6 14 L16 4 L20 8 L10 18 Z', fill: 'ink' }],
  trash: [{ d: 'M6 7 L18 7 L17 21 L7 21 Z', fill: 'ink' }, { d: 'M3 7 L21 7 M10 3 L14 3' }],
  move: [{ d: 'M12 2 L12 22 M2 12 L22 12 M9 5 L12 2 L15 5 M9 19 L12 22 L15 19 M5 9 L2 12 L5 15 M19 9 L22 12 L19 15' }],
  photo: [
    { d: 'M3 5 L21 5 L21 19 L3 19 Z', fill: 'ink' },
    { d: 'M3 16 L9 10 L14 15 L17 12 L21 16', stroke: 'ground' },
  ],
  hide: [{ d: 'M3 12 Q12 4 21 12 Q12 20 3 12 Z', fill: 'tint' }, { d: 'M4 4 L20 20' }],
  mail: [{ d: 'M2 6 L22 6 L22 19 L2 19 Z', fill: 'ink' }, { d: 'M2 6 L12 13 L22 6', stroke: 'ground' }],
  lock: [{ d: 'M6 11 L18 11 L18 21 L6 21 Z', fill: 'ink' }, { d: 'M9 11 L9 7 Q9 3 12 3 Q15 3 15 7 L15 11' }],
  bell: [{ d: 'M6 16 L6 10 Q6 4 12 4 Q18 4 18 10 L18 16 L20 18 L4 18 Z', fill: 'ink' }, { d: 'M10 21 L14 21' }],
  leave: [{ d: 'M3 3 L13 3 L13 21 L3 21 Z', fill: 'ink' }, { d: 'M10 12 L21 12 M17 8 L21 12 L17 16' }],
  note: [{ d: 'M4 4 L20 4 L20 14 L14 20 L4 20 Z', fill: 'ink' }, { d: 'M14 20 L14 14 L20 14', stroke: 'ground' }],
  link: [{ d: 'M10 14 L14 10 M8 12 L5 15 Q3 17 5 19 Q7 21 9 19 L12 16 M12 8 L15 5 Q17 3 19 5 Q21 7 19 9 L16 12' }],
  calendar: [
    { d: 'M3 6 Q12 5 21 6 L20 21 Q12 22 4 21 Z' },
    { d: 'M3 6 Q12 5 21 6 L21 10 L3 10 Z', fill: 'ink' },
    { d: 'M8 3 L8 7 M16 3 L16 7 M9 15 L11 17 L16 13' },
  ],
  disc: [
    { d: 'M12 2 Q21 3 22 12 Q21 21 12 22 Q3 21 2 12 Q3 3 12 2 Z', fill: 'ink' },
    { d: 'M12 9.5 Q14.5 9.5 14.5 12 Q14.5 14.5 12 14.5 Q9.5 14.5 9.5 12 Q9.5 9.5 12 9.5 Z', fill: 'tint', stroke: 'none' },
  ],
  arrow: [{ d: 'M2 12 L18 12' }, { d: 'M14 7 L22 12 L14 17 Z', fill: 'ink' }],
};

/** Stamps people can press onto a keepsake (40×40, inside a dashed circle). */
export const STAMPS = ['heart', 'star', 'music', 'cat'] as const;
export const STAMP_RING: Shape = {
  d: 'M20 3 Q36 4 37 20 Q36 36 20 37 Q4 36 3 20 Q4 4 20 3 Z',
  fill: 'tint',
  dash: '3 2',
};

/** The shelf mascot: a cat in a box, 64×56. The head group moves when it peeks. */
export const CAT = {
  viewBox: '0 0 64 56',
  head: [
    { d: 'M20 34 Q19 22 24 16 L27 22 Q32 20 37 22 L40 16 Q45 22 44 34 Z', fill: 'ground' },
    { d: 'M27 28 L28 28 M36 28 L37 28' },
    { d: 'M30 31 Q32 33 34 31' },
  ] as Shape[],
  box: [{ d: 'M8 34 Q32 32 56 34 L54 54 Q32 55 10 54 Z', fill: 'ground' }] as Shape[],
  paws: [{ d: 'M22 34 Q24 30 27 34 M37 34 Q40 30 42 34', fill: 'ground' }] as Shape[],
  heart: [
    {
      d: 'M32 47 C27 44 28 40 30 40.5 C31 40.7 31.7 41.5 32 42.3 C32.3 41.5 33 40.7 34 40.5 C36 40 37 44 32 47 Z',
      fill: 'ink',
    },
  ] as Shape[],
};
