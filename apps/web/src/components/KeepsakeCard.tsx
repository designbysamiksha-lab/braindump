import type { CSSProperties } from 'react';
import { eraKicker, isSealedCapsule, isVideoPath, stubDate, type Keepsake } from '@memory-bank/core';
import { Icon, Stamp } from './Doodle';

const PAPER: Record<string, string> = { cream: 'var(--ground)', tinted: 'var(--tint)', white: '#ffffff' };

function wearStyle(wear: number): CSSProperties {
  const w = Math.max(0, Math.min(100, wear)) / 100;
  return {
    filter: `sepia(${Math.round(w * 30)}%)`,
    backgroundImage:
      w > 0.05
        ? `radial-gradient(circle at 20% 30%, rgba(120,90,40,${(w * 0.18).toFixed(2)}) 0 18%, transparent 19%), radial-gradient(circle at 85% 80%, rgba(120,90,40,${(w * 0.14).toFixed(2)}) 0 12%, transparent 13%)`
        : undefined,
  };
}

interface EraLook {
  big: CSSProperties;
  box: CSSProperties;
  stub: 'dashed' | 'dotted' | 'none';
  decor: React.ReactNode;
  align: 'flex-start' | 'center';
}

/** Each era changes letters, frame and a small decoration. */
function eraLook(era: string): EraLook {
  switch (era) {
    case 'concert':
      return {
        big: { fontWeight: 800, fontStyle: 'italic', transform: 'skewX(-10deg)', display: 'inline-block', letterSpacing: -0.5 },
        box: { borderRadius: 10, overflow: 'hidden', paddingTop: 6 },
        stub: 'dashed',
        align: 'flex-start',
        decor: <span aria-hidden style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 7, backgroundImage: 'repeating-linear-gradient(90deg, var(--ink) 0 12px, var(--tint) 12px 24px)' }} />,
      };
    case 'rail':
      return {
        big: { fontFamily: 'var(--mono)', fontWeight: 700, fontSize: 22, letterSpacing: 1 },
        box: { borderRadius: 0, paddingBottom: 10 },
        stub: 'dotted',
        align: 'flex-start',
        decor: (
          <span aria-hidden style={{ position: 'absolute', left: 12, bottom: 4, display: 'flex', gap: 7 }}>
            {Array.from({ length: 7 }, (_, i) => (
              <i key={i} style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--ink)', opacity: i % 3 === 1 ? 1 : 0.35 }} />
            ))}
          </span>
        ),
      };
    case 'modern':
      return { big: { fontWeight: 600, letterSpacing: -0.8 }, box: { borderRadius: 14 }, stub: 'none', align: 'flex-start', decor: null };
    case 'cinema':
    default:
      return {
        big: { fontFamily: "'DM Serif Display', Georgia, serif", fontWeight: 400, letterSpacing: 0.5 },
        box: { borderRadius: 2, outline: '2px solid var(--ink)', outlineOffset: -7 },
        stub: 'dashed',
        align: 'center',
        decor: null,
      };
  }
}

export interface KeepsakeCardProps {
  k: Pick<
    Keepsake,
    'id' | 'format' | 'era' | 'title' | 'kicker' | 'big_text' | 'detail' | 'happened_on' | 'note' | 'paper' | 'wear' | 'stamp' | 'photo_paths' | 'opens_on' | 'faded'
  > &
    Partial<Pick<Keepsake, 'song_title' | 'song_artist'>>;
  urls?: Record<string, string>;
  width?: number;
  style?: CSSProperties;
  /** Which photo of a polaroid stack is on top. */
  photoIndex?: number;
  /** Show video controls (the keepsake page); elsewhere a video is a still with a play mark. */
  playable?: boolean;
}

/** Default size of each format, shared with the back so both faces match. */
export const CARD_WIDTH: Record<string, number> = { polaroid: 180, postcard: 250, boarding_pass: 250, wristband: 270, song: 270, voice: 260, ticket: 270, time_capsule: 270 };

/** Corner shape of each format, so the back matches the front. */
export function cardRadius(format: string): number {
  return format === 'polaroid' ? 0 : format === 'wristband' ? 26 : format === 'voice' ? 12 : format === 'postcard' ? 4 : 6;
}

function Vinyl({ size = 78 }: { size?: number }) {
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} aria-hidden style={{ flexShrink: 0 }}>
      <circle cx="40" cy="40" r="37" fill="var(--ink)" />
      {[30, 24, 18].map((r) => (
        <circle key={r} cx="40" cy="40" r={r} fill="none" stroke="var(--tint)" strokeOpacity={0.35} strokeWidth={1} />
      ))}
      <circle cx="40" cy="40" r="12" fill="var(--tint)" />
      <circle cx="40" cy="40" r="2.5" fill="var(--ink)" />
    </svg>
  );
}

