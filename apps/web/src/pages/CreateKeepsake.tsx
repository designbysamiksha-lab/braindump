import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ERAS,
  eraInfo,
  FORMATS,
  KIND_LABEL,
  MEMORY_PROMPTS,
  POLAROID_MAX_PHOTOS,
  QUOTE_MAX,
  STAMPS,
  api,
  blankDraft,
  editWindow,
  formatFields,
  formatInfo,
  isVideoPath,
  type Bank,
  type KeepsakeDraft,
  type KeepsakeFormat,
  type Paper,
} from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { errorText, useSignedUrls } from '../lib/hooks';
import { BankArt, Icon, Stamp } from '../components/Doodle';
import { FlipCard } from '../components/Flip';
import { Loading } from '../components/Layout';
import { InkScope } from '../components/InkScope';
import { AudioButton, VoiceRecorder } from '../components/Audio';

interface PendingFile {
  file: Blob;
  ext: string;
  type: string;
  preview: string;
}

const isVideoFile = (f: PendingFile) => f.type.startsWith('video');

export function CreateKeepsake() {
  const { id: bankParam, keepsakeId } = useParams();
  const nav = useNavigate();
  const editing = Boolean(keepsakeId);
  const [bank, setBank] = useState<Bank | null>(null);
  const [draft, setDraft] = useState<KeepsakeDraft | null>(null);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [step, setStep] = useState(editing ? 2 : 1);
  const [media, setMedia] = useState<PendingFile[]>([]);
  const [voice, setVoice] = useState<PendingFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prompt] = useState(() => MEMORY_PROMPTS[new Date().getDate() % MEMORY_PROMPTS.length]);
  const urls = useSignedUrls([...(draft?.photo_paths ?? []), ...(draft?.voice_path ? [draft.voice_path] : [])]);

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
  const fields = formatFields(draft.format);
  const set = (patch: Partial<KeepsakeDraft>) => setDraft({ ...draft, ...patch });
  const localKeys = media.map((_, i) => `local${i}`);
  const previewUrls: Record<string, string> = { ...urls, ...Object.fromEntries(media.map((m, i) => [localKeys[i], m.preview])) };
  const pendingVideoKeys = media.map((m, i) => (isVideoFile(m) ? `${localKeys[i]}.mp4` : localKeys[i]));
  pendingVideoKeys.forEach((key, i) => (previewUrls[key] = media[i].preview));
  const preview = {
    ...draft,
    id: keepsakeId ?? 'new0',
    faded: false,
    photo_paths: fields.media ? [...draft.photo_paths, ...pendingVideoKeys] : draft.photo_paths,
    title: draft.title || (draft.format === 'song' ? 'the drive home' : draft.format === 'voice' ? 'hi future me' : 'Your memory'),
  };
  const back = editing ? `/k/${keepsakeId}` : `/b/${bank.id}`;
  const totalMedia = draft.photo_paths.length + media.length;
  const hasVideo = draft.photo_paths.some(isVideoPath) || media.some(isVideoFile);
  const missing =
    draft.format === 'song' && !draft.song_title?.trim()
      ? 'Add the song title first.'
      : draft.format === 'voice' && !voice && !draft.voice_path
        ? 'Record your voice note first.'
        : null;

  const save = async () => {
    if (missing) return setError(missing);
    setBusy(true);
    setError(null);
    try {
      const uploaded = fields.media ? await Promise.all(media.map((p) => api.uploadMedia(supabase, bank.id, p.file, p.ext, p.type))) : [];
      const voicePath = fields.voice && voice ? await api.uploadMedia(supabase, bank.id, voice.file, voice.ext, voice.type) : draft.voice_path;
      const fresh = !editing;
      const body: KeepsakeDraft = {
        ...draft,
        title: draft.title.trim() || 'A little moment',
        note: draft.note.trim().slice(0, QUOTE_MAX),
        photo_paths: fresh && !fields.media ? [] : [...draft.photo_paths, ...uploaded],
        voice_path: fresh && !fields.voice ? null : voicePath,
        song_title: fresh && !fields.song ? null : draft.song_title?.trim() || null,
        song_artist: fresh && !fields.song ? null : draft.song_artist?.trim() || null,
        song_url: fresh && !fields.song ? null : draft.song_url?.trim() || null,
        stamp: fields.stamp ? draft.stamp : null,
      };
      const saved = editing && keepsakeId ? await api.updateKeepsake(supabase, keepsakeId, body) : await api.createKeepsake(supabase, body);
      nav(`/k/${saved.id}`, { replace: true });
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  const addMedia = (files: FileList | null) => {
    if (!files?.length) return;
    const picked = Array.from(files).map((f) => ({ file: f, ext: f.name.split('.').pop() || 'jpg', type: f.type || 'image/jpeg', preview: URL.createObjectURL(f) }));
    const video = picked.find(isVideoFile);
    if (video) {
      // a polaroid holds one video on its own
      setMedia([video]);
      set({ photo_paths: [] });
      return;
    }
    if (hasVideo) {
      setMedia(picked.slice(0, POLAROID_MAX_PHOTOS));
      set({ photo_paths: [] });
      return;
    }
    setMedia([...media, ...picked].slice(0, Math.max(0, POLAROID_MAX_PHOTOS - draft.photo_paths.length)));
  };

  const Thumb = ({ src, video, onRemove, label }: { src?: string; video: boolean; onRemove: () => void; label: string }) => (
    <div style={{ aspectRatio: '1', border: '2px solid var(--ink)', borderRadius: 8, overflow: 'hidden', position: 'relative', background: 'var(--tint)' }}>
      {src && (video ? <video src={src} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />)}
      {!sealed && (
        <button type="button" className="iconbtn" aria-label={`Remove ${label}`} onClick={onRemove} style={{ position: 'absolute', top: 4, right: 4, width: 30, height: 30, background: 'var(--ground)', border: '2px solid var(--ink)', borderRadius: '50%' }}>
          <Icon name="close" size={14} />
        </button>
      )}
    </div>
  );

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

      {sealed && <div className="notice">This keepsake is sealed now (5 hours have passed), so it can't be changed. Friends can still add a line from its page.</div>}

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
              <FlipCard
                key={`${draft.era}-${draft.format}`}
                flipped={false}
                k={{
                  ...preview,
                  title: draft.title || (draft.format === 'song' ? 'the drive home' : draft.format === 'voice' ? 'hi future me' : 'Rainy Sunday film night'),
                  kicker: draft.kicker || 'The couch cinema',
                  detail: draft.detail || 'Seat: our couch',
                  song_title: draft.song_title || 'Golden Hour',
                  song_artist: draft.song_artist || 'JVKE',
                }}
                urls={previewUrls}
                style={{ transform: 'rotate(-1.5deg)', animation: 'fade 220ms ease-out' }}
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
        <div className="stack" style={{ alignItems: 'center', gap: 6, padding: '6px 0 4px' }}>
          <FlipCard k={preview} urls={previewUrls} flipped={step === 3} author="you" style={{ transform: 'rotate(-1.5deg)' }} />
          <span className="hand" style={{ fontSize: 16 }}>{step === 3 ? 'this is the back' : 'it updates as you type'}</span>
        </div>
      )}

      {step === 2 && (
        <>
          {fields.song && (
            <div className="field">
              <span className="label">The song</span>
              <div className="grid2">
                <input className="input" aria-label="Song title" placeholder="Song title" value={draft.song_title ?? ''} maxLength={80} onChange={(e) => set({ song_title: e.target.value || null })} disabled={sealed} />
                <input className="input" aria-label="Artist" placeholder="Artist" value={draft.song_artist ?? ''} maxLength={80} onChange={(e) => set({ song_artist: e.target.value || null })} disabled={sealed} />
              </div>
              <input className="input" aria-label="Link to the song (optional)" placeholder="Spotify or Apple Music link (optional)" value={draft.song_url ?? ''} onChange={(e) => set({ song_url: e.target.value || null })} disabled={sealed} />
              <span className="small muted">We save a link, so it plays in your music app.</span>
            </div>
          )}
          {fields.voice && (
            <div className="field">
              <span className="label">Your voice note</span>
              {draft.voice_path && !voice && (
                <div className="row">
                  <AudioButton src={urls[draft.voice_path]} seed={keepsakeId} />
                  <span className="small muted">Record again to replace it</span>
                </div>
              )}
              {!sealed && <VoiceRecorder onDone={(blob, ext, type) => setVoice({ file: blob, ext, type, preview: '' })} />}
              {voice && <span className="small" style={{ fontWeight: 700 }}>Got it! Recorded and ready to save.</span>}
            </div>
          )}
          {fields.media && (
            <div className="field">
              <span className="label">Photos or a video</span>
              <div className="grid3">
                {draft.photo_paths.map((p) => (
                  <Thumb key={p} src={urls[p]} video={isVideoPath(p)} label="this one" onRemove={() => set({ photo_paths: draft.photo_paths.filter((x) => x !== p) })} />
                ))}
                {media.map((m, i) => (
                  <Thumb key={m.preview} src={m.preview} video={isVideoFile(m)} label="this one" onRemove={() => setMedia(media.filter((_, j) => j !== i))} />
                ))}
                {!sealed && !hasVideo && totalMedia < POLAROID_MAX_PHOTOS && (
                  <label style={{ aspectRatio: '1', border: '2px dashed var(--ink)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
                    <Icon name="plus" size={26} />
                    <span className="sr-only">Add photos or a video</span>
                    <input type="file" accept="image/*,video/*" multiple onChange={(e) => { addMedia(e.target.files); e.target.value = ''; }} className="sr-only" />
                  </label>
                )}
              </div>
              <span className="small muted">Up to {POLAROID_MAX_PHOTOS} photos in a little stack, or one video.</span>
            </div>
          )}
          <label className="field">
            <span className="label">{draft.format === 'polaroid' ? 'Caption' : draft.format === 'song' ? 'What moment is it the song of?' : draft.format === 'voice' ? 'Label on the tape' : 'What was it?'}</span>
            <input className="input" value={draft.title} maxLength={80} onChange={(e) => set({ title: e.target.value })} placeholder={draft.format === 'song' ? 'the drive home' : draft.format === 'voice' ? 'hi future me' : 'Rainy Sunday film night'} disabled={sealed} />
          </label>
          <div className="grid2">
            {fields.bigText && (
              <label className="field">
                <span className="label">Big words</span>
                <input className="input" value={draft.big_text} maxLength={24} onChange={(e) => set({ big_text: e.target.value.toUpperCase() })} disabled={sealed} />
              </label>
            )}
            <label className="field">
              <span className="label">When</span>
              <input className="input" type="date" value={draft.happened_on} onChange={(e) => set({ happened_on: e.target.value })} disabled={sealed} />
            </label>
          </div>
          {(fields.kicker || fields.detail) && (
            <div className="grid2">
              {fields.kicker && (
                <label className="field">
                  <span className="label">Top line</span>
                  <input className="input" value={draft.kicker} maxLength={40} onChange={(e) => set({ kicker: e.target.value })} placeholder={draft.format === 'postcard' ? 'from Lisbon' : 'The couch cinema presents'} disabled={sealed} />
                </label>
              )}
              {fields.detail && (
                <label className="field">
                  <span className="label">Small print</span>
                  <input className="input" value={draft.detail} maxLength={40} onChange={(e) => set({ detail: e.target.value })} placeholder="Seat: our couch" disabled={sealed} />
                </label>
              )}
            </div>
          )}
          {draft.format === 'time_capsule' && (
            <label className="field">
              <span className="label">Keep it sealed until</span>
              <input className="input" type="date" value={draft.opens_on ?? ''} onChange={(e) => set({ opens_on: e.target.value || null })} disabled={sealed} />
            </label>
          )}
          <div className="field">
            <span className="label">Paper</span>
            <div className="row wrap">
              {(['cream', 'tinted', 'white'] as Paper[]).map((p) => (
                <button key={p} type="button" className="pill" aria-pressed={draft.paper === p} onClick={() => set({ paper: p })} disabled={sealed}>
                  {p === 'cream' ? 'Cream' : p === 'tinted' ? 'Tinted' : 'Bright white'}
                </button>
              ))}
            </div>
            <span className="small muted">Ink follows {bank.name}, so the whole bank feels like one set.</span>
          </div>
          {fields.stamp && (
            <div className="field">
              <span className="label">Stamp</span>
              <div className="row wrap">
                <button type="button" className="pill" aria-pressed={!draft.stamp} onClick={() => set({ stamp: null })} disabled={sealed}>
                  None
                </button>
                {STAMPS.map((s) => (
                  <button key={s} type="button" aria-label={`${s} stamp`} aria-pressed={draft.stamp === s} disabled={sealed} onClick={() => set({ stamp: s })} style={{ width: 52, height: 52, borderRadius: 10, border: `2px ${draft.stamp === s ? 'solid' : 'dashed'} var(--ink)`, background: draft.stamp === s ? 'var(--tint)' : 'transparent', cursor: 'pointer', color: 'var(--ink)' }}>
                    <Stamp name={s} size={34} />
                  </button>
                ))}
              </div>
            </div>
          )}
          <label className="field">
            <span className="label">How well loved?</span>
            <input type="range" min={0} max={100} value={draft.wear} onChange={(e) => set({ wear: Number(e.target.value) })} style={{ accentColor: 'var(--ink)' }} disabled={sealed} />
            <span className="row between hand" style={{ fontSize: 16 }}>
              <span>crisp and new</span>
              <span>pocket worn</span>
            </span>
          </label>
          {error && <div className="error">{error}</div>}
          <div className="row">
            {!editing && (
              <button type="button" className="btn ghost" onClick={() => setStep(1)}>
                Back
              </button>
            )}
            <button
              type="button"
              className="btn"
              style={{ flex: 1 }}
              onClick={() => {
                if (missing) return setError(missing);
                setError(null);
                setStep(3);
              }}
            >
              Turn it over
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h1 style={{ fontSize: 28 }}>Write on the back</h1>
          <label className="field">
            <span className="label">A quote, a line, an inside joke (optional)</span>
            <textarea
              className="textarea"
              value={draft.note}
              maxLength={QUOTE_MAX}
              onChange={(e) => set({ note: e.target.value })}
              placeholder={prompt}
              disabled={sealed}
            />
            <span className="small muted" style={{ textAlign: 'right' }}>{draft.note.length}/{QUOTE_MAX}</span>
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
