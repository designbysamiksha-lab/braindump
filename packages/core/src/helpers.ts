import type { BankKind, Keepsake, KeepsakeDraft, KeepsakeFormat } from './types';

export const EDIT_WINDOW_HOURS = 5;
const HOUR = 60 * 60 * 1000;

export const KIND_LABEL: Record<BankKind, string> = {
  shoebox: 'Shoebox',
  corkboard: 'Corkboard',
  scrapbook: 'Scrapbook',
};

export const KIND_BLURB: Record<BankKind, string> = {
  shoebox: 'dig through it',
  corkboard: 'pin it all up',
  scrapbook: 'page by page',
};

export interface FormatInfo {
  key: KeepsakeFormat;
  label: string;
  blurb: string;
  defaultBig: string;
}

export const FORMATS: FormatInfo[] = [
  { key: 'ticket', label: 'Ticket', blurb: 'films, shows, nights in', defaultBig: 'ADMIT ONE' },
  { key: 'boarding_pass', label: 'Boarding pass', blurb: 'trips and homecomings', defaultBig: 'SEA → BOM' },
  { key: 'postcard', label: 'Postcard', blurb: 'greetings from somewhere', defaultBig: 'GREETINGS FROM' },
  { key: 'polaroid', label: 'Polaroid', blurb: 'a few photos or one video', defaultBig: '' },
  { key: 'wristband', label: 'Wristband', blurb: 'fests and theme parks', defaultBig: 'ALL ACCESS' },
  { key: 'song', label: 'Song', blurb: 'the soundtrack of a moment', defaultBig: '' },
  { key: 'voice', label: 'Voice note', blurb: 'a little cassette of you', defaultBig: '' },
  { key: 'time_capsule', label: 'Time capsule', blurb: 'sealed until a date', defaultBig: 'OPEN LATER' },
];

export function formatInfo(f: KeepsakeFormat): FormatInfo {
  return FORMATS.find((x) => x.key === f) ?? FORMATS[0];
}

export const ERAS = [
  { key: 'cinema', label: '1920s cinema', blurb: 'Old picture house: serif letters, a framed border and little stars.' },
  { key: 'concert', label: '70s concert', blurb: 'Loud and groovy: slanted letters and a striped band.' },
  { key: 'rail', label: 'Retro rail', blurb: 'Station clerk vibes: typewriter letters and punched holes.' },
  { key: 'modern', label: 'Clean modern', blurb: 'Quiet and simple: soft corners and lots of breathing room.' },
] as const;

export type EraKey = (typeof ERAS)[number]['key'];

export function eraInfo(key: string | null | undefined) {
  return ERAS.find((e) => e.key === key) ?? ERAS[0];
}

/** How the small top line reads in each era. */
export function eraKicker(era: string | null | undefined, text: string): string {
  switch (era) {
    case 'cinema':
      return `★ ${text} ★`;
    case 'concert':
      return `LIVE · ${text}`;
    case 'modern':
      return text.toLowerCase();
    default:
      return text;
  }
}

/** How long the author can still edit a keepsake (the server enforces the same rule). */
export function editWindow(createdAt: string, now = Date.now()) {
  const msLeft = new Date(createdAt).getTime() + EDIT_WINDOW_HOURS * HOUR - now;
  const editable = msLeft > 0;
  const h = Math.floor(Math.max(msLeft, 0) / HOUR);
  const m = Math.floor((Math.max(msLeft, 0) % HOUR) / 60000);
  return {
    editable,
    msLeft,
    fractionLeft: Math.max(0, Math.min(1, msLeft / (EDIT_WINDOW_HOURS * HOUR))),
    label: editable ? `You can still edit for ${h}h ${m}m` : 'Sealed, like real ink',
  };
}

export function timeAgo(iso: string, now = Date.now()): string {
  const diff = now - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} day${d === 1 ? '' : 's'} ago`;
  const mo = Math.round(d / 30);
  if (mo < 12) return `${mo} month${mo === 1 ? '' : 's'} ago`;
  const y = Math.round(mo / 12);
  return `${y} year${y === 1 ? '' : 's'} ago`;
}

export function yearsAgo(dateIso: string, today = new Date()): number {
  return today.getFullYear() - new Date(dateIso + 'T00:00:00').getFullYear();
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** "OCT 22" style dates printed on tickets */
export function stubDate(dateIso: string, withYear = false): string {
  const d = new Date(dateIso + 'T00:00:00');
  return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, '0')}${withYear ? ' ' + d.getFullYear() : ''}`;
}

