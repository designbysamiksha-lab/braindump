import type { CSSProperties, ReactNode } from 'react';
import { ink as inkOf } from '@memory-bank/core';

export function inkVars(key: string | null | undefined, setColor = true): CSSProperties {
  const i = inkOf(key);
  const vars = { ['--ink' as string]: i.hex, ['--tint' as string]: i.tint, ['--tape' as string]: i.tape } as CSSProperties;
  return setColor ? { ...vars, color: i.hex } : vars;
}

/** Everything inside takes on one bank's ink. */
export function InkScope({ ink, children, className, style }: { ink: string | null | undefined; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={className} style={{ ...inkVars(ink), ...style }}>
      {children}
    </div>
  );
}

export function NameTag({ name, filled }: { name: string; filled?: boolean }) {
  return (
    <span className="tag">
      <span className="av" style={filled ? { background: 'var(--ink)', color: 'var(--ground)' } : undefined}>
        {(name || '?').charAt(0).toUpperCase()}
      </span>
      {name}
    </span>
  );
}
