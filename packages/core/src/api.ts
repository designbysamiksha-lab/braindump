import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Bank,
  Keepsake,
  KeepsakeDraft,
  Layer,
  LayerKind,
  Member,
  MemberRole,
  NewBankInput,
  Profile,
  ShelfBank,
  Sticker,
  NewSticker,
} from './types';
import { isSealedCapsule } from './helpers';

type SB = SupabaseClient;

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

async function myId(sb: SB): Promise<string> {
  const { data } = await sb.auth.getUser();
  if (!data.user) throw new Error('Please sign in first');
  return data.user.id;
}

function newId(): string {
  const g = globalThis as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) return g.crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

// ── Profiles ───────────────────────────────────────────────

export async function getMyProfile(sb: SB): Promise<Profile> {
  const id = await myId(sb);
  return must(await sb.from('profiles').select('id, display_name').eq('id', id).single());
}

export async function updateMyName(sb: SB, display_name: string): Promise<void> {
  const id = await myId(sb);
  must(await sb.from('profiles').update({ display_name }).eq('id', id));
}

// ── Banks ──────────────────────────────────────────────────

export async function listShelf(sb: SB): Promise<ShelfBank[]> {
  const uid = await myId(sb);
  const rows = must(
    await sb.from('bank_members').select('*, bank:banks(*)').eq('user_id', uid).order('joined_at', { ascending: true }),
  ) as (Member & { bank: Bank })[];
  const ids = rows.map((r) => r.bank_id);
  if (!ids.length) return [];
  const [members, keepsakes] = await Promise.all([
    sb.from('bank_members').select('bank_id').in('bank_id', ids).eq('status', 'active'),
    sb.from('keepsakes').select('bank_id').in('bank_id', ids),
  ]);
  const count = (list: { bank_id: string }[] | null, id: string) => (list ?? []).filter((x) => x.bank_id === id).length;
  return rows
    .filter((r) => r.bank)
    .map((r) => {
      const { bank, ...me } = r;
      return {
        ...bank,
        me: me as Member,
        member_count: count(members.data, r.bank_id),
        keepsake_count: count(keepsakes.data, r.bank_id),
      };
    });
}

export async function getBank(sb: SB, id: string): Promise<Bank> {
  return must(await sb.from('banks').select('*').eq('id', id).single());
}

export async function createBank(sb: SB, input: NewBankInput): Promise<Bank> {
  const owner_id = await myId(sb);
  return must(await sb.from('banks').insert({ ...input, owner_id }).select('*').single());
}

export async function updateBank(sb: SB, id: string, patch: Partial<Bank>): Promise<Bank> {
  return must(await sb.from('banks').update(patch).eq('id', id).select('*').single());
}

export async function deleteBank(sb: SB, id: string): Promise<void> {
  must(await sb.from('banks').delete().eq('id', id));
}

export async function listMembers(sb: SB, bankId: string): Promise<Member[]> {
  return must(
    await sb
      .from('bank_members')
      .select('*, profile:profiles(id, display_name)')
      .eq('bank_id', bankId)
      .order('joined_at', { ascending: true }),
  );
}

export async function setMemberRole(sb: SB, bankId: string, userId: string, role: MemberRole): Promise<void> {
  must(await sb.from('bank_members').update({ role }).eq('bank_id', bankId).eq('user_id', userId));
}

export async function removeMember(sb: SB, bankId: string, userId: string): Promise<void> {
  must(await sb.from('bank_members').delete().eq('bank_id', bankId).eq('user_id', userId));
}

export async function setPaused(sb: SB, bankId: string, value: boolean): Promise<void> {
  must(await sb.rpc('set_paused', { b: bankId, value }));
}

export async function joinBank(sb: SB, code: string): Promise<string> {
  return must(await sb.rpc('join_bank', { code }));
}

export async function leaveBank(sb: SB, bankId: string, keepCopy: boolean, removeMine: boolean): Promise<void> {
  must(await sb.rpc('leave_bank', { b: bankId, keep_copy: keepCopy, remove_mine: removeMine }));
}

// ── Keepsakes ──────────────────────────────────────────────

export async function listKeepsakes(sb: SB, bankId: string): Promise<Keepsake[]> {
  const [items, hidden] = await Promise.all([
    sb.from('keepsakes').select('*').eq('bank_id', bankId).order('happened_on', { ascending: true }),
    sb.from('hidden_keepsakes').select('keepsake_id'),
  ]);
  const hide = new Set((hidden.data ?? []).map((h: { keepsake_id: string }) => h.keepsake_id));
  return (must(items) as Keepsake[]).filter((k) => !hide.has(k.id));
}

export async function getKeepsake(sb: SB, id: string): Promise<Keepsake> {
  return must(await sb.from('keepsakes').select('*').eq('id', id).single());
}

export async function createKeepsake(sb: SB, draft: KeepsakeDraft): Promise<Keepsake> {
  const author_id = await myId(sb);
  return must(await sb.from('keepsakes').insert({ ...draft, author_id }).select('*').single());
}

