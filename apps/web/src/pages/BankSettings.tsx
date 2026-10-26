import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, type Bank, type NewBankInput } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { errorText, useLoad } from '../lib/hooks';
import { BackLink, Loading, Sheet } from '../components/Layout';
import { Icon } from '../components/Doodle';
import { InkScope } from '../components/InkScope';
import { BankFields } from './NewBank';

export function BankSettings() {
  const { id = '' } = useParams();
  const { userId } = useAuth();
  const nav = useNavigate();
  const { data, loading, error, reload } = useLoad(async () => {
    const [bank, members] = await Promise.all([api.getBank(supabase, id), api.listMembers(supabase, id)]);
    return { bank, members };
  }, [id]);
  const [form, setForm] = useState<NewBankInput | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (data) {
      const { name, tagline, kind, ink, cover, is_personal } = data.bank;
      setForm({ name, tagline, kind, ink, cover, is_personal });
    }
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error || !data || !form) return <div className="page narrow"><div className="error">{error}</div></div>;

  const { bank, members } = data;
  const me = members.find((m) => m.user_id === userId);
  const isAdmin = me?.status === 'active' && (me.role === 'admin' || bank.everyone_admin);
  const canStyle = isAdmin || (!bank.admins_only_style && me?.status === 'active');
  const active = members.filter((m) => m.status === 'active');
  const invite = `${window.location.origin}/join/${bank.invite_code}`;

  const patch = async (p: Partial<Bank>) => {
    setMsg(null);
    try {
      await api.updateBank(supabase, bank.id, p);
      reload();
    } catch (e) {
      setMsg(errorText(e));
    }
  };

  return (
    <InkScope ink={form.ink} className="page narrow stack">
      <BackLink to={`/b/${bank.id}`} label={bank.name} />
      <h1>Settings</h1>

      {canStyle ? (
        <>
          <BankFields value={form} onChange={setForm} />
          <span className="small muted">Switching the kind keeps every keepsake, they just get laid out differently.</span>
          <button type="button" className="btn" onClick={() => patch({ name: form.name, tagline: form.tagline, kind: form.kind, ink: form.ink, cover: form.cover })}>
            Save changes
          </button>
        </>
      ) : (
        <div className="notice">Only admins can change how this memory bank looks.</div>
      )}
      {msg && <div className="error">{msg}</div>}

      <section className="stack" style={{ gap: 8 }}>
        <h2 className="eyebrow">Sharing</h2>
        <div className="card row">
          <div className="stack" style={{ gap: 2, flex: 1 }}>
            <strong>Just for me</strong>
            <span className="small muted">{bank.is_personal ? 'Only you can see it. Turn this off to invite people.' : 'People with the invite link can join.'}</span>
          </div>
          <button type="button" role="switch" aria-checked={bank.is_personal} aria-label="Just for me" className="switch" disabled={!isAdmin} onClick={() => patch({ is_personal: !bank.is_personal })}>
            <span />
          </button>
        </div>
        {!bank.is_personal && (
          <div className="row" style={{ border: '2px dashed var(--ink)', borderRadius: 10, padding: '6px 6px 6px 12px' }}>
            <span className="mono" style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{invite}</span>
            <button
              type="button"
              className="btn"
              style={{ minHeight: 38 }}
              onClick={async () => {
                await navigator.clipboard.writeText(invite);
                setCopied(true);
              }}
            >
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        )}
      </section>

      <section className="stack" style={{ gap: 0 }}>
        <h2 className="eyebrow" style={{ marginBottom: 6 }}>People · {active.length}</h2>
        {active.map((m) => {
          const admin = m.role === 'admin' || bank.everyone_admin;
          const self = m.user_id === userId;
          return (
            <div key={m.user_id} className="listrow" style={{ cursor: 'default' }}>
              <span className={`avatar${admin ? ' filled' : ''}`}>{(m.profile?.display_name ?? '?').charAt(0).toUpperCase()}</span>
              <strong style={{ flex: 1 }}>
                {m.profile?.display_name ?? 'Someone'}
                {self ? ' (you)' : ''}
              </strong>
              {admin && <span className="tag" style={{ padding: '2px 8px', background: 'var(--ink)', color: 'var(--ground)' }}>Admin</span>}
              {isAdmin && !self && !bank.everyone_admin && (
                <button type="button" className="pill" onClick={() => api.setMemberRole(supabase, bank.id, m.user_id, admin ? 'member' : 'admin').then(reload)}>
                  {admin ? 'Make member' : 'Make admin'}
                </button>
              )}
              {isAdmin && !self && (
                <button type="button" className="iconbtn" aria-label={`Remove ${m.profile?.display_name}`} onClick={() => api.removeMember(supabase, bank.id, m.user_id).then(reload)}>
                  <Icon name="close" size={20} />
                </button>
              )}
            </div>
          );
        })}
      </section>

      <section className="stack" style={{ gap: 8 }}>
        <h2 className="eyebrow">How this bank works</h2>
        <Toggle label="Make everyone admin" hint="Nice for couples and close groups" on={bank.everyone_admin} disabled={!isAdmin} onToggle={() => patch({ everyone_admin: !bank.everyone_admin })} />
        <Toggle label="Only admins change cover and ink" hint="Everyone can still add keepsakes" on={bank.admins_only_style} disabled={!isAdmin} onToggle={() => patch({ admins_only_style: !bank.admins_only_style })} />
        {me && <Toggle label="Pause this bank" hint="No On this day or nudges from it, quietly" on={me.paused} onToggle={() => api.setPaused(supabase, bank.id, !me.paused).then(reload)} />}
      </section>

      <Link to={`/download?bank=${bank.id}`} className="btn">
        <Icon name="download" style={{ color: '#F5EFE3', ['--ground' as string]: 'var(--ink)' }} /> Download this bank
      </Link>
      {me?.status === 'active' && (
        <button type="button" className="btn ghost" onClick={() => setLeaving(true)}>
          <Icon name="leave" /> Step out of this memory bank
        </button>
      )}

      {leaving && <LeaveSheet bank={bank} others={active.filter((m) => m.user_id !== userId).map((m) => m.profile?.display_name ?? 'Someone')} onClose={() => setLeaving(false)} onDone={() => nav('/', { replace: true })} />}
    </InkScope>
  );
}

