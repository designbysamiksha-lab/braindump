import { useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type RefObject } from 'react';
import { INK_LIST, STICKER_EDGE, STICKER_KEYS, ink, stickerArt, type Sticker } from '@memory-bank/core';
import { Icon } from './Doodle';

/** The cream of a real die-cut sticker edge. */
export const STICKER_PAPER = '#FFFDF6';
const SHADOW = 'drop-shadow(0 2px 2px rgba(40, 30, 20, 0.22))';
/** Turns any picture into a sticker: a cream edge that follows its shape (or its corners, for photos). */
const DIE_CUT = [
  'drop-shadow(3px 0 0 #FFFDF6)',
  'drop-shadow(-3px 0 0 #FFFDF6)',
  'drop-shadow(0 3px 0 #FFFDF6)',
  'drop-shadow(0 -3px 0 #FFFDF6)',
  SHADOW,
].join(' ');

/** Base size of a sticker on a board, before it's scaled. */
export const STICKER_SIZE = 76;

export function StickerArt({ name, color, size = STICKER_SIZE, shadow = true }: { name: string; color: string; size?: number; shadow?: boolean }) {
  const art = stickerArt(name);
  const c = ink(color);
  const filter = shadow ? SHADOW : undefined;

  if (art.word) {
    const w = 18 + art.word.length * 15;
    return (
      <svg viewBox={`0 0 ${w} 46`} height={size * 0.62} width={(size * 0.62 * w) / 46} style={{ filter, overflow: 'visible', display: 'block' }} aria-hidden>
        <text
          x={w / 2}
          y={33}
          textAnchor="middle"
          fontFamily="'Gochi Hand', cursive"
          fontSize={32}
          fill={c.hex}
          stroke={STICKER_PAPER}
          strokeWidth={11}
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          {art.word}
        </text>
      </svg>
    );
  }

  const shapes = art.shapes ?? [];
  const fill = (f?: string) => (f === 'ink' ? c.hex : f === 'tint' ? c.tint : f === 'ground' ? STICKER_PAPER : 'none');
  return (
    <svg viewBox="-8 -8 80 80" width={size} height={size} style={{ filter, overflow: 'visible', display: 'block' }} aria-hidden>
      {/* the die-cut edge: every shape drawn fat in cream underneath */}
      <g stroke={STICKER_PAPER} strokeWidth={STICKER_EDGE * 2} strokeLinejoin="round" strokeLinecap="round" fill={STICKER_PAPER}>
        {shapes.map((s, i) => (
          <path key={i} d={s.d} />
        ))}
      </g>
      <g stroke={c.hex} strokeWidth={3.2} strokeLinejoin="round" strokeLinecap="round">
        {shapes.map((s, i) => (
          <path key={i} d={s.d} fill={fill(s.fill)} strokeDasharray={s.dash} />
        ))}
      </g>
    </svg>
  );
}

export function StickerView({ s, url }: { s: Pick<Sticker, 'kind' | 'name' | 'color' | 'media_path'>; url?: string }) {
  if (s.kind === 'image') {
    return url ? (
      <img src={url} alt="" draggable={false} style={{ display: 'block', width: 110, maxHeight: 140, objectFit: 'contain', borderRadius: 12, filter: DIE_CUT, pointerEvents: 'none' }} />
    ) : (
      <span style={{ display: 'block', width: 90, height: 90, borderRadius: 12, background: STICKER_PAPER, filter: SHADOW }} />
    );
  }
  return <StickerArt name={s.name} color={s.color} />;
}

interface LayerProps {
  stickers: Sticker[];
  urls: Record<string, string>;
  /** 'px' on shoeboxes and corkboards; 'frac' (0 to 1 of the page) in scrapbooks */
  unit: 'px' | 'frac';
  boxRef: RefObject<HTMLElement | null>;
  canEdit: (s: Sticker) => boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Partial<Pick<Sticker, 'x' | 'y' | 'rotation' | 'scale'>>) => void;
  onRemove: (id: string) => void;
}

/** Stickers stuck over a bank. Drag yours around; tap one to tilt, resize or peel it off. */
export function StickerLayer({ stickers, urls, unit, boxRef, canEdit, selected, onSelect, onChange, onRemove }: LayerProps) {
  return (
    <>
      {stickers.map((s) => (
        <PlacedSticker
          key={s.id}
          s={s}
          url={s.media_path ? urls[s.media_path] : undefined}
          unit={unit}
          boxRef={boxRef}
          editable={canEdit(s)}
          selected={selected === s.id}
          onSelect={onSelect}
          onChange={onChange}
          onRemove={onRemove}
        />
      ))}
    </>
  );
}

