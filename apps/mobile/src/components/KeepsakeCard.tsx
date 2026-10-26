import { Image, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { isSealedCapsule, stubDate, type Keepsake } from '@memory-bank/core';
import { C, F, useInk } from '../lib/theme';
import { Icon, Stamp } from './Doodle';

type Card = Pick<Keepsake, 'id' | 'format' | 'title' | 'kicker' | 'big_text' | 'detail' | 'happened_on' | 'note' | 'paper' | 'wear' | 'stamp' | 'photo_paths' | 'opens_on' | 'faded'>;

/** The front of a keepsake, as it appears in a bank. */
export function KeepsakeCard({ k, urls = {}, width, style }: { k: Card; urls?: Record<string, string>; width?: number; style?: StyleProp<ViewStyle> }) {
  const ink = useInk();
  const bg = k.paper === 'tinted' ? ink.tint : k.paper === 'white' ? '#FFFFFF' : C.ground;
  const photo = k.photo_paths[0] ? urls[k.photo_paths[0]] : undefined;
  const date = stubDate(k.happened_on);
  const kicker = (k.kicker || k.title).toUpperCase();
  const box: ViewStyle = { backgroundColor: bg, borderWidth: 2, borderColor: ink.hex };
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
        <View style={[box, { padding: 8, paddingBottom: 34 }]}>
          <View style={{ aspectRatio: 1, borderWidth: 2, borderColor: ink.hex, backgroundColor: ink.tint, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} accessibilityLabel={k.title} /> : <Icon name="photo" size={34} />}
          </View>
          <Text style={[t(17, F.hand), { position: 'absolute', left: 10, bottom: 6 }]}>{k.title}</Text>
          <View style={{ position: 'absolute', top: -10, alignSelf: 'center', width: 70, height: 20, backgroundColor: ink.tape, transform: [{ rotate: '-4deg' }] }} />
        </View>,
        170,
      );
    case 'postcard':
      return wrap(
        <View style={[box, { borderRadius: 4, padding: 12, gap: 6, minHeight: 116 }]}>
          {wear}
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
        <View style={[box, { borderRadius: 6, overflow: 'hidden' }]}>
          <Text style={{ backgroundColor: ink.hex, color: C.ground, fontFamily: F.bold, fontSize: 10, letterSpacing: 1.5, paddingHorizontal: 10, paddingVertical: 6 }}>BOARDING PASS · {kicker}</Text>
          <Text style={[t(25), { paddingHorizontal: 10, paddingTop: 8 }]}>{k.big_text || 'HERE → THERE'}</Text>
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
            <Text style={t(16)}>{k.big_text || 'ALL ACCESS'}</Text>
            <Text style={t(10, F.bold, { letterSpacing: 1.2 })}>
              {kicker} · {date}
            </Text>
          </View>
        </View>,
        270,
      );
    default:
      return wrap(
        <View style={[box, { borderRadius: 6, flexDirection: 'row', minHeight: 104 }]}>
          {wear}
          <View style={{ flex: 1, padding: 12, justifyContent: 'space-between', gap: 2 }}>
            <Text numberOfLines={1} style={t(10, F.bold, { letterSpacing: 1.5 })}>
              {kicker}
            </Text>
            <Text style={t(27)}>{k.big_text || 'ADMIT ONE'}</Text>
            <Text style={t(11, F.mono, { color: C.muted })}>{[date, k.detail].filter(Boolean).join(' · ').toUpperCase()}</Text>
          </View>
          <View style={{ width: 38, borderLeftWidth: 2, borderStyle: 'dashed', borderColor: ink.hex, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={[t(10, F.mono), { transform: [{ rotate: '-90deg' }], width: 80, textAlign: 'center' }]}>No. {k.id.slice(0, 4).toUpperCase()}</Text>
          </View>
          {stamp}
        </View>,
        270,
      );
  }
}
