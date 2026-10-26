import type { CSSProperties } from 'react';
import { COVER_SHAPES, ICONS, KIND_SHAPES, STAMP_RING, type BankKind, type Fill, type Shape } from '@memory-bank/core';

const FILL: Record<Fill, string> = { ink: 'currentColor', tint: 'var(--tint)', ground: 'var(--ground)' };

export function Shapes({ shapes }: { shapes: Shape[] }) {
  return (
    <>
      {shapes.map((s, i) => (
        <path
          key={i}
          d={s.d}
          fill={s.fill ? FILL[s.fill] : 'none'}
          stroke={s.stroke === 'none' ? 'none' : s.stroke === 'ground' ? 'var(--ground)' : 'currentColor'}
          strokeDasharray={s.dash}
        />
      ))}
    </>
  );
}

interface SvgProps {
  size?: number;
  width?: number | string;
  height?: number | string;
  style?: CSSProperties;
  title?: string;
}

function Svg({ viewBox, children, size, width, height, style, title }: SvgProps & { viewBox: string; children: React.ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      width={width ?? size}
      height={height ?? size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {children}
    </svg>
  );
}

export function Icon({ name, size = 24, ...rest }: SvgProps & { name: keyof typeof ICONS | string }) {
  return (
    <Svg viewBox="0 0 24 24" size={size} {...rest}>
      <Shapes shapes={ICONS[name] ?? []} />
    </Svg>
  );
}

export function Cover({ name, size = 28, ...rest }: SvgProps & { name: string }) {
  return (
    <Svg viewBox="0 0 40 40" size={size} {...rest}>
      <Shapes shapes={COVER_SHAPES[name] ?? COVER_SHAPES.heart} />
    </Svg>
  );
}

export function Stamp({ name, size = 34 }: { name: string; size?: number }) {
  return (
    <Svg viewBox="0 0 40 40" size={size}>
      <Shapes shapes={[STAMP_RING]} />
      <g transform="translate(9 9) scale(0.55)">
        <Shapes shapes={COVER_SHAPES[name] ?? COVER_SHAPES.heart} />
      </g>
    </Svg>
  );
}

/** A shoebox, corkboard or scrapbook with its cover doodle. */
export function BankArt({ kind, cover, width = '100%', height = 72, ...rest }: SvgProps & { kind: BankKind; cover: string }) {
  const k = KIND_SHAPES[kind] ?? KIND_SHAPES.shoebox;
  const s = k.cover.size / 40;
  return (
    <Svg viewBox="0 0 120 80" width={width} height={height} {...rest}>
      <Shapes shapes={k.shapes} />
      <g transform={`translate(${k.cover.x} ${k.cover.y}) scale(${s})`}>
        <Shapes shapes={COVER_SHAPES[cover] ?? COVER_SHAPES.heart} />
      </g>
    </Svg>
  );
}

export function Wave({ seed = 'x', bars = 18 }: { seed?: string; bars?: number }) {
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 9973;
  const heights = Array.from({ length: bars }, (_, i) => 4 + ((h * (i + 3) * 17) % 22));
  return (
    <span className="wave" aria-hidden>
      {heights.map((v, i) => (
        <i key={i} style={{ height: v }} />
      ))}
    </span>
  );
}