function PlacedSticker({
  s,
  url,
  unit,
  boxRef,
  editable,
  selected,
  onSelect,
  onChange,
  onRemove,
}: {
  s: Sticker;
  url?: string;
  unit: 'px' | 'frac';
  boxRef: RefObject<HTMLElement | null>;
  editable: boolean;
  selected: boolean;
  onSelect: (id: string | null) => void;
  onChange: LayerProps['onChange'];
  onRemove: (id: string) => void;
}) {
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);
  const x = live?.x ?? s.x;
  const y = live?.y ?? s.y;

  const toUnits = (dx: number, dy: number) => {
    if (unit === 'px') return { dx, dy };
    const r = boxRef.current?.getBoundingClientRect();
    return { dx: r ? dx / r.width : 0, dy: r ? dy / r.height : 0 };
  };

  const down = (e: RPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if ((e.target as Element).closest('button')) return;
    drag.current = { sx: e.clientX, sy: e.clientY, ox: s.x, oy: s.y, moved: false };
    if (editable) e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || !editable) return;
    const px = e.clientX - d.sx;
    const py = e.clientY - d.sy;
    if (Math.abs(px) + Math.abs(py) > 5) d.moved = true;
    if (!d.moved) return;
    const { dx, dy } = toUnits(px, py);
    const max = unit === 'frac' ? 0.98 : Infinity;
    setLive({ x: Math.min(max, Math.max(0, d.ox + dx)), y: Math.min(max, Math.max(0, d.oy + dy)) });
  };
  const up = (e: RPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved && live) {
      onChange(s.id, { x: live.x, y: live.y });
      setLive(null);
      return;
    }
    if (editable) onSelect(selected ? null : s.id);
  };

  const pos: CSSProperties =
    unit === 'px' ? { left: x, top: y } : { left: `${x * 100}%`, top: `${y * 100}%` };

  return (
    <div
      className={`sticker${selected ? ' selected' : ''}${editable ? ' mine' : ''}`}
      style={{ ...pos, zIndex: selected ? 30 : 20 }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onClick={(e) => e.stopPropagation()}
      role={editable ? 'button' : 'img'}
      tabIndex={editable ? 0 : -1}
      aria-label={s.kind === 'image' ? 'Photo sticker' : `${stickerArt(s.name).label} sticker`}
      onKeyDown={(e) => {
        if (!editable || e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(selected ? null : s.id);
        }
        if (e.key === 'Delete' || e.key === 'Backspace') onRemove(s.id);
      }}
    >
      <div style={{ transform: `rotate(${s.rotation}deg) scale(${s.scale})`, transformOrigin: 'center', transition: live ? 'none' : 'transform 160ms' }}>
        <StickerView s={s} url={url} />
      </div>
      {selected && (
        <div className="sticker-tools" role="toolbar" aria-label="Sticker tools">
          <button type="button" aria-label="Tilt left" onClick={() => onChange(s.id, { rotation: s.rotation - 12 })}>↺</button>
          <button type="button" aria-label="Tilt right" onClick={() => onChange(s.id, { rotation: s.rotation + 12 })}>↻</button>
          <button type="button" aria-label="Smaller" onClick={() => onChange(s.id, { scale: Math.max(0.5, +(s.scale - 0.2).toFixed(2)) })}>−</button>
          <button type="button" aria-label="Bigger" onClick={() => onChange(s.id, { scale: Math.min(2.6, +(s.scale + 0.2).toFixed(2)) })}>+</button>
          <button type="button" aria-label="Peel it off" onClick={() => onRemove(s.id)}>
            <Icon name="trash" size={16} />
          </button>
          <button type="button" aria-label="Done" onClick={() => onSelect(null)} style={{ fontWeight: 800 }}>✓</button>
        </div>
      )}
    </div>
  );
}

/** The sticker sheet: pick a colour, pick a sticker, or make one from a photo. */
export function StickerSheetBody({ bankInk, busy, onPick, onUpload }: { bankInk: string; busy: boolean; onPick: (name: string, color: string) => void; onUpload: (file: File) => void }) {
  const [color, setColor] = useState(bankInk);
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div className="row wrap" role="radiogroup" aria-label="Sticker colour" style={{ gap: 8 }}>
        {INK_LIST.map((c) => (
          <button
            key={c.key}
            type="button"
            role="radio"
            aria-checked={color === c.key}
            aria-label={c.name}
            onClick={() => setColor(c.key)}
            style={{ width: 34, height: 34, borderRadius: '50%', background: c.hex, border: `3px solid ${color === c.key ? 'var(--ink)' : STICKER_PAPER}`, outline: color === c.key ? `2px solid ${STICKER_PAPER}` : 'none', outlineOffset: -5, cursor: 'pointer' }}
          />
        ))}
      </div>
      <div className="sticker-grid" style={{ background: ink(color).hex }}>
        {STICKER_KEYS.map((key) => (
          <button key={key} type="button" className={`sticker-pick${stickerArt(key).word ? ' word' : ''}`} aria-label={`Stick a ${stickerArt(key).label} sticker`} onClick={() => onPick(key, color)} disabled={busy}>
            <StickerArt name={key} color={color} size={58} />
          </button>
        ))}
      </div>
      <label className="btn dashed wide" style={{ cursor: busy ? 'wait' : 'pointer' }}>
        <Icon name="photo" /> {busy ? 'Making your sticker…' : 'Make a sticker from a photo or drawing'}
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) onUpload(f);
          }}
        />
      </label>
      <span className="small muted">A PNG with a see-through background gets cut right around its shape. Photos get a sticker edge.</span>
    </div>
  );
}
