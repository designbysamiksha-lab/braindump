import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QUOTE_MAX, api, editWindow, isSealedCapsule, legacyPhotos, songSearchUrl, timeAgo, type Keepsake, type Layer } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';
import { errorText, useLoad, useSignedUrls } from '../lib/hooks';
import { Icon, Stamp } from '../components/Doodle';
import { FlipCard } from '../components/Flip';
import { BackLink, Loading, Sheet } from '../components/Layout';
import { InkScope, NameTag } from '../components/InkScope';
import { AudioButton } from '../components/Audio';

export function KeepsakePage() {
  const { keepsakeId = '' } = useParams();
  const { userId } = useAuth();
  const nav = useNavigate();
  const [sheet, setSheet] = useState<'add' | 'remove' | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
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
      <div className="stack" style={{ alignItems: 'center', gap: 8, padding: '8px 0' }}>
        <div
          role="button"
          tabIndex={0}
          aria-label={flipped ? 'Turn it back to the front' : 'Turn it over to read the back'}
          aria-pressed={flipped}
          onClick={() => setFlipped(!flipped)}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setFlipped(!flipped))}
          style={{ cursor: 'pointer', maxWidth: '100%' }}
        >
          <FlipCard
            k={k}
            urls={urls}
            flipped={flipped}
            playable
            photoIndex={photoIndex}
            author={k.author_id ? (mine ? 'you' : names[k.author_id]) : undefined}
            width={k.format === 'polaroid' ? 260 : Math.min(340, window.innerWidth - 40)}
            style={{ transform: 'rotate(-1.5deg)' }}
          />
        </div>
        <div className="row" style={{ gap: 8 }}>
          {k.format === 'polaroid' && k.photo_paths.length > 1 && !flipped && (
            <button type="button" className="iconbtn" aria-label="Previous photo" onClick={() => setPhotoIndex(photoIndex - 1)} style={{ border: '2px solid var(--ink)', borderRadius: '50%' }}>
              <Icon name="back" size={18} />
            </button>
          )}
          <button type="button" className="pill" onClick={() => setFlipped(!flipped)}>
            {flipped ? 'Turn to the front' : 'Turn it over'}
          </button>
          {k.format === 'polaroid' && k.photo_paths.length > 1 && !flipped && (
            <button type="button" className="iconbtn" aria-label="Next photo" onClick={() => setPhotoIndex(photoIndex + 1)} style={{ border: '2px solid var(--ink)', borderRadius: '50%' }}>
              <Icon name="forward" size={18} />
            </button>
          )}
        </div>
      </div>
      <div className="stack" style={{ gap: 4 }}>
        <h1 style={{ fontSize: 28 }}>{k.format === 'song' && k.song_title ? k.song_title : k.title}</h1>
        <span className="small muted">
          {k.faded ? 'The person who made this stepped out, so only the notes are left' : `Made by ${mine ? 'you' : names[k.author_id ?? ''] ?? 'someone'} · ${timeAgo(k.created_at)}`}
        </span>
      </div>

      {sealedCapsule ? (
        <div className="notice">This time capsule stays sealed until {k.opens_on}. Come back then!</div>
      ) : (
        <>
          {k.format === 'song' && k.song_title && <SongRow k={k} />}
          {k.format === 'voice' && k.voice_path && (
            <div className="card row">
              <AudioButton src={urls[k.voice_path]} seed={k.id} label="Play the tape" />
              <span className="hand" style={{ fontSize: 18 }}>press play</span>
            </div>
          )}
          <Legacy k={k} urls={urls} names={names} />
          <section className="card stack" aria-label="Lines from friends">
            <span className="eyebrow">Lines from friends</span>
            {layers.map((l) => (
              <LayerRow key={l.id} layer={l} name={names[l.author_id ?? ''] ?? 'Someone'} url={l.media_path ? urls[l.media_path] : undefined} />
            ))}
            {!layers.length && <span className="hand muted">no lines yet… add the first one</span>}
          </section>
        </>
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
              ? 'Fix a typo or change the quote for 5 hours after you make it. After that it is sealed, so everyone remembers the same thing.'
              : 'The 5 hour edit window has passed, so it stays as it was. Friends can still add lines, and you can move or remove it.'}
          </span>
        </div>
      )}

      <div className="stack" style={{ gap: 0 }}>
        {canAdd && !sealedCapsule && (
          <button type="button" className="listrow" onClick={() => setSheet('add')}>
            <Icon name="note" /> <strong style={{ flex: 1 }}>Add a line</strong> <span className="small muted">always open</span>
          </button>
        )}
        {mine && win.editable && !k.faded && (
          <Link to={`/k/${k.id}/edit`} className="listrow">
            <Icon name="pen" /> <strong style={{ flex: 1 }}>Edit it</strong> <span className="small muted">front and back</span>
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
            {mine ? 'If friends added lines, they keep a faded copy with their lines.' : 'Everyone else still sees it. You can find it again in Me.'}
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

function SongRow({ k }: { k: Keepsake }) {
  return (
    <div className="card row">
      <Icon name="disc" size={44} />
      <span className="stack" style={{ gap: 2, flex: 1 }}>
        <span className="eyebrow">{k.format === 'song' ? 'Play it' : 'The song of this memory'}</span>
        <strong>
          {k.song_title}
          {k.song_artist ? ` · ${k.song_artist}` : ''}
        </strong>
      </span>
      <a className="iconbtn" style={{ border: '2px solid var(--ink)', borderRadius: '50%' }} href={k.song_url || songSearchUrl(k.song_title ?? '', k.song_artist)} target="_blank" rel="noreferrer" aria-label="Play it in your music app">
        <Icon name="play" size={16} />
      </a>
    </div>
  );
}

/** Keepsakes made before songs, voice notes and photos got their own formats still show what they held. */
function Legacy({ k, urls, names }: { k: Keepsake; urls: Record<string, string>; names: Record<string, string> }) {
  const photos = legacyPhotos(k);
  const song = k.format !== 'song' && k.song_title;
  const voice = k.format !== 'voice' && k.voice_path;
  if (!photos.length && !song && !voice) return null;
  return (
    <section className="stack" aria-label="Also kept with this" style={{ gap: 10 }}>
      <span className="eyebrow">Also kept with this</span>
      {song && <SongRow k={k} />}
      {voice && (
        <div className="row">
          {k.author_id && <NameTag name={names[k.author_id] ?? 'Someone'} />}
          <AudioButton src={urls[voice]} seed={k.id} />
        </div>
      )}
      {photos.length > 0 && (
        <div className="grid3">
          {photos.map((p) => (
            <Media key={p} path={p} url={urls[p]} />
          ))}
        </div>
      )}
    </section>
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

function AddLayerSheet({ keepsakeId, onClose, onAdded }: { bankId: string; keepsakeId: string; onClose: () => void; onAdded: () => void }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.addLayer(supabase, keepsakeId, 'note', note.trim().slice(0, QUOTE_MAX));
      onAdded();
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  return (
    <Sheet label="Add a line" onClose={onClose}>
      <h2 style={{ fontSize: 22 }}>Add a line</h2>
      <span className="small muted">What do you remember about it? Everyone in the bank will see it under the keepsake.</span>
      <textarea className="textarea" placeholder="the popcorn was burnt and it was perfect" value={note} maxLength={QUOTE_MAX} onChange={(e) => setNote(e.target.value)} aria-label="Your line" />
      {error && <div className="error">{error}</div>}
      <button type="button" className="btn wide" disabled={busy || !note.trim()} onClick={save}>
        {busy ? 'Adding…' : 'Add my line'}
      </button>
    </Sheet>
  );
}
