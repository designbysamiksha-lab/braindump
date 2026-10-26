import { useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CAT,
  KIND_LABEL,
  api,
  monthYear,
  scatterPosition,
  tiltFor,
  toScrapbookPages,
  type Bank,
  type Keepsake,
  type Member,
  type Sticker,
} from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { errorText, useLoad, useSignedUrls } from '../lib/hooks';
import { Icon, Shapes } from '../components/Doodle';
import { FlipCard } from '../components/Flip';
import { BackLink, Loading, Sheet } from '../components/Layout';
import { StickerArt, StickerLayer, StickerSheetBody } from '../components/Sticker';
import { InkScope, NameTag } from '../components/InkScope';

export function BankPage() {
  const { id = '' } = useParams();
  const { userId } = useAuth();
  const { data, loading, error, reload } = useLoad(async () => {
    const [bank, members, keepsakes] = await Promise.all([
      api.getBank(supabase, id),
      api.listMembers(supabase, id),
      api.listKeepsakes(supabase, id),
    ]);
    return { bank, members, keepsakes };
  }, [id]);
  const urls = useSignedUrls((data?.keepsakes ?? []).flatMap((k) => (k.format === 'polaroid' ? k.photo_paths.slice(0, 1) : [])));
  const [flipped, setFlipped] = useState<Set<string>>(() => new Set());
  const toggle = (kid: string) =>
    setFlipped((prev) => {
      const next = new Set(prev);
      if (next.has(kid)) next.delete(kid);
      else next.add(kid);
      return next;
    });

  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [selectedSticker, setSelectedSticker] = useState<string | null>(null);
  const [stickerSheet, setStickerSheet] = useState(false);
  const [stickerBusy, setStickerBusy] = useState(false);
  const [stickerError, setStickerError] = useState<string | null>(null);
  const placer = useRef<Placer>(() => ({ x: 160, y: 140, page_key: null }));
  const loadStickers = () => api.listStickers(supabase, id).then(setStickers).catch(() => setStickers([]));
  useEffect(() => {
    loadStickers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  const stickerUrls = useSignedUrls(stickers.flatMap((st) => (st.media_path ? [st.media_path] : [])));

  if (loading && !data) return <Loading />;
  if (error || !data) return <div className="page"><BackLink to="/" label="Shelf" /><div className="error">{error ?? 'Not found'}</div></div>;

  const { bank, members, keepsakes } = data;
  const me = members.find((m) => m.user_id === userId);
  const canAdd = me?.status === 'active';
  const isAdmin = canAdd && (me?.role === 'admin' || bank.everyone_admin);
  const names = Object.fromEntries(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Someone']));
  const active = members.filter((m) => m.status === 'active');

  const stickerTools: StickerTools = {
    stickers,
    urls: stickerUrls,
    selected: selectedSticker,
    onSelect: setSelectedSticker,
    canEdit: (st) => !!canAdd && (st.author_id === userId || !!isAdmin),
    onChange: (sid, patch) => {
      setStickers((all) => all.map((st) => (st.id === sid ? { ...st, ...patch } : st)));
      api.updateSticker(supabase, sid, patch).catch(loadStickers);
    },
    onRemove: (sid) => {
      setStickers((all) => all.filter((st) => st.id !== sid));
      setSelectedSticker(null);
      api.removeSticker(supabase, sid).catch(loadStickers);
    },
    placer,
  };

  const stick = async (kind: Sticker['kind'], name: string, color: string, media_path: string | null = null) => {
    const spot = placer.current();
    const made = await api.addSticker(supabase, { bank_id: bank.id, kind, name, color, media_path, page_key: spot.page_key, x: spot.x, y: spot.y, rotation: Math.round(Math.random() * 20 - 10), scale: 1 });
    setStickers((all) => [...all, made]);
    setSelectedSticker(made.id);
    setStickerSheet(false);
  };
  const pick = async (name: string, color: string) => {
    setStickerBusy(true);
    setStickerError(null);
    try {
      await stick('doodle', name, color);
    } catch (e) {
      setStickerError(errorText(e));
    } finally {
      setStickerBusy(false);
    }
  };
  const upload = async (file: File) => {
    setStickerBusy(true);
    setStickerError(null);
    try {
      const path = await api.uploadMedia(supabase, bank.id, file, file.name.split('.').pop() || 'png', file.type || 'image/png');
      await stick('image', '', bank.ink, path);
    } catch (e) {
      setStickerError(errorText(e));
    } finally {
      setStickerBusy(false);
    }
  };

  return (
    <InkScope ink={bank.ink} className="page stack" style={{ gap: 14 }}>
      <div className="row between">
        <BackLink to="/" label="Shelf" />
        <div className="row" style={{ gap: 6 }}>
          {canAdd && keepsakes.length > 0 && (
            <button type="button" className="pill stickers-btn" onClick={() => setStickerSheet(true)}>
              <StickerArt name="sparkle" color={bank.ink} size={20} shadow={false} /> Stickers
            </button>
          )}
          <Link to={`/b/${bank.id}/settings`} className="iconbtn" aria-label="Memory bank settings">
            <Icon name="more" />
          </Link>
        </div>
      </div>
      <header className="row between" style={{ alignItems: 'flex-end' }}>
        <div className="stack" style={{ gap: 2 }}>
          <h1>{bank.name}</h1>
          {bank.tagline && <span className="hand">{bank.tagline}</span>}
          <span className="small muted">
            {KIND_LABEL[bank.kind]} · {keepsakes.length} keepsake{keepsakes.length === 1 ? '' : 's'} · {active.length <= 1 ? 'just you' : `${active.length} people`}
          </span>
        </div>
        <Avatars members={active} />
      </header>

      {me?.status === 'left' && <div className="notice">You stepped out of this memory bank. This is your read-only copy.</div>}

      {keepsakes.length === 0 ? (
        <EmptyBank bank={bank} canAdd={canAdd} />
      ) : bank.kind === 'scrapbook' ? (
        <BookView keepsakes={keepsakes} urls={urls} names={names} flipped={flipped} onFlip={toggle} tools={stickerTools} />
      ) : (
        <BoardView bank={bank} keepsakes={keepsakes} urls={urls} names={names} userId={userId} isAdmin={!!isAdmin} onMoved={reload} flipped={flipped} onFlip={toggle} tools={stickerTools} />
      )}

      {stickerSheet && (
        <Sheet label="Stickers" onClose={() => setStickerSheet(false)}>
          <h2 style={{ fontSize: 22 }}>Stick something on it</h2>
          <span className="small muted">Everyone in {bank.name} sees your stickers. Drag them anywhere, and tap one to tilt, resize or peel it off.</span>
          {stickerError && <div className="error">{stickerError}</div>}
          <StickerSheetBody bankInk={bank.ink} busy={stickerBusy} onPick={pick} onUpload={upload} />
        </Sheet>
      )}

      {canAdd && keepsakes.length > 0 && (
        <div style={bank.kind === 'scrapbook' ? { display: 'flex', justifyContent: 'center', paddingTop: 4 } : undefined} className={bank.kind === 'scrapbook' ? undefined : 'fab'}>
          <Link to={`/b/${bank.id}/add`} className="btn ticket">
            {bank.kind === 'corkboard' ? '+ Pin something' : bank.kind === 'scrapbook' ? '+ Add a page' : `+ Add to ${bank.name}`}
          </Link>
        </div>
      )}
    </InkScope>
  );
}

function Avatars({ members }: { members: Member[] }) {
  const shown = members.slice(0, 3);
  return (
    <div className="avatars" aria-label={`${members.length} people`}>
      {shown.map((m, i) => (
        <span key={m.user_id} className={`avatar${i % 2 ? ' filled' : ''}`} title={m.profile?.display_name}>
          {(m.profile?.display_name ?? '?').charAt(0).toUpperCase()}
        </span>
      ))}
      {members.length > 3 && <span className="avatar" style={{ background: 'var(--tint)' }}>+{members.length - 3}</span>}
    </div>
  );
}

function EmptyBank({ bank, canAdd }: { bank: Bank; canAdd: boolean }) {
  return (
    <div className="card stack" style={{ alignItems: 'center', textAlign: 'center', padding: '48px 24px', borderStyle: 'dashed' }}>
      <svg viewBox={CAT.viewBox} width={120} height={104} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <Shapes shapes={CAT.head} />
        <Shapes shapes={CAT.box} />
        <Shapes shapes={CAT.paws} />
        <Shapes shapes={CAT.heart} />
      </svg>
      <h2 style={{ fontSize: 22 }}>{bank.kind === 'scrapbook' ? 'A blank first page' : bank.kind === 'corkboard' ? 'A bare board' : 'An empty box'}</h2>
      <span className="hand">what's the first thing you want to remember?</span>
      {canAdd && (
        <Link to={`/b/${bank.id}/add`} className="btn">
          + Add the first keepsake
        </Link>
      )}
      {bank.is_personal && (
        <Link to={`/b/${bank.id}/settings`} className="small">
          Want company in here? Invite people from settings
        </Link>
      )}
    </div>
  );
}

type Placer = () => { x: number; y: number; page_key: string | null };

interface StickerTools {
  stickers: Sticker[];
  urls: Record<string, string>;
  selected: string | null;
  onSelect: (id: string | null) => void;
  canEdit: (s: Sticker) => boolean;
  onChange: (id: string, patch: Partial<Pick<Sticker, 'x' | 'y' | 'rotation' | 'scale'>>) => void;
  onRemove: (id: string) => void;
  /** where a new sticker lands: the middle of what you can see right now */
  placer: MutableRefObject<Placer>;
}

interface ViewProps {
  tools: StickerTools;
  keepsakes: Keepsake[];
  urls: Record<string, string>;
  names: Record<string, string>;
  flipped: Set<string>;
  onFlip: (id: string) => void;
}

/** A keepsake in a bank: tap to turn it over, open it from the back. */
function Turnable({ k, urls, names, flipped }: { k: Keepsake; urls: Record<string, string>; names: Record<string, string>; flipped: boolean }) {
  return (
    <FlipCard
      k={k}
      urls={urls}
      flipped={flipped}
      author={k.author_id ? names[k.author_id] : undefined}
      footer={
        <Link to={`/k/${k.id}`} className="flip-hint" tabIndex={flipped ? 0 : -1}>
          open it <Icon name="forward" size={14} />
        </Link>
      }
    />
  );
}

function Tagged({ k, names, children }: { k: Keepsake; names: Record<string, string>; children: ReactNode }) {
  return (
    <div className="stack" style={{ gap: 8, alignItems: 'flex-start' }}>
      {children}
      <NameTag name={k.author_id ? names[k.author_id] ?? 'Someone' : 'Faded'} filled={!!k.author_id && k.author_id.charCodeAt(0) % 2 === 0} />
    </div>
  );
}

/** Shoebox and corkboard: a big surface that scrolls both ways; drag your own keepsakes around. */
function BoardView({ bank, keepsakes, urls, names, userId, isAdmin, onMoved, flipped, onFlip, tools }: ViewProps & { bank: Bank; userId: string | null; isAdmin: boolean; onMoved: () => void }) {
  const placed = useMemo(
    () =>
      keepsakes.map((k, i) => {
        const fallback = scatterPosition(i, 900);
        return { k, x: k.pos_x ?? fallback.x, y: k.pos_y ?? fallback.y, rot: k.rotation || tiltFor(k.id) };
      }),
    [keepsakes],
  );
  const width = Math.max(900, ...placed.map((p) => p.x + 320), ...tools.stickers.map((s) => s.x + 120));
  const height = Math.max(600, ...placed.map((p) => p.y + 260), ...tools.stickers.map((s) => s.y + 120));
  const surfaceRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tools.placer.current = () => {
      const el = surfaceRef.current;
      return el ? { x: el.scrollLeft + el.clientWidth / 2, y: el.scrollTop + el.clientHeight / 2, page_key: null } : { x: 160, y: 140, page_key: null };
    };
  }, [tools.placer]);

  return (
    <div ref={surfaceRef} className={`surface ${bank.kind === 'corkboard' ? 'cork' : 'box'}`} tabIndex={0} role="region" aria-label={`${bank.name}, scrolls both ways`} onPointerDown={() => tools.selected && tools.onSelect(null)}>
      <div ref={innerRef} className="surface-inner" style={{ width, height }}>
        {placed.map((p) => (
          <Draggable key={p.k.id} item={p} canMove={p.k.author_id === userId || isAdmin} pin={bank.kind === 'corkboard'} onMoved={onMoved} onTap={() => onFlip(p.k.id)}>
            <Tagged k={p.k} names={names}>
              <Turnable k={p.k} urls={urls} names={names} flipped={flipped.has(p.k.id)} />
            </Tagged>
          </Draggable>
        ))}
        <StickerLayer {...tools} unit="px" boxRef={innerRef} />
      </div>
      <span className="hand" style={{ position: 'sticky', left: 12, bottom: 8, fontSize: 16, display: 'inline-block', background: 'var(--card)', padding: '0 6px', borderRadius: 6 }}>
        tap one to turn it over · the {bank.kind === 'corkboard' ? 'board' : 'box'} is bigger than it looks
      </span>
    </div>
  );
}

function Draggable({ item, canMove, pin, onMoved, onTap, children }: { item: { k: Keepsake; x: number; y: number; rot: number }; canMove: boolean; pin: boolean; onMoved: () => void; onTap: () => void; children: ReactNode }) {
  const [pos, setPos] = useState({ x: item.x, y: item.y });
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    // links on the back of the card (like "open it") work as normal links
    if ((e.target as Element).closest('a, button')) return;
    drag.current = { sx: e.clientX, sy: e.clientY, ox: pos.x, oy: pos.y, moved: false };
    if (canMove) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !canMove) return;
    const dx = e.clientX - d.sx;
    const dy = e.clientY - d.sy;
    if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true;
    if (d.moved) setPos({ x: Math.max(0, d.ox + dx), y: Math.max(0, d.oy + dy) });
  };
  const up = async () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (!d.moved) {
      onTap();
      return;
    }
    await api.moveKeepsake(supabase, item.k.id, pos.x, pos.y, item.rot).catch(() => {});
    onMoved();
  };

  return (
    <div
      className="placed"
      style={{ left: pos.x, top: pos.y, transform: `rotate(${item.rot}deg)`, cursor: canMove ? 'grab' : 'pointer' }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onTap();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={`${item.k.title}, turn it over`}
    >
      {pin && <span className="pin" />}
      {children}
    </div>
  );
}

