import type { CSSProperties, ReactNode } from 'react';
import { isSealedCapsule, stubDate } from '@memory-bank/core';
import { KeepsakeCard, cardRadius, type KeepsakeCardProps } from './KeepsakeCard';

const PAPER: Record<string, string> = { cream: 'var(--ground)', tinted: 'var(--tint)', white: '#ffffff' };

/** How big the quote can be, so short lines feel handwritten and long ones still fit. */
function quoteSize(text: string, format: string): number {
  if (format === 'wristband') return 15;
  const n = text.length;
  const base = n < 50 ? 23 : n < 100 ? 19 : n < 150 ? 16 : 14;
  return format === 'polaroid' ? Math.min(base, 20) : base;
}

/** The back of a keepsake: the same paper, size and corners as the front, with one quote. */
export function KeepsakeBack({ k, author, footer }: { k: KeepsakeCardProps['k']; author?: string; footer?: ReactNode }) {
  const sealed = isSealedCapsule(k);
  const quote = k.note.trim();
  const band = k.format === 'wristband';
  const style: CSSProperties = {
    position: 'absolute',
    inset: 0,
    background: PAPER[k.paper] ?? PAPER.cream,
    border: '2px solid var(--ink)',
    borderRadius: cardRadius(k.format),
    color: 'var(--ink)',
    padding: band ? '6px 18px' : '10px 14px',
    display: 'flex',
    flexDirection: band ? 'row' : 'column',
    alignItems: band ? 'center' : 'stretch',
    gap: band ? 10 : 4,
    overflow: 'hidden',
  };

  return (
    <div style={style}>
      {!band && (
        <span className="row between mono" style={{ fontSize: 10, letterSpacing: 1 }}>
          <span>ON THE BACK</span>
          <span>{stubDate(k.happened_on)}</span>
        </span>
      )}
      <span
        className="hand"
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: band ? 'flex-start' : 'center',
          textAlign: band ? 'left' : 'center',
          fontSize: quote && !sealed ? quoteSize(quote, k.format) : 16,
          lineHeight: 1.15,
          overflowWrap: 'anywhere',
          opacity: quote && !sealed ? 1 : 0.6,
          minHeight: 0,
          overflow: 'hidden',
        }}
      >
        {sealed ? `sealed until ${k.opens_on}` : quote ? `“${quote}”` : 'nothing written on the back… yet'}
      </span>
      {(author || footer) && (
        <span className="row between" style={{ fontSize: 11, fontWeight: 700, gap: 8, flexShrink: 0 }}>
          <span className="muted" style={{ fontWeight: 600 }}>{author && !band ? `— ${author}` : ''}</span>
          {footer}
        </span>
      )}
    </div>
  );
}

/**
 * A keepsake you can turn over. The front sets the size; the back sits exactly on top of it,
 * so both faces always line up.
 */
export function FlipCard({
  flipped,
  author,
  footer,
  style,
  ...card
}: KeepsakeCardProps & { flipped: boolean; author?: string; footer?: ReactNode }) {
  return (
    <div className="flip" style={style}>
      <div className={`flip-inner${flipped ? ' is-flipped' : ''}`}>
        <div className="flip-face flip-front" aria-hidden={flipped}>
          <KeepsakeCard {...card} />
        </div>
        <div className="flip-face flip-back" aria-hidden={!flipped}>
          <KeepsakeBack k={card.k} author={author} footer={footer} />
        </div>
      </div>
    </div>
  );
}
