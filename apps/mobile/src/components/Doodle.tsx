import Svg, { G, Path } from 'react-native-svg';
import { COVER_SHAPES, ICONS, KIND_SHAPES, STAMP_RING, paper, type BankKind, type Shape } from '@memory-bank/core';
import { useInk } from '../lib/theme';

interface Colors {
  ink: string;
  tint: string;
  ground: string;
}

export function Shapes({ shapes, colors }: { shapes: Shape[]; colors: Colors }) {
  return (
    <>
      {shapes.map((s, i) => (
        <Path
          key={i}
          d={s.d}
          fill={s.fill ? colors[s.fill] : 'none'}
          stroke={s.stroke === 'none' ? 'none' : s.stroke === 'ground' ? colors.ground : colors.ink}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={s.dash}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </>
  );
}

function useColors(color?: string, ground?: string): Colors {
  const ink = useInk();
  return { ink: color ?? ink.hex, tint: ink.tint, ground: ground ?? paper.ground };
}

export function Icon({ name, size = 24, color, ground }: { name: string; size?: number; color?: string; ground?: string }) {
  const colors = useColors(color, ground);
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Shapes shapes={ICONS[name] ?? []} colors={colors} />
    </Svg>
  );
}

export function Cover({ name, size = 28, color }: { name: string; size?: number; color?: string }) {
  const colors = useColors(color);
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Shapes shapes={COVER_SHAPES[name] ?? COVER_SHAPES.heart} colors={colors} />
    </Svg>
  );
}

export function Stamp({ name, size = 34 }: { name: string; size?: number }) {
  const colors = useColors();
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      <Shapes shapes={[STAMP_RING]} colors={colors} />
      <G transform="translate(9 9) scale(0.55)">
        <Shapes shapes={COVER_SHAPES[name] ?? COVER_SHAPES.heart} colors={colors} />
      </G>
    </Svg>
  );
}

/** A shoebox, corkboard or scrapbook with its cover doodle. */
export function BankArt({ kind, cover, width = 120, height = 80, color }: { kind: BankKind; cover: string; width?: number; height?: number; color?: string }) {
  const colors = useColors(color);
  const k = KIND_SHAPES[kind] ?? KIND_SHAPES.shoebox;
  return (
    <Svg width={width} height={height} viewBox="0 0 120 80">
      <Shapes shapes={k.shapes} colors={colors} />
      <G transform={`translate(${k.cover.x} ${k.cover.y}) scale(${k.cover.size / 40})`}>
        <Shapes shapes={COVER_SHAPES[cover] ?? COVER_SHAPES.heart} colors={colors} />
      </G>
    </Svg>
  );
}
