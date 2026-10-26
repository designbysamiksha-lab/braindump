import { Image, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { eraKicker, isSealedCapsule, stubDate, type Keepsake } from '@memory-bank/core';
import { C, F, useInk } from '../lib/theme';
import { Icon, Stamp } from './Doodle';

type Card = Pick<Keepsake, 'id' | 'format' | 'era' | 'title' | 'kicker' | 'big_text' | 'detail' | 'happened_on' | 'note' | 'paper' | 'wear' | 'stamp' | 'photo_paths' | 'opens_on' | 'faded'>;

interface EraLook {
  big: TextStyle;
  box: ViewStyle;
  stub: 'dashed' | 'dotted' | 'none';
  center: boolean;
  decor: (ink: string, tint: string) => React.ReactNode;
}

/** Each era changes letters, frame and a small decoration. */
function eraLook(era: string): EraLook {
  switch (era) {
    case 'concert':
      return {
        big: { fontFamily: F.bold, fontStyle: 'italic', transform: [{ skewX: '-10deg' }], letterSpacing: -0.5 },
        box: { borderRadius: 10, overflow: 'hidden', paddingTop: 6 },
        stub: 'dashed',
        center: false,
        decor: (ink, tint) => (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 7, flexDirection: 'row' }}>
            {Array.from({ length: 24 }, (_, i) => (
              <View key={i} style={{ width: 12, height: 7, backgroundColor: i % 2 ? tint : ink }} />
            ))}
          </View>
        ),
      };
    case 'rail':
      return {
        big: { fontFamily: F.monoBold, fontSize: 21, letterSpacing: 1 },
        box: { borderRadius: 0, paddingBottom: 10 },
        stub: 'dotted',
        center: false,
        decor: (ink) => (
          <View pointerEvents="none" style={{ position: 'absolute', left: 12, bottom: 4, flexDirection: 'row', gap: 7 }}>
            {Array.from({ length: 7 }, (_, i) => (
              <View key={i} style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: ink, opacity: i % 3 === 1 ? 1 : 0.35 }} />
            ))}
          </View>
        ),
      };
    case 'modern':
      return { big: { fontFamily: F.semi, letterSpacing: -0.8 }, box: { borderRadius: 14 }, stub: 'none', center: false, decor: () => null };
    case 'cinema':
    default:
      return {
        big: { fontFamily: F.serif, letterSpacing: 0.5 },
        box: { borderRadius: 2 },
        stub: 'dashed',
        center: true,
        decor: (ink) => <View pointerEvents="none" style={{ position: 'absolute', top: 4, left: 4, right: 4, bottom: 4, borderWidth: 2, borderColor: ink }} />,
      };
  }
}

