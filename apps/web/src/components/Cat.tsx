import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CAT, api, type Keepsake } from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { useSignedUrls } from '../lib/hooks';
import { Icon, Shapes } from './Doodle';
import { KeepsakeCard } from './KeepsakeCard';
import { inkVars } from './InkScope';

/** Tap the cat: it peeks up for a second, then pops out a random memory. */
export function Cat({ banks }: { banks: Record<string, { name: string; ink: string }> }) {
  const [phase, setPhase] = useState<'idle' | 'peek' | 'pop'>('idle');
  const [mem, setMem] = useState<Keepsake | null>(null);
  const [empty, setEmpty] = useState(false);
  const [hover, setHover] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const urls = useSignedUrls(mem?.photo_paths ?? []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const tap = async () => {
    if (phase === 'peek') return;
    setPhase('peek');
    setEmpty(false);
    const started = Date.now();
    const found = await api.randomMemory(supabase).catch(() => null);
    const wait = Math.max(0, 1000 - (Date.now() - started));
    timer.current = window.setTimeout(() => {
      setMem(found);
      setEmpty(!found);
      setPhase('pop');
    }, wait);
  };

  const headY = phase === 'peek' ? -8 : phase === 'pop' ? 0 : 9;
  const bank = mem ? banks[mem.bank_id] : undefined;

  return (
    <>
      <span className="cat-wrap" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <span className="cat-bubble" aria-hidden>randomize!</span>
      <button type="button" onClick={tap} aria-label="Randomize: tap the cat for a surprise memory" className="iconbtn" style={{ width: 60, height: 60 }}>
        <svg viewBox={CAT.viewBox} width={52} height={46} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ overflow: 'visible' }} aria-hidden>
          <g className="cat-head" style={{ transform: `translateY(${phase === 'idle' && hover ? 4 : headY}px)` }}>
            <Shapes shapes={CAT.head} />
          </g>
          <Shapes shapes={CAT.box} />
          <g className="cat-head" style={{ transform: `translateY(${phase === 'peek' ? -3 : 0}px)` }}>
            <Shapes shapes={CAT.paws} />
          </g>
          <Shapes shapes={CAT.heart} />
        </svg>
      </button>
      </span>

      {phase === 'pop' && (
        <div className="backdrop" style={{ alignItems: 'flex-start', paddingTop: '14vh' }} onClick={() => setPhase('idle')}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="A memory popped out"
            className="pop card stack"
            onClick={(e) => e.stopPropagation()}
            style={{ width: 'min(92vw, 380px)', borderRadius: 18, background: 'var(--ground)', ...(bank ? inkVars(bank.ink) : {}) }}
          >
            <div className="row between">
              <span className="hand">{empty ? 'the box is empty… for now' : 'look what the cat found!'}</span>
              <button type="button" className="iconbtn" aria-label="Close" onClick={() => setPhase('idle')} style={{ marginRight: -10 }}>
                <Icon name="close" size={20} />
              </button>
            </div>
            {mem && (
              <>
                <KeepsakeCard k={mem} urls={urls} width={330} style={{ transform: 'rotate(-1.5deg)', maxWidth: '100%' }} />
                <span className="small muted">From {bank?.name ?? 'a memory bank'} · {mem.happened_on}</span>
                <div className="row">
                  <Link to={`/k/${mem.id}`} className="btn" style={{ flex: 1 }}>
                    Open it
                  </Link>
                  <button type="button" className="btn ghost" onClick={tap}>
                    Another one
                  </button>
                </div>
              </>
            )}
            {empty && (
              <Link to="/new" className="btn">
                Make your first memory bank
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
