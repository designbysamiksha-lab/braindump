import { useMemo, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
} from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { useLoad, useSignedUrls } from '../lib/hooks';
import { Icon, Shapes } from '../components/Doodle';
import { KeepsakeCard } from '../components/KeepsakeCard';
import { BackLink, Loading } from '../components/Layout';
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
  const urls = useSignedUrls((data?.keepsakes ?? []).flatMap((k) => k.photo_paths.slice(0, 1)));

  if (loading && !data) return <Loading />;
  if (error || !data) return <div className="page"><BackLink to="/" label="Shelf" /><div className="error">{error ?? 'Not found'}</div></div>;

  const { bank, members, keepsakes } = data;
  const me = members.find((m) => m.user_id === userId);
  const canAdd = me?.status === 'active';
  const isAdmin = canAdd && (me?.role === 'admin' || bank.everyone_admin);
  const names = Object.fromEntries(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Someone']));
  const active = members.filter((m) => m.status === 'active');

  return (
    <InkScope ink={bank.ink} className="page stack" style={{ gap: 14 }}>
      <div className="row between">
        <BackLink to="/" label="Shelf" />
        <Link to={`/b/${bank.id}/settings`} className="iconbtn" aria-label="Memory bank settings">
          <Icon name="more" />
        </Link>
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
        <BookView keepsakes={keepsakes} urls={urls} names={names} />
      ) : (
        <BoardView bank={bank} keepsakes={keepsakes} urls={urls} names={names} userId={userId} isAdmin={!!isAdmin} onMoved={reload} />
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

interface ViewProps {
  keepsakes: Keepsake[];
  urls: Record<string, string>;
  names: Record<string, string>;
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
function BoardView({ bank, keepsakes, urls, names, userId, isAdmin, onMoved }: ViewProps & { bank: Bank; userId: string | null; isAdmin: boolean; onMoved: () => void }) {
  const placed = useMemo(
    () =>
      keepsakes.map((k, i) => {
        const fallback = scatterPosition(i, 900);
        return { k, x: k.pos_x ?? fallback.x, y: k.pos_y ?? fallback.y, rot: k.rotation || tiltFor(k.id) };
      }),
    [keepsakes],
  );
  const width = Math.max(900, ...placed.map((p) => p.x + 320));
  const height = Math.max(600, ...placed.map((p) => p.y + 260));

  return (
    <div className={`surface ${bank.kind === 'corkboard' ? 'cork' : 'box'}`} tabIndex={0} role="region" aria-label={`${bank.name}, scrolls both ways`}>
      <div className="surface-inner" style={{ width, height }}>
        {placed.map((p) => (
          <Draggable key={p.k.id} item={p} canMove={p.k.author_id === userId || isAdmin} pin={bank.kind === 'corkboard'} onMoved={onMoved}>
            <Tagged k={p.k} names={names}>
              <KeepsakeCard k={p.k} urls={urls} />
            </Tagged>
          </Draggable>
        ))}
      </div>
      <span className="hand" style={{ position: 'sticky', left: 12, bottom: 8, fontSize: 16, display: 'inline-block', background: 'var(--card)', padding: '0 6px', borderRadius: 6 }}>
        drag around, the {bank.kind === 'corkboard' ? 'board' : 'box'} is bigger than it looks
      </span>
    </div>
  );
}

function Draggable({ item, canMove, pin, onMoved, children }: { item: { k: Keepsake; x: number; y: number; rot: number }; canMove: boolean; pin: boolean; onMoved: () => void; children: ReactNode }) {
  const nav = useNavigate();
  const [pos, setPos] = useState({ x: item.x, y: item.y });
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  const down = (e: RPointerEvent<HTMLDivElement>) => {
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
      nav(`/k/${item.k.id}`);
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
      onKeyDown={(e) => e.key === 'Enter' && nav(`/k/${item.k.id}`)}
      role="link"
      tabIndex={0}
      aria-label={`${item.k.title}, open`}
    >
      {pin && <span className="pin" />}
      {children}
    </div>
  );
}

/** Scrapbook: pages that flip. */
function BookView({ keepsakes, urls, names }: ViewProps) {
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

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="book">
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
              <Link key={k.id} to={`/k/${k.id}`} style={{ textDecoration: 'none', alignSelf: i % 2 ? 'flex-end' : 'flex-start', transform: `rotate(${tiltFor(k.id, 4)}deg)` }}>
                <Tagged k={k} names={names}>
                  <KeepsakeCard k={k} urls={urls} />
                </Tagged>
              </Link>
            ))}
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
