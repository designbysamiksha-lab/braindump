import type { CSSProperties } from 'react';
import { isSealedCapsule, stubDate, type Keepsake } from '@memory-bank/core';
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

export interface KeepsakeCardProps {
  k: Pick<
    Keepsake,
    'id' | 'format' | 'title' | 'kicker' | 'big_text' | 'detail' | 'happened_on' | 'note' | 'paper' | 'wear' | 'stamp' | 'photo_paths' | 'opens_on' | 'faded'
  >;
  urls?: Record<string, string>;
  width?: number;
  style?: CSSProperties;
}

/** The front of a keepsake, exactly as it appears in a bank (also used for downloads). */
export function KeepsakeCard({ k, urls = {}, width, style }: KeepsakeCardProps) {
  const paper = PAPER[k.paper] ?? PAPER.cream;
  const base: CSSProperties = { background: paper, border: '2px solid var(--ink)', color: 'var(--ink)', position: 'relative', ...wearStyle(k.wear) };
  const photo = k.photo_paths[0] ? urls[k.photo_paths[0]] : undefined;
  const date = stubDate(k.happened_on);
  const kicker = (k.kicker || k.title).toUpperCase();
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
    case 'polaroid':
      return wrap(
        <div style={{ ...base, padding: '8px 8px 36px' }}>
          <div style={{ aspectRatio: '1 / 1', border: '2px solid var(--ink)', background: 'var(--tint)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {photo ? <img src={photo} alt={k.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} crossOrigin="anonymous" /> : <Icon name="photo" size={36} />}
          </div>
          <span className="hand" style={{ position: 'absolute', left: 10, bottom: 6, fontSize: 17 }}>{k.title}</span>
          <span className="tape" />
        </div>,
        180,
      );
    case 'postcard':
      return wrap(
        <div style={{ ...base, borderRadius: 4, padding: 12, display: 'flex', flexDirection: 'column', gap: 6, minHeight: 120 }}>
          <div className="row between" style={{ alignItems: 'flex-start' }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5 }}>POSTCARD · {kicker}</span>
            <span style={{ width: 30, height: 34, border: '2px dashed var(--ink)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
              {photo ? <img src={photo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} crossOrigin="anonymous" /> : <Icon name="photo" size={18} />}
            </span>
          </div>
          <span className="hand" style={{ fontSize: 19 }}>{k.note || k.title}</span>
          <span className="mono muted" style={{ fontSize: 11 }}>{date}</span>
          {stamp}
        </div>,
        240,
      );
    case 'boarding_pass':
      return wrap(
        <div style={{ ...base, borderRadius: 6, overflow: 'hidden' }}>
          <div style={{ background: 'var(--ink)', color: 'var(--ground)', padding: '6px 10px', fontSize: 10, fontWeight: 800, letterSpacing: 1.5 }}>BOARDING PASS · {kicker}</div>
          <div style={{ padding: '8px 10px 2px', fontSize: 26, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>{k.big_text || 'HERE → THERE'}</div>
          <div className="mono muted" style={{ padding: '0 10px 10px', fontSize: 11 }}>{[date, k.detail].filter(Boolean).join(' · ').toUpperCase()}</div>
          {stamp}
        </div>,
        250,
      );
    case 'wristband':
      return wrap(
        <div style={{ ...base, borderRadius: 26, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', minHeight: 54 }}>
          <span style={{ width: 22, height: 22, borderRadius: '50%', background: 'var(--ink)', flexShrink: 0 }} />
          <span style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 16, fontWeight: 800, lineHeight: 1 }}>{k.big_text || 'ALL ACCESS'}</span>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.2 }}>{kicker} · {date}</span>
          </span>
        </div>,
        270,
      );
    case 'time_capsule':
    case 'ticket':
    default:
      return wrap(
        <div style={{ ...base, borderRadius: 6, display: 'flex', minHeight: 104 }}>
          <div style={{ flex: 1, minWidth: 0, padding: '10px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 2 }}>
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: 1.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{kicker}</span>
            <span style={{ fontSize: 28, fontWeight: 800, lineHeight: 1 }}>{k.big_text || 'ADMIT ONE'}</span>
            <span className="mono muted" style={{ fontSize: 11 }}>{[date, k.detail].filter(Boolean).join(' · ').toUpperCase()}</span>
          </div>
          <div style={{ width: 40, borderLeft: '2px dashed var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
            <span className="mono" style={{ fontSize: 10, transform: 'rotate(-90deg)', whiteSpace: 'nowrap' }}>No. {k.id.slice(0, 4).toUpperCase()}</span>
          </div>
          {stamp}
        </div>,
        270,
      );
  }
}