function Toggle({ label, hint, on, disabled, onToggle }: { label: string; hint: string; on: boolean; disabled?: boolean; onToggle: () => void }) {
  return (
    <div className="row" style={{ minHeight: 52 }}>
      <div className="stack" style={{ gap: 0, flex: 1 }}>
        <strong>{label}</strong>
        <span className="small muted">{hint}</span>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className="switch" disabled={disabled} onClick={onToggle} style={disabled ? { opacity: 0.5 } : undefined}>
        <span />
      </button>
    </div>
  );
}

function LeaveSheet({ bank, others, onClose, onDone }: { bank: Bank; others: string[]; onClose: () => void; onDone: () => void }) {
  const [keep, setKeep] = useState(true);
  const [removeMine, setRemoveMine] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const who = others.length ? others.join(', ') : 'Nobody else';

  return (
    <Sheet label={`Step out of ${bank.name}`} onClose={onClose}>
      <h2 style={{ fontSize: 22 }}>Step out of {bank.name}?</h2>
      <span className="small muted">{who} will see that you stepped out. Nothing else.</span>
      <div className="stack" role="radiogroup" aria-label="Your copy" style={{ gap: 8 }}>
        <button type="button" role="radio" aria-checked={keep} className="choice" onClick={() => setKeep(true)}>
          <strong>Keep my copy</strong>
          <span className="sub">Stays in Me as a read-only archive. Come back anytime.</span>
        </button>
        <button type="button" role="radio" aria-checked={!keep} className="choice" onClick={() => setKeep(false)}>
          <strong>Delete from my side</strong>
          <span className="sub">Gone from your shelf. Everyone else keeps everything.</span>
        </button>
      </div>
      <label className="row" style={{ alignItems: 'flex-start', cursor: 'pointer' }}>
        <input type="checkbox" checked={removeMine} onChange={(e) => setRemoveMine(e.target.checked)} style={{ width: 22, height: 22, accentColor: 'var(--ink)' }} />
        <span>Also remove what I added. Others will see those keepsakes softly faded, with their own layers still there.</span>
      </label>
      {error && <div className="error">{error}</div>}
      <button
        type="button"
        className="btn wide"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await api.leaveBank(supabase, bank.id, keep, removeMine);
            onDone();
          } catch (e) {
            setError(errorText(e));
            setBusy(false);
          }
        }}
      >
        Step out
      </button>
      <button
        type="button"
        className="btn ghost wide"
        onClick={async () => {
          await api.setPaused(supabase, bank.id, true);
          onClose();
        }}
      >
        Stay, just pause it instead
      </button>
    </Sheet>
  );
}