/** The front of a keepsake, as it appears in a bank. */
export function KeepsakeCard({ k, urls = {}, width, style }: { k: Card; urls?: Record<string, string>; width?: number; style?: StyleProp<ViewStyle> }) {
  const ink = useInk();
  const bg = k.paper === 'tinted' ? ink.tint : k.paper === 'white' ? '#FFFFFF' : C.ground;
  const photo = k.photo_paths[0] ? urls[k.photo_paths[0]] : undefined;
  const date = stubDate(k.happened_on);
  const look = eraLook(k.era);
  const kicker = eraKicker(k.era, (k.kicker || k.title).toUpperCase());
  const box: ViewStyle = { backgroundColor: bg, borderWidth: 2, borderColor: ink.hex };
  const decor = look.decor(ink.hex, ink.tint);
  const wear = k.wear > 40 ? <View pointerEvents="none" style={{ position: 'absolute', left: '15%', top: '20%', width: 46, height: 46, borderRadius: 23, backgroundColor: `rgba(120,90,40,${(k.wear / 100) * 0.14})` }} /> : null;
  const stamp = k.stamp ? (
    <View style={{ position: 'absolute', right: 8, bottom: 8 }}>
      <Stamp name={k.stamp} size={30} />
    </View>
  ) : null;
  const t = (size: number, family = F.bold, extra: object = {}) => ({ fontFamily: family, fontSize: size, color: ink.hex, ...extra });
  const wrap = (node: React.ReactNode, w: number) => <View style={[{ width: width ?? w, opacity: k.faded ? 0.45 : 1 }, style]}>{node}</View>;

  if (k.format === 'time_capsule' && isSealedCapsule(k)) {
    return wrap(
      <View style={{ backgroundColor: ink.hex, borderRadius: 8, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Icon name="mail" size={40} color={C.ground} ground={ink.hex} />
        <View style={{ flex: 1 }}>
          <Text style={t(11, F.bold, { color: C.ground, letterSpacing: 1.5 })}>TIME CAPSULE · SEALED</Text>
          <Text style={t(17, F.bold, { color: C.ground })}>{k.title}</Text>
          <Text style={t(12, F.regular, { color: C.ground })}>Opens {k.opens_on}</Text>
        </View>
      </View>,
      250,
    );
  }

  switch (k.format) {
    case 'polaroid':
      return wrap(
        <View style={[box, { padding: 8, paddingBottom: 10, gap: 6 }]}>
          <View style={{ aspectRatio: 1, borderWidth: 2, borderColor: ink.hex, backgroundColor: ink.tint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} accessibilityLabel={k.title} /> : <Icon name="photo" size={34} />}
          </View>
          {/* caption under the photo; the frame grows with longer captions */}
          <Text style={[t(17, F.hand), { lineHeight: 20, minHeight: 20, paddingHorizontal: 2 }]}>{k.title}</Text>
          <View style={{ position: 'absolute', top: -10, alignSelf: 'center', width: 70, height: 20, backgroundColor: ink.tape, transform: [{ rotate: '-4deg' }] }} />
        </View>,
        170,
      );
    case 'postcard':
      return wrap(
        <View style={[box, { borderRadius: 4, padding: 12, gap: 6, minHeight: 116 }, look.box]}>
          {wear}
          {decor}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text style={[t(10, F.bold, { letterSpacing: 1.5 }), { flex: 1 }]}>POSTCARD · {kicker}</Text>
            <View style={{ width: 30, height: 34, borderWidth: 2, borderStyle: 'dashed', borderColor: ink.hex, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} /> : <Icon name="photo" size={16} />}
            </View>
          </View>
          <Text style={t(19, F.hand)}>{k.note || k.title}</Text>
          <Text style={t(11, F.mono, { color: C.muted })}>{date}</Text>
          {stamp}
        </View>,
        240,
      );
    case 'boarding_pass':
      return wrap(
        <View style={[box, { borderRadius: 6, overflow: 'hidden' }, look.box, { paddingTop: 0 }]}>
          <Text style={{ backgroundColor: ink.hex, color: C.ground, fontFamily: F.bold, fontSize: 10, letterSpacing: 1.5, paddingHorizontal: 10, paddingVertical: 6 }}>BOARDING PASS · {kicker}</Text>
          <Text style={[t(25), look.big, { paddingHorizontal: 10, paddingTop: 8 }]}>{k.big_text || 'HERE → THERE'}</Text>
          {k.era === 'rail' ? decor : null}
          <Text style={[t(11, F.mono, { color: C.muted }), { paddingHorizontal: 10, paddingBottom: 10 }]}>{[date, k.detail].filter(Boolean).join(' · ').toUpperCase()}</Text>
          {stamp}
        </View>,
        250,
      );
    case 'wristband':
      return wrap(
        <View style={[box, { borderRadius: 26, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 8, minHeight: 54 }]}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: ink.hex }} />
          <View>
            <Text style={[t(16), look.big, { fontSize: 16 }]}>{k.big_text || 'ALL ACCESS'}</Text>
            <Text style={t(10, F.bold, { letterSpacing: 1.2 })}>
              {kicker} · {date}
            </Text>
          </View>
        </View>,
        270,
      );
    default:
      return wrap(
        <View style={[box, { borderRadius: 6, flexDirection: 'row', minHeight: 104 }, look.box]}>
          {wear}
          {decor}
          <View style={{ flex: 1, padding: 12, justifyContent: 'space-between', alignItems: look.center ? 'center' : 'flex-start', gap: 2 }}>
            <Text numberOfLines={1} style={t(10, F.bold, { letterSpacing: 1.5 })}>
              {kicker}
            </Text>
            <Text style={[t(27), look.big]}>{k.big_text || 'ADMIT ONE'}</Text>
            <Text style={t(11, F.mono, { color: C.muted })}>{[date, k.detail].filter(Boolean).join(' · ').toUpperCase()}</Text>
          </View>
          {look.stub !== 'none' && (
            <View style={{ width: 38, borderLeftWidth: 2, borderStyle: look.stub, borderColor: ink.hex, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={[t(10, F.mono), { transform: [{ rotate: '-90deg' }], width: 80, textAlign: 'center' }]}>No. {k.id.slice(0, 4).toUpperCase()}</Text>
            </View>
          )}
          {stamp}
        </View>,
        270,
      );
  }
}