/** Fails on the server once the 5 hour edit window has passed. */
export async function updateKeepsake(sb: SB, id: string, patch: Partial<KeepsakeDraft>): Promise<Keepsake> {
  const res = await sb.from('keepsakes').update(patch).eq('id', id).select('*');
  const rows = must(res) as Keepsake[];
  if (!rows.length) throw new Error('This keepsake is sealed now, so it can only be added to.');
  return rows[0];
}

export async function moveKeepsake(sb: SB, id: string, x: number, y: number, rotation: number): Promise<void> {
  must(await sb.rpc('move_keepsake', { k: id, x: Math.round(x), y: Math.round(y), rot: rotation }));
}

export async function removeMyKeepsake(sb: SB, id: string): Promise<'faded' | 'deleted'> {
  return must(await sb.rpc('remove_my_keepsake', { k: id }));
}

export async function hideKeepsake(sb: SB, id: string): Promise<void> {
  must(await sb.from('hidden_keepsakes').upsert({ keepsake_id: id }));
}

export async function unhideKeepsake(sb: SB, id: string): Promise<void> {
  must(await sb.from('hidden_keepsakes').delete().eq('keepsake_id', id));
}

export async function listHidden(sb: SB): Promise<Keepsake[]> {
  const rows = must(await sb.from('hidden_keepsakes').select('keepsake_id')) as { keepsake_id: string }[];
  if (!rows.length) return [];
  return must(await sb.from('keepsakes').select('*').in('id', rows.map((r) => r.keepsake_id)));
}

export async function listLayers(sb: SB, keepsakeId: string): Promise<Layer[]> {
  return must(
    await sb.from('keepsake_layers').select('*').eq('keepsake_id', keepsakeId).order('created_at', { ascending: true }),
  );
}

export async function addLayer(
  sb: SB,
  keepsakeId: string,
  kind: LayerKind,
  body: string,
  media_path: string | null = null,
): Promise<Layer> {
  const author_id = await myId(sb);
  return must(
    await sb
      .from('keepsake_layers')
      .insert({ keepsake_id: keepsakeId, kind, body, media_path, author_id })
      .select('*')
      .single(),
  );
}

export async function deleteLayer(sb: SB, id: string): Promise<void> {
  must(await sb.from('keepsake_layers').delete().eq('id', id));
}

export async function onThisDay(sb: SB): Promise<Keepsake[]> {
  return must(await sb.rpc('on_this_day'));
}

/** For the cat: one memory, picked at random from everything you can see. */
export async function randomMemory(sb: SB): Promise<Keepsake | null> {
  const rows = must(
    await sb.from('keepsakes').select('*').order('created_at', { ascending: false }).limit(60),
  ) as Keepsake[];
  const open = rows.filter((k) => !isSealedCapsule(k) && !k.faded);
  if (!open.length) return null;
  return open[Math.floor(Math.random() * open.length)];
}

export async function profilesById(sb: SB, ids: (string | null)[]): Promise<Record<string, Profile>> {
  const unique = [...new Set(ids.filter(Boolean))] as string[];
  if (!unique.length) return {};
  const rows = must(await sb.from('profiles').select('id, display_name').in('id', unique)) as Profile[];
  return Object.fromEntries(rows.map((p) => [p.id, p]));
}

// ── Media ──────────────────────────────────────────────────

export async function uploadMedia(
  sb: SB,
  bankId: string,
  data: Blob | ArrayBuffer,
  ext: string,
  contentType: string,
): Promise<string> {
  const path = `${bankId}/${newId()}.${ext.replace(/^\./, '')}`;
  must(await sb.storage.from('media').upload(path, data, { contentType, upsert: false }));
  return path;
}

export async function signedUrls(sb: SB, paths: string[], seconds = 3600): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return {};
  const rows = must(await sb.storage.from('media').createSignedUrls(unique, seconds)) as {
    path: string | null;
    signedUrl: string;
  }[];
  const out: Record<string, string> = {};
  for (const r of rows) if (r.path && r.signedUrl) out[r.path] = r.signedUrl;
  return out;
}

export function mediaPathsOf(k: Keepsake, layers: Layer[] = []): string[] {
  return [
    ...k.photo_paths,
    ...(k.voice_path ? [k.voice_path] : []),
    ...layers.map((l) => l.media_path).filter((p): p is string => !!p),
  ];
}

// ─── Stickers ───────────────────────────────────────────────

export async function listStickers(sb: SB, bankId: string): Promise<Sticker[]> {
  return must(await sb.from('stickers').select('*').eq('bank_id', bankId).order('created_at', { ascending: true }));
}

export async function addSticker(sb: SB, input: NewSticker): Promise<Sticker> {
  const author_id = await myId(sb);
  return must(await sb.from('stickers').insert({ ...input, author_id }).select('*').single());
}

export async function updateSticker(sb: SB, id: string, patch: Partial<Pick<Sticker, 'x' | 'y' | 'rotation' | 'scale' | 'page_key'>>): Promise<void> {
  must(await sb.from('stickers').update(patch).eq('id', id));
}

export async function removeSticker(sb: SB, id: string): Promise<void> {
  must(await sb.from('stickers').delete().eq('id', id));
}