export function monthYear(dateIso: string): string {
  const d = new Date(dateIso + 'T00:00:00');
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }).toUpperCase();
}

export function isSealedCapsule(k: Pick<Keepsake, 'format' | 'opens_on'>, today = new Date()): boolean {
  if (k.format !== 'time_capsule' || !k.opens_on) return false;
  return new Date(k.opens_on + 'T00:00:00').getTime() > today.getTime();
}

/** A gentle, stable tilt for each keepsake so the box looks hand placed. */
export function tiltFor(id: string, max = 5): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(h) % (max * 20)) / 10 - max) || 1;
}

/** Positions for a shoebox / corkboard canvas when the keepsake hasn't been placed yet. */
export function scatterPosition(index: number, width = 640) {
  const cols = Math.max(2, Math.floor(width / 280));
  const col = index % cols;
  const row = Math.floor(index / cols);
  const jitterX = ((index * 37) % 40) - 20;
  const jitterY = ((index * 53) % 30) - 15;
  return { x: 20 + col * 280 + jitterX + (row % 2) * 30, y: 24 + row * 190 + jitterY };
}

export interface ScrapbookPage {
  label: string;
  items: Keepsake[];
}

/** Lay any bank out as scrapbook pages: date order, a few keepsakes per page. */
export function toScrapbookPages(keepsakes: Keepsake[], perPage = 3): ScrapbookPage[] {
  const sorted = [...keepsakes].sort(
    (a, b) => a.happened_on.localeCompare(b.happened_on) || a.created_at.localeCompare(b.created_at),
  );
  const pages: ScrapbookPage[] = [];
  for (let i = 0; i < sorted.length; i += perPage) {
    const items = sorted.slice(i, i + perPage);
    pages.push({ label: monthYear(items[0].happened_on), items });
  }
  return pages;
}

export function blankDraft(bankId: string, format: KeepsakeFormat = 'ticket'): KeepsakeDraft {
  const today = new Date().toISOString().slice(0, 10);
  return {
    bank_id: bankId,
    format,
    era: 'cinema',
    title: '',
    kicker: '',
    big_text: formatInfo(format).defaultBig,
    detail: '',
    happened_on: today,
    note: '',
    song_title: null,
    song_artist: null,
    song_url: null,
    paper: 'cream',
    wear: 30,
    stamp: null,
    photo_paths: [],
    voice_path: null,
    opens_on: null,
  };
}

export const MEMORY_PROMPTS = [
  'What do you never want to forget?',
  'What did it sound like?',
  'Who made you laugh the most?',
  'What did it smell like?',
  'What would you tell future you about today?',
];

/** Turn a song link into something people can open, never the audio itself. */
export function songSearchUrl(title: string, artist?: string | null): string {
  const q = encodeURIComponent([title, artist].filter(Boolean).join(' '));
  return `https://open.spotify.com/search/${q}`;
}

export function initials(name: string | null | undefined): string {
  return (name || '?').trim().charAt(0).toUpperCase() || '?';
}

/** The back of every keepsake holds one short quote. */
export const QUOTE_MAX = 120;

/** A polaroid holds a small stack of photos, or one video. */
export const POLAROID_MAX_PHOTOS = 4;

export function isVideoPath(path: string): boolean {
  return /\.(mp4|mov|webm|m4v|3gp)$/i.test(path);
}

/**
 * Photos only live on polaroids now. Keepsakes made before that change may still
 * carry photos, so we keep showing them under the card instead of losing them.
 */
export function legacyPhotos(k: { format: string; photo_paths: string[] }): string[] {
  return k.format === 'polaroid' ? [] : k.photo_paths;
}

/** Fields each format uses on its front, so the editor only asks for what shows. */
export function formatFields(f: KeepsakeFormat) {
  const stub = f === 'ticket' || f === 'boarding_pass' || f === 'wristband' || f === 'time_capsule';
  return {
    bigText: stub || f === 'postcard',
    kicker: stub || f === 'postcard',
    detail: stub,
    stamp: stub || f === 'postcard',
    media: f === 'polaroid',
    song: f === 'song',
    voice: f === 'voice',
  };
}