/** Scrapbook: pages that flip. */
function BookView({ keepsakes, urls, names, flipped, onFlip, tools }: ViewProps) {
  const pages = useMemo(() => toScrapbookPages(keepsakes, 2), [keepsakes]);
  const [page, setPage] = useState(0);
  const [turning, setTurning] = useState<'next' | 'prev' | null>(null);
  const turn = (dir: 1 | -1) => {
    const target = page + dir;
    if (turning || target < 0 || target >= pages.length) return;
    setTurning(dir > 0 ? 'next' : 'prev');
    window.setTimeout(() => {
      setPage(target);
      setTurning(null);
    }, 320);
  };
  const current = pages[page];
  const pageKey = current?.items[0]?.id ?? null;
  const stickerBox = useRef<HTMLDivElement>(null);
  useEffect(() => {
    tools.placer.current = () => ({ x: 0.5, y: 0.45, page_key: pageKey });
  }, [tools.placer, pageKey]);

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="book" onPointerDown={() => tools.selected && tools.onSelect(null)}>
        <div className="edge1" />
        <div className="edge2" />
        <div className={`leaf${turning ? ' turn-' + turning : ''}`}>
          <div className="spine" />
          <div className="leaf-content">
            <div className="stack" style={{ gap: 2 }}>
              <span className="mono muted">{current ? monthYear(current.items[0].happened_on) : ''}</span>
              <span style={{ fontSize: 24, fontWeight: 800 }}>{current?.items[0].title}</span>
            </div>
            {current?.items.map((k, i) => (
              <div
                key={k.id}
                role="button"
                tabIndex={0}
                aria-label={`${k.title}, turn it over`}
                onClick={(e) => !(e.target as Element).closest('a') && onFlip(k.id)}
                onKeyDown={(e) => e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onFlip(k.id))}
                style={{ cursor: 'pointer', alignSelf: i % 2 ? 'flex-end' : 'flex-start', transform: `rotate(${tiltFor(k.id, 4)}deg)` }}
              >
                <Tagged k={k} names={names}>
                  <Turnable k={k} urls={urls} names={names} flipped={flipped.has(k.id)} />
                </Tagged>
              </div>
            ))}
          </div>
          <div ref={stickerBox} className="leaf-stickers">
            <StickerLayer {...tools} stickers={tools.stickers.filter((s) => s.page_key === pageKey)} unit="frac" boxRef={stickerBox} />
          </div>
          <button type="button" className="curl" aria-label="Turn the page" onClick={() => turn(1)} />
        </div>
      </div>
      <div className="row between" style={{ maxWidth: 520, margin: '0 auto', width: '100%' }}>
        <button type="button" className="iconbtn" aria-label="Previous page" onClick={() => turn(-1)} style={{ border: '2px solid var(--ink)', borderRadius: '50%' }}>
          <Icon name="back" />
        </button>
        <span style={{ fontWeight: 800 }}>
          {page + 1} / {pages.length}
        </span>
        <button type="button" className="iconbtn" aria-label="Next page" onClick={() => turn(1)} style={{ background: 'var(--ink)', color: 'var(--ground)', borderRadius: '50%' }}>
          <Icon name="forward" />
        </button>
      </div>
    </div>
  );
}
