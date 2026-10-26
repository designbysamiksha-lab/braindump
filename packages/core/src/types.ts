export type BankKind = 'shoebox' | 'corkboard' | 'scrapbook';
export type MemberRole = 'admin' | 'member';
export type MemberStatus = 'active' | 'left';
export type KeepsakeFormat = 'ticket' | 'boarding_pass' | 'postcard' | 'polaroid' | 'wristband' | 'time_capsule' | 'song' | 'voice';
export type Paper = 'cream' | 'tinted' | 'white';
export type LayerKind = 'voice' | 'note' | 'photo' | 'stamp';

export interface Profile {
  id: string;
  display_name: string;
}

export interface Bank {
  id: string;
  owner_id: string;
  name: string;
  tagline: string;
  kind: BankKind;
  ink: string;
  cover: string;
  is_personal: boolean;
  everyone_admin: boolean;
  admins_only_style: boolean;
  invite_code: string;
  created_at: string;
}

export interface Member {
  bank_id: string;
  user_id: string;
  role: MemberRole;
  status: MemberStatus;
  paused: boolean;
  joined_at: string;
  profile?: Profile | null;
}

/** A bank as shown on the shelf, with a few counts and your membership. */
export interface ShelfBank extends Bank {
  me: Member;
  member_count: number;
  keepsake_count: number;
}

export interface Keepsake {
  id: string;
  bank_id: string;
  author_id: string | null;
  format: KeepsakeFormat;
  era: string;
  title: string;
  kicker: string;
  big_text: string;
  detail: string;
  happened_on: string;
  note: string;
  song_title: string | null;
  song_artist: string | null;
  song_url: string | null;
  paper: Paper;
  wear: number;
  stamp: string | null;
  photo_paths: string[];
  voice_path: string | null;
  opens_on: string | null;
  pos_x: number | null;
  pos_y: number | null;
  rotation: number;
  faded: boolean;
  created_at: string;
  updated_at: string;
}

export interface Layer {
  id: string;
  keepsake_id: string;
  author_id: string | null;
  kind: LayerKind;
  body: string;
  media_path: string | null;
  created_at: string;
}

export type KeepsakeDraft = Omit<
  Keepsake,
  'id' | 'author_id' | 'created_at' | 'updated_at' | 'faded' | 'pos_x' | 'pos_y' | 'rotation'
> & { pos_x?: number | null; pos_y?: number | null; rotation?: number };

export interface NewBankInput {
  name: string;
  tagline: string;
  kind: BankKind;
  ink: string;
  cover: string;
  is_personal: boolean;
}

export type StickerKind = 'doodle' | 'image';

export interface Sticker {
  id: string;
  bank_id: string;
  author_id: string | null;
  kind: StickerKind;
  /** sticker sheet key for doodles */
  name: string;
  /** ink key */
  color: string;
  /** uploaded photo or illustration */
  media_path: string | null;
  /** scrapbook only: the keepsake that starts the page */
  page_key: string | null;
  x: number;
  y: number;
  rotation: number;
  scale: number;
  created_at: string;
}

export type NewSticker = Pick<Sticker, 'bank_id' | 'kind' | 'name' | 'color' | 'media_path' | 'page_key' | 'x' | 'y' | 'rotation' | 'scale'>;
