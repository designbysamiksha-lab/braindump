import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, yearsAgo } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useLoad, useSignedUrls } from '../lib/hooks';
import { KeepsakeCard } from '../components/KeepsakeCard';
import { Loading } from '../components/Layout';
import { inkVars } from '../components/InkScope';

export function OnThisDay() {
  const { data, loading, error } = useLoad(async () => {
    const [items, shelf] = await Promise.all([api.onThisDay(supabase), api.listShelf(supabase)]);
    return { items, banks: Object.fromEntries(shelf.map((b) => [b.id, b])) };
  }, []);
  const urls = useSignedUrls((data?.items ?? []).flatMap((k) => k.photo_paths.slice(0, 1)));
  const [today] = useState(() => new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long' }).toUpperCase());

  if (loading && !data) return <Loading />;

  return (
    <div className="page narrow stack">
      <span className="hand">look who's back</span>
      <h1>On this day</h1>
      <span className="mono muted">{today}</span>
      {error && <div className="error">{error}</div>}
      {data && !data.items.length && (
        <div className="card stack" style={{ borderStyle: 'dashed', textAlign: 'center', alignItems: 'center', padding: 32 }}>
          <span className="hand">nothing from this date yet</span>
          <span className="muted">Keepsakes you make today will come back to you here next year.</span>
        </div>
      )}
      {data?.items.map((k) => {
        const bank = data.banks[k.bank_id];
        const n = yearsAgo(k.happened_on);
        return (
          <Link key={k.id} to={`/k/${k.id}`} className="card stack" style={{ textDecoration: 'none', ...inkVars(bank?.ink) }}>
            <span className="eyebrow" style={{ color: 'var(--ink)' }}>
              {n} year{n === 1 ? '' : 's'} ago · in {bank?.name}
            </span>
            <KeepsakeCard k={k} urls={urls} style={{ transform: 'rotate(-1.5deg)', maxWidth: '100%' }} />
            <span className="small muted">tap to replay</span>
          </Link>
        );
      })}
    </div>
  );
}
