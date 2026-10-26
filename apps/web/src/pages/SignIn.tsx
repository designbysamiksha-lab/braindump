import { useState, type FormEvent } from 'react';
import { CAT } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { Shapes } from '../components/Doodle';

export function SignIn() {
  const [mode, setMode] = useState<'in' | 'up'>('up');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'notice'; text: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res =
      mode === 'up'
        ? await supabase.auth.signUp({ email, password, options: { data: { display_name: name.trim() || undefined }, emailRedirectTo: window.location.href } })
        : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) setMsg({ kind: 'error', text: res.error.message });
    else if (mode === 'up' && !res.data.session) setMsg({ kind: 'notice', text: 'Check your email to confirm, then come back and sign in.' });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--ink)', color: 'var(--ground)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 16px' }}>
      <div className="stack" style={{ width: 'min(100%, 420px)', alignItems: 'center', ['--ground' as string]: '#F5EFE3' }}>
        <span className="mono">MEMORY BANK · NO. 0001</span>
        <h1 style={{ fontSize: 60, textAlign: 'center', lineHeight: 0.92 }}>
          ADMIT
          <br />
          ONE
          <br />
          MORE
        </h1>
        <svg viewBox={CAT.viewBox} width={150} height={130} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ ['--ground' as string]: 'var(--ink)' }}>
          <Shapes shapes={CAT.head} />
          <path d="M8 34 Q32 32 56 34 L54 54 Q32 55 10 54 Z" fill="#F5EFE3" />
          <path d="M22 34 Q24 30 27 34 M37 34 Q40 30 42 34" fill="#F5EFE3" />
          <path d={CAT.heart[0].d} fill="var(--ink)" stroke="var(--ink)" />
        </svg>
        <p style={{ textAlign: 'center', fontSize: 18, margin: 0 }}>Keep the moments that never came with a ticket.</p>

        <form onSubmit={submit} className="stack" style={{ width: '100%', background: '#F5EFE3', color: 'var(--ink)', borderRadius: 18, padding: 18, ['--ground' as string]: '#F5EFE3' }}>
          <div className="row" role="tablist" aria-label="Account">
            <button type="button" role="tab" aria-selected={mode === 'up'} className="pill" aria-pressed={mode === 'up'} onClick={() => setMode('up')}>
              New here
            </button>
            <button type="button" role="tab" aria-selected={mode === 'in'} className="pill" aria-pressed={mode === 'in'} onClick={() => setMode('in')}>
              I have an account
            </button>
          </div>
          {mode === 'up' && (
            <label className="field">
              <span className="label">Your name</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Sam" autoComplete="given-name" required />
            </label>
          )}
          <label className="field">
            <span className="label">Email</span>
            <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </label>
          <label className="field">
            <span className="label">Password</span>
            <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} required />
          </label>
          {msg && <div className={msg.kind}>{msg.text}</div>}
          <button className="btn wide" disabled={busy}>
            {busy ? 'One sec…' : mode === 'up' ? 'Start my first memory bank' : 'Open my shelf'}
          </button>
        </form>
      </div>
    </div>
  );
}
