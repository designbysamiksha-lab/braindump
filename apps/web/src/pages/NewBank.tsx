import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { COVERS, INK_LIST, KIND_BLURB, KIND_LABEL, api, type BankKind, type NewBankInput } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { errorText } from '../lib/hooks';
import { BankArt, Cover } from '../components/Doodle';
import { BackLink } from '../components/Layout';
import { inkVars } from '../components/InkScope';

export function BankFields({ value, onChange }: { value: NewBankInput; onChange: (v: NewBankInput) => void }) {
  const set = (patch: Partial<NewBankInput>) => onChange({ ...value, ...patch });
  return (
    <>
      <div className="card row" style={{ background: 'var(--tint)', gap: 14 }}>
        <BankArt kind={value.kind} cover={value.cover} width={110} height={74} />
        <div className="stack" style={{ gap: 2 }}>
          <strong style={{ fontSize: 20 }}>{value.name || 'Name it'}</strong>
          <span className="hand" style={{ fontSize: 17 }}>{value.tagline || 'a little tagline'}</span>
          <span className="small muted">
            {KIND_LABEL[value.kind]} · {value.is_personal ? 'just me' : 'shared'}
          </span>
        </div>
      </div>

      <div className="field">
        <span className="label">What kind of memory bank?</span>
        <div className="grid3" role="radiogroup" aria-label="Kind of memory bank">
          {(['shoebox', 'corkboard', 'scrapbook'] as BankKind[]).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={value.kind === k} className="choice" style={{ alignItems: 'center', textAlign: 'center' }} onClick={() => set({ kind: k })}>
              <BankArt kind={k} cover={value.cover} width={60} height={40} />
              <strong>{KIND_LABEL[k]}</strong>
              <span className="sub">{KIND_BLURB[k]}</span>
            </button>
          ))}
        </div>
        <span className="hand" style={{ fontSize: 16 }}>you can switch this later in settings</span>
      </div>

      <div className="field">
        <span className="label">Its ink: {INK_LIST.find((i) => i.key === value.ink)?.name}</span>
        <div className="row wrap" role="radiogroup" aria-label="Ink">
          {INK_LIST.map((i) => (
            <button key={i.key} type="button" role="radio" aria-checked={value.ink === i.key} aria-label={i.name} className="swatch" style={{ background: i.hex, color: i.hex }} onClick={() => set({ ink: i.key })} />
          ))}
        </div>
        <span className="hand" style={{ fontSize: 16 }}>this whole bank, inside and out, wears this colour</span>
      </div>

      <div className="grid2">
        <label className="field">
          <span className="label">Name</span>
          <input className="input" value={value.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} placeholder="Goa Trip 2026" required />
        </label>
        <label className="field">
          <span className="label">Tagline</span>
          <input className="input hand" value={value.tagline} maxLength={80} onChange={(e) => set({ tagline: e.target.value })} placeholder="sand in every pocket" />
        </label>
      </div>

      <div className="field">
        <span className="label">Cover doodle</span>
        <div className="row wrap" role="radiogroup" aria-label="Cover doodle">
          {COVERS.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={value.cover === c}
              aria-label={c}
              onClick={() => set({ cover: c })}
              style={{ width: 52, height: 52, borderRadius: 10, border: '2px solid var(--ink)', background: value.cover === c ? 'var(--tint)' : 'var(--card)', color: 'var(--ink)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              <Cover name={c} size={30} />
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

export function NewBank() {
  const nav = useNavigate();
  const [value, setValue] = useState<NewBankInput>({ name: '', tagline: '', kind: 'scrapbook', ink: 'sea', cover: 'heart', is_personal: true });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const bank = await api.createBank(supabase, { ...value, name: value.name.trim() });
      nav(`/b/${bank.id}`, { replace: true });
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="page narrow stack" style={inkVars(value.ink)}>
      <BackLink to="/" label="Shelf" />
      <h1>New memory bank</h1>
      <BankFields value={value} onChange={setValue} />

      <div className="card row" style={{ gap: 12 }}>
        <div className="stack" style={{ gap: 2, flex: 1 }}>
          <strong>Just for me</strong>
          <span className="small muted">
            {value.is_personal ? 'Only you can see it. Turn this off anytime to invite people.' : 'You will get an invite link to share once it is made.'}
          </span>
        </div>
        <button type="button" role="switch" aria-checked={value.is_personal} aria-label="Just for me" className="switch" onClick={() => setValue({ ...value, is_personal: !value.is_personal })}>
          <span />
        </button>
      </div>

      {error && <div className="error">{error}</div>}
      <button className="btn wide" disabled={busy || !value.name.trim()}>
        {busy ? 'Putting it on the shelf…' : 'Put it on the shelf'}
      </button>
    </form>
  );
}
