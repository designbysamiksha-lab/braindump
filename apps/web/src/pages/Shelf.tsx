import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KIND_LABEL, api, type ShelfBank } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/hooks';
import { BankArt, Icon } from '../components/Doodle';
import { Cat } from '../components/Cat';
import { Loading, Sheet } from '../components/Layout';
import { inkVars } from '../components/InkScope';

type Filter = 'all' | 'me' | 'shared';

export function isJustMe(b: ShelfBank) {
  return b.is_personal || b.member_count <= 1;
}

export function Shelf() {
  const nav = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');
  const [picking, setPicking] = useState(false);
  const { data, loading, error } = useLoad(async () => {
    const [banks, me, today] = await Promise.all([
      api.listShelf(supabase),
      api.getMyProfile(supabase),
      api.onThisDay(supabase).catch(() => []),
    ]);
    return { banks, me, today };
  }, []);

  const banks = useMemo(() => (data?.banks ?? []).filter((b) => b.me.status === 'active'), [data]);
  const shown = banks.filter((b) => (filter === 'all' ? true : filter === 'me' ? isJustMe(b) : !isJustMe(b)));
  const bankInfo = Object.fromEntries((data?.banks ?? []).map((b) => [b.id, { name: b.name, ink: b.ink }]));
  const memory = data?.today[0];

  if (loading && !data) return <Loading />;

  return (
    <div className="page stack" style={{ gap: 18 }}>
      <header className="row between" style={{ alignItems: 'flex-start' }}>
        <div className="stack" style={{ gap: 2 }}>
          <span className="hand">hi {data?.me.display_name?.toLowerCase() ?? 'there'}, admit one more?</span>
          <h1>Your memory banks</h1>
        </div>
        <Cat banks={bankInfo} />
      </header>

      {error && <div className="error">{error}</div>}

      {memory && (
        <Link to={`/k/${memory.id}`} className="card row" style={{ textDecoration: 'none', ...inkVars(bankInfo[memory.bank_id]?.ink) }}>
          <Icon name="calendar" size={34} />
          <span className="stack" style={{ gap: 2, flex: 1 }}>
            <span className="eyebrow">On this day, {memory.happened_on.slice(0, 4)}</span>
            <strong>
              {memory.title} in “{bankInfo[memory.bank_id]?.name}”
            </strong>
          </span>
          <span className="hand">open</span>
        </Link>
      )}

      <div className="row between wrap">
        <h2>The shelf</h2>
        <div className="row" role="group" aria-label="Show" style={{ gap: 6 }}>
          {(['all', 'me', 'shared'] as Filter[]).map((f) => (
            <button key={f} type="button" className="pill" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'me' ? 'Just me' : 'Shared'}
            </button>
          ))}
        </div>
      </div>

      <div className="shelf">
        {shown.map((b, i) => (
          <Link key={b.id} to={`/b/${b.id}`} className="bankcard" style={{ ...inkVars(b.ink), transform: `rotate(${[-1, 0.8, 0.6, -0.7, 1][i % 5]}deg)` }}>
            <BankArt kind={b.kind} cover={b.cover} />
            <strong style={{ fontSize: 17 }}>{b.name}</strong>
            <span className="small muted">
              {KIND_LABEL[b.kind]} · {isJustMe(b) ? 'just me' : `${b.member_count} people`}
            </span>
          </Link>
        ))}
        <Link to="/new" className="bankcard new">
          <Icon name="plus" size={36} />
          <strong>New memory bank</strong>
          <span className="hand" style={{ fontSize: 17 }}>box, board or book</span>
        </Link>
      </div>

      {!banks.length && (
        <div className="notice">
          Your shelf is empty. Start with a memory bank, a shoebox, a corkboard or a scrapbook, and fill it with the moments
          that never came with a ticket.
        </div>
      )}

      <div style={{ position: 'fixed', right: 24, bottom: 96, zIndex: 10 }}>
        <button type="button" className="btn ticket" onClick={() => (banks.length ? setPicking(true) : nav('/new'))}>
          + Make a keepsake
        </button>
      </div>

      {picking && (
        <Sheet label="Choose a memory bank" onClose={() => setPicking(false)}>
          <h2>Which memory bank is it for?</h2>
          {banks.map((b) => (
            <Link key={b.id} to={`/b/${b.id}/add`} className="listrow" style={inkVars(b.ink)}>
              <BankArt kind={b.kind} cover={b.cover} width={56} height={38} />
              <strong style={{ flex: 1 }}>{b.name}</strong>
              <Icon name="forward" />
            </Link>
          ))}
        </Sheet>
      )}
    </div>
  );
}
