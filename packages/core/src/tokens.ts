// Design tokens shared by the website and the app.

export const paper = {
  ground: '#F5EFE3',
  card: '#FBF7EE',
  muted: '#5A5650',
  dim: 'rgba(43,42,40,0.45)',
  white: '#FFFFFF',
} as const;

export type InkKey = 'rust' | 'forest' | 'sea' | 'cobalt' | 'plum' | 'mustard' | 'rose' | 'black';

export interface Ink {
  key: InkKey;
  name: string;
  hex: string;
  tint: string;
  /** washi tape colour, a see-through version of the ink */
  tape: string;
}

export const INKS: Record<InkKey, Ink> = {
  rust: { key: 'rust', name: 'Rust', hex: '#A8432A', tint: '#EED5CB', tape: 'rgba(168,67,42,0.32)' },
  forest: { key: 'forest', name: 'Forest', hex: '#2E6340', tint: '#D3E2D6', tape: 'rgba(46,99,64,0.32)' },
  sea: { key: 'sea', name: 'Sea', hex: '#1D6584', tint: '#CFE2EA', tape: 'rgba(29,101,132,0.32)' },
  cobalt: { key: 'cobalt', name: 'Cobalt', hex: '#2340A8', tint: '#D5DCF3', tape: 'rgba(35,64,168,0.32)' },
  plum: { key: 'plum', name: 'Plum', hex: '#74356A', tint: '#E8D3E3', tape: 'rgba(116,53,106,0.32)' },
  mustard: { key: 'mustard', name: 'Mustard', hex: '#8A6414', tint: '#EFE0BF', tape: 'rgba(138,100,20,0.32)' },
  rose: { key: 'rose', name: 'Rose', hex: '#A33A5C', tint: '#F1D3DC', tape: 'rgba(163,58,92,0.32)' },
  black: { key: 'black', name: 'Ink black', hex: '#2B2A28', tint: '#DEDBD4', tape: 'rgba(43,42,40,0.28)' },
};

export const INK_LIST: Ink[] = Object.values(INKS);

/** The app's own colour, used outside any bank. */
export const APP_INK = INKS.cobalt;

export function ink(key: string | null | undefined): Ink {
  return (key && (INKS as Record<string, Ink>)[key]) || APP_INK;
}

export const fonts = {
  display: 'Bricolage Grotesque',
  hand: 'Gochi Hand',
  mono: 'Space Mono',
} as const;

/** Every icon and doodle uses this stroke width. */
export const STROKE = 2;

export const COVERS = ['heart', 'star', 'cup', 'umbrella', 'house', 'plane', 'cat', 'music'] as const;
export type Cover = (typeof COVERS)[number];
