import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ERAS,
  eraInfo,
  FORMATS,
  KIND_LABEL,
  MEMORY_PROMPTS,
  STAMPS,
  api,
  blankDraft,
  editWindow,
  formatInfo,
  type Bank,
  type KeepsakeDraft,
  type KeepsakeFormat,
  type Paper,
} from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { errorText, useSignedUrls } from '../lib/hooks';
import { BankArt, Icon, Stamp } from '../components/Doodle';
import { KeepsakeCard } from '../components/KeepsakeCard';
import { Loading } from '../components/Layout';
import { InkScope } from '../components/InkScope';
import { VoiceRecorder } from '../components/Audio';

interface PendingFile {
  file: Blob;
  ext: string;
  type: string;
  preview: string;
}

export function CreateKeepsake() {
  const { id: bankParam, keepsakeId } = useParams();
  const nav = useNavigate();
  const editing = Boolean(keepsakeId);
  const [bank, setBank] = useState<Bank | null>(null);
  const [draft, setDraft] = useState<KeepsakeDraft | null>(null);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [step, setStep] = useState(editing ? 2 : 1);
  const [photos, setPhotos] = useState<PendingFile[]>([]);
  const [voice, setVoice] = useState<PendingFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prompt] = useState(() => MEMORY_PROMPTS[new Date().getDate() % MEMORY_PROMPTS.length]);
  const urls = useSignedUrls(draft?.photo_paths ?? []);

  useEffect(() => {
    (async () => {
      try {
        if (keepsakeId) {
          const k = await api.getKeepsake(supabase, keepsakeId);
          setBank(await api.getBank(supabase, k.bank_id));
          setCreatedAt(k.created_at);
          const { id: _id, author_id: _a, created_at: _c, updated_at: _u, faded: _f, ...rest } = k;
          void _id; void _a; void _c; void _u; void _f;
          setDraft(rest);
        } else if (bankParam) {
          setBank(await api.getBank(supabase, bankParam));
          setDraft(blankDraft(bankParam));
        }
      } catch (e) {
        setError(errorText(e));
      }
    })();
  }, [bankParam, keepsakeId]);

  if (error && !draft) return <div className="page narrow"><div className="error">{error}</div></div>;
  if (!bank || !draft) return <Loading />;

  const sealed = editing && createdAt ? !editWindow(createdAt).editable : false;
  const set = (patch: Partial<KeepsakeDraft>) => setDraft({ ...draft, ...patch });
  const preview = {
    ...draft,
    id: keepsakeId ?? 'new0',
    faded: false,
    photo_paths: photos.length ? ['local'] : draft.photo_paths,
    title: draft.title || 'Your memory',
  };
  const previewUrls = photos.length ? { local: photos[0].preview } : urls;
  const back = editing ? `/k/${keepsakeId}` : `/b/${bank.id}`;

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      const uploaded = await Promise.all(photos.map((p) => api.uploadMedia(supabase, bank.id, p.file, p.ext, p.type)));
      const voicePath = voice ? await api.uploadMedia(supabase, bank.id, voice.file, voice.ext, voice.type) : draft.voice_path;
      const body: KeepsakeDraft = {
        ...draft,
        title: draft.title.trim() || 'A little moment',
        photo_paths: [...draft.photo_paths, ...uploaded],
        voice_path: voicePath,
      };
      const saved = editing && keepsakeId ? await api.updateKeepsake(supabase, keepsakeId, body) : await api.createKeepsake(supabase, body);
      nav(`/k/${saved.id}`, { replace: true });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  const addPhotos = (files: FileList | null) => {
    if (!files) return;
    const next = Array.from(files)
      .slice(0, 6 - photos.length)
      .map((f) => ({ file: f, ext: f.name.split('.').pop() || 'jpg', type: f.type || 'image/jpeg', preview: URL.createObjectURL(f) }));
    setPhotos([...photos, ...next]);
  };

  return (
    <InkScope ink={bank.ink} className="page narrow stack">
      <div className="row between">
        <Link to={back} className="iconbtn" aria-label="Close">
          <Icon name="close" />
        </Link>
        <span className="mono">{editing ? 'EDITING' : `STEP ${step} OF 3`}</span>
        <span style={{ width: 44 }} />
      </div>
      {!editing && (
        <div className="grid3" aria-hidden>
          {[1, 2, 3].map((s) => (
            <span key={s} style={{ height: 6, borderRadius: 3, border: '2px solid var(--ink)', background: s <= step ? 'var(--ink)' : 'transparent' }} />
          ))}
        </div>
      )}
      <span className="tag" style={{ alignSelf: 'flex-start', padding: '4px 10px 4px 6px' }}>
        <BankArt kind={bank.kind} cover={bank.cover} width={28} height={20} /> {editing ? 'In' : 'Adding to'} {bank.name} · {KIND_LABEL[bank.kind]}
      </span>

      {sealed && <div className="notice">This keepsake is sealed now (5 hours have passed), so it can't be changed. You can still add to its back.</div>}

      {step === 1 && (
        <>
          <span className="hand">what are we keeping today?</span>
          <h1>Pick a format</h1>
          <div className="grid2" role="radiogroup" aria-label="Format">
            {FORMATS.map((f) => (
              <button
                key={f.key}
                type="button"
                role="radio"
                aria-checked={draft.format === f.key}
                className="choice"
                onClick={() => set({ format: f.key as KeepsakeFormat, big_text: formatInfo(f.key).defaultBig })}
              >
                <strong>{f.label}</strong>
                <span className="sub">{f.blurb}</span>
              </button>
            ))}
          </div>
          <div className="field">
            <span className="label">Era</span>
            <div className="row wrap">
              {ERAS.map((e) => (
                <button key={e.key} type="button" className="pill" aria-pressed={draft.era === e.key} onClick={() => set({ era: e.key })}>
                  {e.label}
                </button>
              ))}
            </div>
            <div className="card stack" style={{ alignItems: 'center', gap: 10, background: 'var(--card)', borderStyle: 'dashed', marginTop: 6 }} aria-live="polite">
              <KeepsakeCard
                key={`${draft.era}-${draft.format}`}
                k={{ ...preview, title: draft.title || 'Rainy Sunday film night', kicker: draft.kicker || 'The couch cinema', detail: draft.detail || 'Seat: our couch', note: draft.note || 'you fell asleep before the twist' }}
                urls={previewUrls}
                style={{ transform: 'rotate(-1.5deg)', maxWidth: '100%', animation: 'fade 220ms ease-out' }}
              />
              <span className="small muted" style={{ textAlign: 'center' }}>
                <strong style={{ color: 'var(--ink)' }}>{eraInfo(draft.era).label}:</strong> {eraInfo(draft.era).blurb.split(': ')[1] ?? eraInfo(draft.era).blurb}
              </span>
            </div>
          </div>
          <button type="button" className="btn wide" onClick={() => setStep(2)}>
            Design it
          </button>
        </>
      )}

      {step >= 2 && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0 4px' }}>
          <KeepsakeCard k={preview} urls={previewUrls} style={{ transform: 'rotate(-1.5deg)', maxWidth: '100%' }} />
        </div>
      )}

      {step === 2 && (
        <>
          <span className="hand" style={{ textAlign: 'center' }}>it updates as you type</span>
          <label className="field">
            <span className="label">What was it?</span>
            <input className="input" value={draft.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} placeholder="Rainy Sunday film night" disabled={sealed} />
          </label>
          <div className="grid2">
            <label className="field">
              <span className="label">Big words</span>
              <input className="input" value={draft.big_text} maxLength={24} onChange={(e) => set({ big_text: e.target.value.toUpperCase() })} disabled={sealed} />
            </label>
            <label className="field">
              <span className="label">When</span>
              <input className="input" type="date" value={draft.happened_on} onChange={(e) => set({ happened_on: e.target.value })} disabled={sealed} />
            </label>
          </div>
          <div className="grid2">
            <label className="field">
              <span className="label">Top line</span>
              <input className="input" value={draft.kicker} maxLength={40} onChange={(e) => set({ kicker: e.target.value })} placeholder="The couch cinema presents" disabled={sealed} />
            </label>
            <label className="field">
              <span className="label">Small print</span>
              <input className="input" value={draft.detail} maxLength={40} onChange={(e) => set({ detail: e.target.value })} placeholder="Seat: our couch" disabled={sealed} />
            </label>
          </div>
          {draft.format === 'time_capsule' && (
            <label className="field">
              <span className="label">Keep it sealed until</span>
              <input className="input" type="date" value={draft.opens_on ?? ''} onChange={(e) => set({ opens_on: e.target.value || null })} />
            </label>
          )}
          <div className="field">
            <span className="label">Paper</span>
            <div className="row wrap">
              {(['cream', 'tinted', 'white'] as Paper[]).map((p) => (
                <button key={p} type="button" className="pill" aria-pressed={draft.paper === p} onClick={() => set({ paper: p })}>
                  {p === 'cream' ? 'Cream' : p === 'tinted' ? 'Tinted' : 'Bright white'}
                </button>
              ))}
            </div>
            <span className="small muted">Ink follows {bank.name}, so the whole bank feels like one set.</span>
          </div>
          <div className="field">
            <span className="label">Stamp</span>
            <div className="row wrap">
              <button type="button" className="pill" aria-pressed={!draft.stamp} onClick={() => set({ stamp: null })}>
                None
              </button>
              {STAMPS.map((s) => (
                <button key={s} type="button" aria-label={`${s} stamp`} aria-pressed={draft.stamp === s} onClick={() => set({ stamp: s })} style={{ width: 52, height: 52, borderRadius: 10, border: `2px ${draft.stamp === s ? 'solid' : 'dashed'} var(--ink)`, background: draft.stamp === s ? 'var(--tint)' : 'transparent', cursor: 'pointer', color: 'var(--ink)' }}>
                  <Stamp name={s} size={34} />
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            <span className="label">How well loved?</span>
            <input type="range" min={0} max={100} value={draft.wear} onChange={(e) => set({ wear: Number(e.target.value) })} style={{ accentColor: 'var(--ink)' }} />
            <span className="row between hand" style={{ fontSize: 16 }}>
              <span>crisp and new</span>
              <span>pocket worn</span>
            </span>
          </label>
          <div className="row">
            {!editing && (
              <button type="button" className="btn ghost" onClick={() => setStep(1)}>
                Back
              </button>
            )}
            <button type="button" className="btn" style={{ flex: 1 }} onClick={() => setStep(3)}>
              Add the story
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h1 style={{ fontSize: 28 }}>The back of the ticket</h1>
          <VoiceRecorder onDone={(blob, ext, type) => setVoice({ file: blob, ext, type, preview: '' })} />
          <div className="field">
            <span className="label">Song of this memory</span>
            <div className="grid2">
              <input className="input" aria-label="Song title" placeholder="Song title" value={draft.song_title ?? ''} onChange={(e) => set({ song_title: e.target.value || null })} />
              <input className="input" aria-label="Artist" placeholder="Artist" value={draft.song_artist ?? ''} onChange={(e) => set({ song_artist: e.target.value || null })} />
            </div>
            <input className="input" aria-label="Link to the song (optional)" placeholder="Spotify or Apple Music link (optional)" value={draft.song_url ?? ''} onChange={(e) => set({ song_url: e.target.value || null })} />
            <span className="small muted">We save a link, so it plays in your music app.</span>
          </div>
          <div className="field">
            <span className="label">Photos and videos</span>
            <div className="grid3">
              {photos.map((p, i) => (
                <div key={i} style={{ aspectRatio: '1', border: '2px solid var(--ink)', borderRadius: 8, overflow: 'hidden' }}>
                  {p.type.startsWith('video') ? <video src={p.preview} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={p.preview} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                </div>
              ))}
              {photos.length < 6 && (
                <label style={{ aspectRatio: '1', border: '2px dashed var(--ink)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                  <Icon name="plus" size={26} />
                  <span className="sr-only">Add photos or videos</span>
                  <input type="file" accept="image/*,video/*" multiple onChange={(e) => addPhotos(e.target.files)} className="sr-only" />
                </label>
              )}
            </div>
          </div>
          <label className="field">
            <span className="label">A little prompt: {prompt}</span>
            <textarea className="textarea" value={draft.note} onChange={(e) => set({ note: e.target.value })} placeholder="the rain, the blanket fort, the burnt popcorn" />
          </label>
          {error && <div className="error">{error}</div>}
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setStep(2)}>
              Back
            </button>
            <button type="button" className="btn" style={{ flex: 1 }} onClick={save} disabled={busy || sealed}>
              {busy ? 'Stamping…' : editing ? 'Save changes' : 'Stamp it and save'}
            </button>
          </div>
        </>
      )}
    </InkScope>
  );
}
