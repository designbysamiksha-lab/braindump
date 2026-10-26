import { useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, Text, View, type LayoutRectangle } from 'react-native';
import Svg, { G, Path, Text as SvgText } from 'react-native-svg';
import { INK_LIST, STICKER_EDGE, STICKER_KEYS, ink, stickerArt, type Sticker } from '@memory-bank/core';
import { C, F } from '@/lib/theme';
import { Icon } from './Doodle';

/** The cream of a real die-cut sticker edge. */
export const STICKER_PAPER = '#FFFDF6';
export const STICKER_SIZE = 72;
const SHADOW = { shadowColor: '#28201a', shadowOpacity: 0.22, shadowRadius: 2, shadowOffset: { width: 0, height: 2 }, elevation: 3 };

export function StickerArt({ name, color, size = STICKER_SIZE }: { name: string; color: string; size?: number }) {
  const art = stickerArt(name);
  const c = ink(color);

  if (art.word) {
    const w = 18 + art.word.length * 15;
    const h = size * 0.62;
    return (
      <Svg width={(h * w) / 46} height={h} viewBox={`0 0 ${w} 46`}>
        <SvgText x={w / 2} y={33} textAnchor="middle" fontFamily={F.hand} fontSize={32} fill={STICKER_PAPER} stroke={STICKER_PAPER} strokeWidth={11} strokeLinejoin="round">
          {art.word}
        </SvgText>
        <SvgText x={w / 2} y={33} textAnchor="middle" fontFamily={F.hand} fontSize={32} fill={c.hex}>
          {art.word}
        </SvgText>
      </Svg>
    );
  }

  const shapes = art.shapes ?? [];
  const fill = (f?: string) => (f === 'ink' ? c.hex : f === 'tint' ? c.tint : f === 'ground' ? STICKER_PAPER : 'none');
  return (
    <Svg width={size} height={size} viewBox="-8 -8 80 80">
      <G stroke={STICKER_PAPER} strokeWidth={STICKER_EDGE * 2} strokeLinejoin="round" strokeLinecap="round" fill={STICKER_PAPER}>
        {shapes.map((s, i) => (
          <Path key={i} d={s.d} />
        ))}
      </G>
      <G stroke={c.hex} strokeWidth={3.2} strokeLinejoin="round" strokeLinecap="round">
        {shapes.map((s, i) => (
          <Path key={i} d={s.d} fill={fill(s.fill)} strokeDasharray={s.dash} />
        ))}
      </G>
    </Svg>
  );
}

export function StickerView({ s, url }: { s: Pick<Sticker, 'kind' | 'name' | 'color' | 'media_path'>; url?: string }) {
  if (s.kind === 'image') {
    return (
      <View style={[{ borderWidth: 4, borderColor: STICKER_PAPER, borderRadius: 14, backgroundColor: STICKER_PAPER }, SHADOW]}>
        {url ? <Image source={{ uri: url }} style={{ width: 100, height: 100, borderRadius: 10 }} resizeMode="cover" /> : <View style={{ width: 100, height: 100 }} />}
      </View>
    );
  }
  return <StickerArt name={s.name} color={s.color} />;
}

type Patch = Partial<Pick<Sticker, 'x' | 'y' | 'rotation' | 'scale'>>;

interface LayerProps {
  stickers: Sticker[];
  urls: Record<string, string>;
  unit: 'px' | 'frac';
  /** size of the page, for scrapbook stickers placed by fraction */
  box?: LayoutRectangle | null;
  canEdit: (s: Sticker) => boolean;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Patch) => void;
  onRemove: (id: string) => void;
}

/** Stickers stuck over a bank. Drag yours around; tap one to tilt, resize or peel it off. */
export function StickerLayer(props: LayerProps) {
  return (
    <>
      {props.stickers.map((s) => (
        <Placed key={s.id} s={s} {...props} />
      ))}
    </>
  );
}

