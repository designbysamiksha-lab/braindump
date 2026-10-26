import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CAT, KIND_LABEL, api } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/hooks';
import { BankArt, Icon, Shapes } from '../components/Doodle';
import { Loading } from '../components/Layout';
import { inkVars } from '../components/InkScope';

export function Me() {
  const { data, loading, reload } = useLoad(async () => {
    const [me, shelf, hidden] = await Promise.all([api.getMyProfile(supabase), api.listShelf(supabase), api.listHidden(supabase)]);
    return { me, shelf, hidden };
  }, []);
  const [name, setName] = useState<string | null>(null);

  if (loading && !data) return <Loading />;
  if (!data) return null;

  const active = data.shelf.filter((b) => b.me.status === 'active');
  const left = data.shelf.filter((b) => b.me.status === 'left');
  const keepsakes = active.reduce((n, b) => n + b.keepsake_count, 0);

  return (
    <div className="page narrow stack">
      <div className="row" style={{ gap: 14 }}>
        <svg viewBox={CAT.viewBox} width={76} height={66} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <Shapes shapes={CAT.head} />
          <Shapes shapes={CAT.box} />
          <Shapes shapes={CAT.paws} />
          <Shapes shapes={CAT.heart} />
        </svg>
        <div className="stack" style={{ gap: 2 }}>
          <h1>{data.me.display_name}</h1>
          <span className="hand">collector of small moments</span>
        </div>
      </div>

      <div className="grid3">
        <div className="card"><strong style={{ fontSize: 22 }}>{active.length}</strong><div className="small muted">memory banks</div></div>
        <div className="card"><strong style={{ fontSize: 22 }}>{keepsakes}</strong><div className="small muted">keepsakes</div></div>
        <div className="card"><strong style={{ fontSize: 22 }}>{active.filter((b) => !b.is_personal && b.member_count > 1).length}</strong><div className="small muted">shared</div></div>
      </div>

      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (name?.trim()) {
            await api.updateMyName(supabase, name.trim());
            setName(null);
            reload();
          }
        }}
      >
        <label className="field" style={{ flex: 1 }}>
          <span className="label">Your name on name tags</span>
          <input className="input" value={name ?? data.me.display_name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        </label>
        {name !== null && <button className="btn" style={{ alignSelf: 'flex-end' }}>Save</button>}
      </form>

      <section className="stack" style={{ gap: 0 }}>
        <h2 className="eyebrow" style={{ marginBottom: 6 }}>Your memories</h2>
        <Link to="/download" className="listrow">
          <Icon name="download" />
          <span className="stack" style={{ gap: 0, flex: 1 }}>
            <strong>Download memories</strong>
            <span className="small muted">Scrapbook PDF (A4 or A5) or every file</span>
          </span>
        </Link>
        <Link to="/on-this-day" className="listrow">
          <Icon name="mail" /> <strong style={{ flex: 1 }}>On this day and time capsules</strong>
        </Link>
      </section>

      {left.length > 0 && (
        <section className="stack" style={{ gap: 0 }}>
          <h2 className="eyebrow" style={{ marginBottom: 6 }}>Banks you stepped out of</h2>
          {left.map((b) => (
            <Link key={b.id} to={`/b/${b.id}`} className="listrow" style={inkVars(b.ink)}>
              <BankArt kind={b.kind} cover={b.cover} width={52} height={36} />
              <span className="stack" style={{ gap: 0, flex: 1 }}>
                <strong>{b.name}</strong>
                <span className="small muted">{KIND_LABEL[b.kind]} · read-only copy</span>
              </span>
            </Link>
          ))}
        </section>
      )}

      {data.hidden.length > 0 && (
        <section className="stack" style={{ gap: 0 }}>
          <h2 className="eyebrow" style={{ marginBottom: 6 }}>Hidden from your side</h2>
          {data.hidden.map((k) => (
            <div key={k.id} className="listrow" style={{ cursor: 'default' }}>
              <Icon name="hide" />
              <strong style={{ flex: 1 }}>{k.title}</strong>
              <button type="button" className="pill" onClick={() => api.unhideKeepsake(supabase, k.id).then(reload)}>
                Bring back
              </button>
            </div>
          ))}
        </section>
      )}

      <button type="button" className="btn ghost" onClick={() => supabase.auth.signOut()}>
        Sign out
      </button>
    </div>
  );
}