function Reel() {
  return (
    <svg viewBox="0 0 30 30" width={30} height={30} aria-hidden>
      <circle cx="15" cy="15" r="13" fill="var(--ground)" stroke="var(--ink)" strokeWidth={2} />
      <circle cx="15" cy="15" r="4" fill="none" stroke="var(--ink)" strokeWidth={2} />
      {[0, 120, 240].map((a) => (
        <line key={a} x1="15" y1="15" x2={15 + 9 * Math.cos((a * Math.PI) / 180)} y2={15 + 9 * Math.sin((a * Math.PI) / 180)} stroke="var(--ink)" strokeWidth={2} strokeLinecap="round" />
      ))}
    </svg>
  );
}

/** The front of a keepsake, exactly as it appears in a bank (also used for downloads). */
export function KeepsakeCard({ k, urls = {}, width, style, photoIndex = 0, playable = false }: KeepsakeCardProps) {
  const paper = PAPER[k.paper] ?? PAPER.cream;
  const base: CSSProperties = { background: paper, border: '2px solid var(--ink)', color: 'var(--ink)', position: 'relative', ...wearStyle(k.wear) };
  const shown = k.photo_paths.length ? k.photo_paths[((photoIndex % k.photo_paths.length) + k.photo_paths.length) % k.photo_paths.length] : undefined;
  const photo = shown ? urls[shown] : undefined;
  const isVideo = shown ? isVideoPath(shown) : false;
  const date = stubDate(k.happened_on);
  const look = eraLook(k.era);
  const kicker = eraKicker(k.era, (k.kicker || k.title).toUpperCase());
  const stamp = k.stamp ? (
    <span style={{ position: 'absolute', right: 8, bottom: 8 }}>
      <Stamp name={k.stamp} size={32} />
    </span>
  ) : null;

  const wrap = (node: React.ReactNode, w: number) => (
    <div className={`ks${k.faded ? ' faded' : ''}`} style={{ width: width ?? w, ...style }}>
      {node}
    </div>
  );

  if (k.format === 'time_capsule' && isSealedCapsule(k)) {
    return wrap(
      <div style={{ ...base, background: 'var(--ink)', color: 'var(--ground)', borderRadius: 8, padding: 14, display: 'flex', gap: 12, alignItems: 'center' }}>
        <Icon name="mail" size={44} style={{ color: 'var(--ground)', ['--ground' as string]: 'var(--ink)' }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: 1.5 }}>TIME CAPSULE · SEALED</span>
          <span style={{ fontSize: 18, fontWeight: 800 }}>{k.title}</span>
          <span style={{ fontSize: 13 }}>Opens {k.opens_on}</span>
        </div>
      </div>,
      250,
    );
  }

  switch (k.format) {
    case 'polaroid': {
      const many = k.photo_paths.length > 1;
      const frame: CSSProperties = { position: 'absolute', inset: 0, background: paper, border: '2px solid var(--ink)' };
      return wrap(
        <div style={{ position: 'relative', isolation: 'isolate' }}>
          {many && <span aria-hidden style={{ ...frame, transform: 'rotate(4deg) translate(6px, 2px)', zIndex: -1 }} />}
          {k.photo_paths.length > 2 && <span aria-hidden style={{ ...frame, transform: 'rotate(-3.5deg) translate(-5px, 3px)', zIndex: -2 }} />}
          <div style={{ ...base, padding: '8px 8px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ aspectRatio: '1 / 1', border: '2px solid var(--ink)', background: 'var(--tint)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              {photo && isVideo ? (
                <>
                  <video
                    src={playable ? photo : `${photo}#t=0.1`}
                    controls={playable}
                    playsInline
                    preload="metadata"
                    muted={!playable}
                    onClick={(e) => playable && e.stopPropagation()}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: playable ? 'auto' : 'none' }}
                  />
                  {!playable && (
                    <span aria-hidden style={{ position: 'absolute', width: 40, height: 40, borderRadius: '50%', background: 'var(--ground)', border: '2px solid var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="play" size={18} />
                    </span>
                  )}
                </>
              ) : photo ? (
                <img src={photo} alt={k.title} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover' }} crossOrigin="anonymous" />
              ) : (
                <Icon name="photo" size={36} />
              )}
            </div>
            {/* the caption sits under the photo and the frame grows with it, like writing on a real polaroid */}
            <span style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span className="hand" style={{ fontSize: 17, lineHeight: 1.15, minHeight: 20, padding: '0 2px', overflowWrap: 'anywhere', flex: 1 }}>{k.title}</span>
              {many && <span className="mono" style={{ fontSize: 10, flexShrink: 0 }}>{(((photoIndex % k.photo_paths.length) + k.photo_paths.length) % k.photo_paths.length) + 1}/{k.photo_paths.length}</span>}
            </span>
            <span className="tape" />
          </div>
        </div>,
        CARD_WIDTH.polaroid,
      );
    }
    case 'postcard':
      return wrap(
        <div style={{ ...base, borderRadius: 4, padding: 12, display: 'flex', flexDirection: 'column', gap: 4, minHeight: 120, ...look.box }}>
          {look.decor}
          <div className="row between" style={{ alignItems: 'flex-start', gap: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, overflowWrap: 'anywhere' }}>POSTCARD{k.kicker ? ` · ${kicker}` : ''}</span>
            <span aria-hidden style={{ width: 38, height: 42, border: '2px dashed var(--ink)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {k.stamp ? <Stamp name={k.stamp} size={30} /> : null}
            </span>
          </div>
          {k.big_text && <span style={{ fontWeight: 800, letterSpacing: 1.5, ...look.big, fontSize: 15 }}>{k.big_text}</span>}
          <span className="hand" style={{ fontSize: 24, lineHeight: 1.05, overflowWrap: 'anywhere' }}>{k.title}</span>
          <span className="mono muted" style={{ fontSize: 11 }}>{date}</span>
        </div>,
        CARD_WIDTH.postcard,
      );
    case 'song':
      return wrap(
        <div style={{ ...base, borderRadius: 6, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px 12px 12px', minHeight: 104, ...look.box, outline: 'none' }}>
          {look.decor}
          <Vinyl />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0, flex: 1 }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{eraKicker(k.era, 'NOW PLAYING')}</span>
            <span style={{ fontWeight: 800, lineHeight: 1.05, overflowWrap: 'anywhere', ...look.big, fontSize: 20 }}>{k.song_title || 'Song title'}</span>
            {k.song_artist && <span style={{ fontSize: 13, fontWeight: 600 }}>{k.song_artist}</span>}
            <span className="hand" style={{ fontSize: 16, lineHeight: 1.1 }}>{k.title}</span>
          </div>
        </div>,
        CARD_WIDTH.song,
      );
    case 'voice':
      return wrap(
        <div style={{ ...base, borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ background: 'var(--tint)', border: '2px solid var(--ink)', borderRadius: 6, padding: '6px 10px', display: 'flex', flexDirection: 'column', gap: 1 }}>
            <span className="row between" style={{ fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>
              <span>SIDE A</span>
              <span className="mono" style={{ fontWeight: 400 }}>{date}</span>
            </span>
            <span className="hand" style={{ fontSize: 20, lineHeight: 1.1, overflowWrap: 'anywhere' }}>{k.title}</span>
          </div>
          <div style={{ margin: '0 22px', border: '2px solid var(--ink)', borderRadius: 18, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', background: 'var(--card)' }}>
            <Reel />
            <span aria-hidden style={{ flex: 1, height: 12, margin: '0 8px', borderTop: '2px solid var(--ink)', borderBottom: '2px solid var(--ink)', opacity: 0.5 }} />
            <Reel />
          </div>
        </div>,
        CARD_WIDTH.voice,
      );
    case 'boarding_pass':
      return wrap(
        <div style={{ ...base, borderRadius: 6, overflow: 'hidden', ...look.box, paddingTop: 0 }}>
          <div style={{ background: 'var(--ink)', color: 'var(--ground)', padding: '6px 10px', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>BOARDING PASS · {kicker}</div>
          <div style={{ padding: '8px 10px 2px', fontSize: 26, fontWeight: 800 }}>
            <span style={look.big}>{k.big_text || 'HERE → THERE'}</span>
          </div>
          {k.era === 'rail' && look.decor}
          <div className="mono muted" style={{ padding: '0 10px 10px', fontSize: 11 }}>{[date, k.detail].filter(Boolean).join(' · ').toUpperCase()}</div>
          {stamp}
        </div>,
        CARD_WIDTH.boarding_pass,
      );
    case 'wristband':
      return wrap(
        <div style={{ ...base, borderRadius: 26, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', minHeight: 54 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--ink)', flexShrink: 0 }} />
          <span style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontWeight: 800, lineHeight: 1, ...look.big, fontSize: 16 }}>{k.big_text || 'ALL ACCESS'}</span>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2 }}>{kicker} · {date}</span>
          </span>
        </div>,
        270,
      );
    case 'time_capsule':
    case 'ticket':
    default:
      return wrap(
        <div style={{ ...base, borderRadius: 6, display: 'flex', minHeight: 104, ...look.box }}>
          {look.decor}
          <div style={{ flex: 1, minWidth: 0, padding: '10px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', alignItems: look.align, textAlign: look.align === 'center' ? 'center' : 'left', gap: 2 }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>{kicker}</span>
            <span style={{ fontSize: 28, fontWeight: 800, lineHeight: 1, ...look.big }}>{k.big_text || 'ADMIT ONE'}</span>
            <span className="mono muted" style={{ fontSize: 11 }}>{[date, k.detail].filter(Boolean).join(' · ').toUpperCase()}</span>
          </div>
          {look.stub !== 'none' && (
            <div style={{ width: 40, borderLeft: `2px ${look.stub} var(--ink)`, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              <span className="mono" style={{ fontSize: 10, transform: 'rotate(-90deg)', whiteSpace: 'nowrap' }}>No. {k.id.slice(0, 4).toUpperCase()}</span>
            </div>
          )}
          {stamp}
        </div>,
        270,
      );
  }
}