function Placed({ s, urls, unit, box, canEdit, selected, onSelect, onChange, onRemove }: LayerProps & { s: Sticker }) {
  const editable = canEdit(s);
  const isOn = selected === s.id;
  const [live, setLive] = useState<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState({ w: STICKER_SIZE, h: STICKER_SIZE });
  const latest = useRef({ s, live, box, isOn });
  latest.current = { s, live, box, isOn };

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => editable,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          if (!editable || Math.abs(g.dx) + Math.abs(g.dy) < 5) return;
          const { s: cur, box: b } = latest.current;
          const dx = unit === 'frac' ? g.dx / (b?.width || 1) : g.dx;
          const dy = unit === 'frac' ? g.dy / (b?.height || 1) : g.dy;
          const max = unit === 'frac' ? 0.98 : Infinity;
          setLive({ x: Math.min(max, Math.max(0, cur.x + dx)), y: Math.min(max, Math.max(0, cur.y + dy)) });
        },
        onPanResponderRelease: (_, g) => {
          const { s: cur, live: l, isOn: on } = latest.current;
          if (Math.abs(g.dx) + Math.abs(g.dy) >= 5 && l) {
            onChange(cur.id, l);
            setLive(null);
          } else if (editable) onSelect(on ? null : cur.id);
        },
      }),
    [editable, unit, onChange, onSelect],
  );

  const x = live?.x ?? s.x;
  const y = live?.y ?? s.y;
  const left = unit === 'px' ? x : x * (box?.width ?? 0);
  const top = unit === 'px' ? y : y * (box?.height ?? 0);
  if (unit === 'frac' && !box) return null;

  return (
    <View
      style={{ position: 'absolute', left: left - size.w / 2, top: top - size.h / 2, zIndex: isOn ? 30 : 20 }}
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      accessibilityRole={editable ? 'button' : 'image'}
      accessibilityLabel={s.kind === 'image' ? 'Photo sticker' : `${stickerArt(s.name).label} sticker`}
    >
      <View {...responder.panHandlers} style={{ transform: [{ rotate: `${s.rotation}deg` }, { scale: s.scale }], borderWidth: isOn ? 2 : 0, borderStyle: 'dashed', borderColor: ink(s.color).hex, borderRadius: 10, padding: isOn ? 4 : 6 }}>
        <StickerView s={s} url={s.media_path ? urls[s.media_path] : undefined} />
      </View>
      {isOn && (
        <View style={{ position: 'absolute', bottom: '100%', alignSelf: 'center', marginBottom: 10, flexDirection: 'row', backgroundColor: C.muted, borderRadius: 22, padding: 3, gap: 2 }}>
          {[
            { label: 'Tilt left', text: '↺', act: () => onChange(s.id, { rotation: s.rotation - 12 }) },
            { label: 'Tilt right', text: '↻', act: () => onChange(s.id, { rotation: s.rotation + 12 }) },
            { label: 'Smaller', text: '−', act: () => onChange(s.id, { scale: Math.max(0.5, +(s.scale - 0.2).toFixed(2)) }) },
            { label: 'Bigger', text: '+', act: () => onChange(s.id, { scale: Math.min(2.6, +(s.scale + 0.2).toFixed(2)) }) },
            { label: 'Peel it off', text: '', act: () => onRemove(s.id) },
            { label: 'Done', text: '✓', act: () => onSelect(null) },
          ].map((b) => (
            <Pressable key={b.label} accessibilityRole="button" accessibilityLabel={b.label} onPress={b.act} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
              {b.text ? <Text style={{ color: C.ground, fontSize: 18, fontFamily: F.bold }}>{b.text}</Text> : <Icon name="trash" size={18} color={C.ground} ground={C.muted} />}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

/** The sticker sheet: pick a colour, pick a sticker, or make one from a photo. */
export function StickerSheetBody({ bankInk, busy, onPick, onUpload }: { bankInk: string; busy: boolean; onPick: (name: string, color: string) => void; onUpload: () => void }) {
  const [color, setColor] = useState(bankInk);
  const c = ink(color);
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
        {INK_LIST.map((i) => (
          <Pressable
            key={i.key}
            accessibilityRole="radio"
            accessibilityLabel={i.name}
            accessibilityState={{ checked: color === i.key }}
            onPress={() => setColor(i.key)}
            style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: i.hex, borderWidth: 3, borderColor: color === i.key ? c.hex : STICKER_PAPER }}
          />
        ))}
      </View>
      <View style={{ backgroundColor: c.hex, borderRadius: 14, padding: 10, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 }}>
        {STICKER_KEYS.map((key) => (
          <Pressable key={key} accessibilityRole="button" accessibilityLabel={`Stick a ${stickerArt(key).label} sticker`} disabled={busy} onPress={() => onPick(key, color)} style={{ minWidth: 70, height: 70, alignItems: 'center', justifyContent: 'center' }}>
            <StickerArt name={key} color={color} size={56} />
          </Pressable>
        ))}
      </View>
      <Pressable accessibilityRole="button" onPress={onUpload} disabled={busy} style={{ minHeight: 50, borderWidth: 2, borderStyle: 'dashed', borderColor: c.hex, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12 }}>
        <Icon name="photo" />
        <Text style={{ fontFamily: F.bold, color: c.hex }}>{busy ? 'Making your sticker…' : 'Make a sticker from a photo'}</Text>
      </Pressable>
    </View>
  );
}
