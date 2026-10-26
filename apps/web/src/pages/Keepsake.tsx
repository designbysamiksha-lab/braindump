import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { STAMPS, api, backPhotos, editWindow, isSealedCapsule, songSearchUrl, timeAgo, type Layer } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { errorText, useLoad, useSignedUrls } from '../lib/hooks';
import { Icon, Stamp } from '../components/Doodle';
import { KeepsakeCard } from '../components/KeepsakeCard';
import { BackLink, Loading, Sheet } from '../components/Layout';
import { InkScope, NameTag } from '../components/InkScope';
import { AudioButton, VoiceRecorder } from '../components/Audio';

export function KeepsakePage() {
  const { keepsakeId = '' } = useParams();
  const { userId } = useAuth();
  const nav = useNavigate();
  const [sheet, setSheet] = useState<'add' | 'remove' | null>(null);
  const { data, loading, error, reload } = useLoad(async () => {
    const k = await api.getKeepsake(supabase, keepsakeId);
    const [bank, layers, members] = await Promise.all([
      api.getBank(supabase, k.bank_id),
      api.listLayers(supabase, keepsakeId),
      api.listMembers(supabase, k.bank_id),
    ]);
    return { k, bank, layers, members };
  }, [keepsakeId]);
  const urls = useSignedUrls(data ? api.mediaPathsOf(data.k, data.layers) : []);

  if (loading && !data) return <Loading />;
  if (error || !data) return <div className="page narrow"><BackLink to="/" label="Shelf" /><div className="error">{error}</div></div>;

  const { k, bank, layers, members } = data;
  const names = Object.fromEntries(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Someone']));
  const me = members.find((m) => m.user_id === userId);
  const canAdd = me?.status === 'active';
  const mine = k.author_id === userId;
  const win = editWindow(k.created_at);
  const sealedCapsule = isSealedCapsule(k);

  return (
    <InkScope ink={bank.ink} className="page narrow stack">
      <BackLink to={`/b/${bank.id}`} label={bank.name} />
      <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0' }}>
        <KeepsakeCard k={k} urls={urls} width={Math.min(340, window.innerWidth - 40)} style={{ transform: 'rotate(-1.5deg)' }} />
      </div>
      <div className="stack" style={{ gap: 4 }}>
        <h1 style={{ fontSize: 28 }}>{k.title}</h1>
        <span className="small muted">
          {k.faded ? 'The person who made this stepped out, so only the back is left' : `Made by ${mine ? 'you' : names[k.author_id ?? ''] ?? 'someone'} · ${timeAgo(k.created_at)}`}
        </span>
      </div>

      {sealedCapsule ? (
        <div className="notice">This time capsule stays sealed until {k.opens_on}. Come back then!</div>
      ) : (
        <section className="card stack" aria-label="The back of the ticket">
          {k.song_title && (
            <div className="row">
              <Icon name="disc" size={44} />
              <span className="stack" style={{ gap: 2, flex: 1 }}>
                <span className="eyebrow">The song of this memory</span>
                <strong>
                  {k.song_title}
                  {k.song_artist ? ` · ${k.song_artist}` : ''}
                </strong>
              </span>
              <a className="iconbtn" style={{ border: '2px solid var(--ink)', borderRadius: '50%' }} href={k.song_url || songSearchUrl(k.song_title, k.song_artist)} target="_blank" rel="noreferrer" aria-label="Play it in your music app">
                <Icon name="play" size={16} />
              </a>
            </div>
          )}
          {k.voice_path && (
            <div className="row">
              {k.author_id && <NameTag name={names[k.author_id] ?? 'Someone'} />}
              <AudioButton src={urls[k.voice_path]} seed={k.id} />
            </div>
          )}
          {backPhotos(k).length > 0 && (
            <div className="grid3">
              {backPhotos(k).map((p) => (
                <Media key={p} path={p} url={urls[p]} />
              ))}
            </div>
          )}
          {k.note && <p className="hand" style={{ margin: 0, fontSize: 21 }}>{k.note}</p>}
          {layers.map((l) => (
            <LayerRow key={l.id} layer={l} name={names[l.author_id ?? ''] ?? 'Someone'} url={l.media_path ? urls[l.media_path] : undefined} />
          ))}
          {!k.song_title && !k.voice_path && !k.note && !backPhotos(k).length && !layers.length && <span className="hand muted">the back is blank… add the first line</span>}
        </section>
      )}

      {mine && !k.faded && (
        <div className="card stack" style={{ background: win.editable ? 'var(--tint)' : 'var(--card)' }}>
          <div className="row">
            <Icon name="clock" size={22} />
            <strong>{win.label}</strong>
          </div>
          <div className="progress">
            <div style={{ width: `${win.editable ? Math.round(win.fractionLeft * 100) : 100}%` }} />
          </div>
          <span className="small muted">
            {win.editable
              ? 'Fix a typo or swap a photo for 5 hours after you make it. After that it is sealed, so everyone remembers the same thing.'
              : 'The 5 hour edit window has passed, so it stays as it was. You can still add to the back, move it or remove it.'}
          </span>
        </div>
      )}

      <div className="stack" style={{ gap: 0 }}>
        {canAdd && !sealedCapsule && (
          <button type="button" className="listrow" onClick={() => setSheet('add')}>
            <Icon name="note" /> <strong style={{ flex: 1 }}>Add your side</strong> <span className="small muted">always open</span>
          </button>
        )}
        {mine && win.editable && !k.faded && (
          <Link to={`/k/${k.id}/edit`} className="listrow">
            <Icon name="pen" /> <strong style={{ flex: 1 }}>Edit it</strong> <span className="small muted">words, photos, voice</span>
          </Link>
        )}
        <button type="button" className="listrow" onClick={() => setSheet('remove')}>
          <Icon name={mine ? 'trash' : 'hide'} /> <strong style={{ flex: 1 }}>{mine ? 'Remove it' : 'Hide from my side'}</strong>
          <span className="small muted">{mine ? 'from my side or for everyone' : 'nobody else is told'}</span>
        </button>
      </div>

      {sheet === 'add' && <AddLayerSheet bankId={bank.id} keepsakeId={k.id} onClose={() => setSheet(null)} onAdded={() => { setSheet(null); reload(); }} />}
      {sheet === 'remove' && (
        <Sheet label="Remove" onClose={() => setSheet(null)}>
          <h2 style={{ fontSize: 22 }}>{mine ? 'Remove this keepsake?' : 'Hide it from your side?'}</h2>
          <button
            type="button"
            className="btn ghost wide"
            onClick={async () => {
              await api.hideKeepsake(supabase, k.id);
              nav(`/b/${bank.id}`, { replace: true });
            }}
          >
            Hide from my side only
          </button>
          {mine && (
            <button
              type="button"
              className="btn wide"
              onClick={async () => {
                const r = await api.removeMyKeepsake(supabase, k.id);
                nav(r === 'deleted' ? `/b/${bank.id}` : `/k/${k.id}`, { replace: true });
                if (r === 'faded') reload();
              }}
            >
              Remove it for everyone
            </button>
          )}
          <span className="small muted">
            {mine ? 'If others added to the back, they keep a faded copy with their own layers.' : 'Everyone else still sees it. You can find it again in Me.'}
          </span>
        </Sheet>
      )}
    </InkScope>
  );
}

function Media({ path, url }: { path: string; url?: string }) {
  const isVideo = /\.(mp4|mov|webm|m4v)$/i.test(path);
  return (
    <div style={{ aspectRatio: '1', border: '2px solid var(--ink)', borderRadius: 8, overflow: 'hidden', background: 'var(--tint)' }}>
      {url && (isVideo ? <video src={url} controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />)}
    </div>
  );
}

function LayerRow({ layer, name, url }: { layer: Layer; name: string; url?: string }) {
  return (
    <div className="stack" style={{ gap: 6, borderTop: '2px dashed var(--ink)', paddingTop: 12 }}>
      <div className="row between">
        <NameTag name={name} filled />
        <span className="small muted">{timeAgo(layer.created_at)}</span>
      </div>
      {layer.kind === 'note' && <p className="hand" style={{ margin: 0, fontSize: 20 }}>{layer.body}</p>}
      {layer.kind === 'voice' && <AudioButton src={url} seed={layer.id} />}
      {layer.kind === 'photo' && layer.media_path && <div style={{ maxWidth: 220 }}><Media path={layer.media_path} url={url} /></div>}
      {layer.kind === 'stamp' && <Stamp name={layer.body} size={44} />}
    </div>
  );
}

function AddLayerSheet({ bankId, keepsakeId, onClose, onAdded }: { bankId: string; keepsakeId: string; onClose: () => void; onAdded: () => void }) {
  const [note, setNote] = useState('');
  const [voice, setVoice] = useState<{ blob: Blob; ext: string; type: string } | null>(null);
  const [photo, setPhoto] = useState<File | null>(null);
  const [stamp, setStamp] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      if (note.trim()) await api.addLayer(supabase, keepsakeId, 'note', note.trim());
      if (voice) await api.addLayer(supabase, keepsakeId, 'voice', '', await api.uploadMedia(supabase, bankId, voice.blob, voice.ext, voice.type));
      if (photo) await api.addLayer(supabase, keepsakeId, 'photo', '', await api.uploadMedia(supabase, bankId, photo, photo.name.split('.').pop() || 'jpg', photo.type || 'image/jpeg'));
      if (stamp) await api.addLayer(supabase, keepsakeId, 'stamp', stamp);
      onAdded();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Sheet label="Add your side" onClose={onClose}>
      <h2 style={{ fontSize: 22 }}>Add your side</h2>
      <textarea className="textarea" placeholder="what you remember about it…" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Your note" />
      <VoiceRecorder onDone={(blob, ext, type) => setVoice({ blob, ext, type })} />
      <label className="btn dashed">
        <Icon name="photo" /> {photo ? photo.name : 'Add a photo or video'}
        <input type="file" accept="image/*,video/*" className="sr-only" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
      </label>
      <div className="row wrap" aria-label="Stamp">
        {STAMPS.map((s) => (
          <button key={s} type="button" aria-label={`${s} stamp`} aria-pressed={stamp === s} onClick={() => setStamp(stamp === s ? null : s)} style={{ width: 52, height: 52, borderRadius: 10, border: `2px ${stamp === s ? 'solid' : 'dashed'} var(--ink)`, background: stamp === s ? 'var(--tint)' : 'transparent', cursor: 'pointer', color: 'var(--ink)' }}>
            <Stamp name={s} size={34} />
          </button>
        ))}
      </div>
      {error && <div className="error">{error}</div>}
      <button type="button" className="btn wide" disabled={busy || (!note.trim() && !voice && !photo && !stamp)} onClick={save}>
        {busy ? 'Adding…' : 'Add to the back'}
      </button>
    </Sheet>
  );
}
