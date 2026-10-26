import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { isSealedCapsule, stubDate } from '@memory-bank/core';
import { C, F, useInk } from '@/lib/theme';
import { KeepsakeCard, cardRadius, type Card } from './KeepsakeCard';

function quoteSize(text: string, format: string): number {
  if (format === 'wristband') return 15;
  const n = text.length;
  const base = n < 50 ? 22 : n < 100 ? 18 : n < 150 ? 15 : 13;
  return format === 'polaroid' ? Math.min(base, 19) : base;
}

/** The back of a keepsake: same paper, size and corners as the front, with one quote. */
export function KeepsakeBack({ k, author, footer }: { k: Card; author?: string; footer?: ReactNode }) {
  const ink = useInk();
  const sealed = isSealedCapsule(k);
  const quote = k.note.trim();
  const band = k.format === 'wristband';
  const bg = k.paper === 'tinted' ? ink.tint : k.paper === 'white' ? '#FFFFFF' : C.ground;
  return (
    <View
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: bg,
        borderWidth: 2,
        borderColor: ink.hex,
        borderRadius: cardRadius(k.format),
        paddingHorizontal: band ? 18 : 14,
        paddingVertical: band ? 6 : 10,
        flexDirection: band ? 'row' : 'column',
        alignItems: band ? 'center' : 'stretch',
        gap: band ? 10 : 4,
        overflow: 'hidden',
      }}
    >
      {!band && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: F.mono, fontSize: 10, color: ink.hex }}>ON THE BACK</Text>
          <Text style={{ fontFamily: F.mono, fontSize: 10, color: ink.hex }}>{stubDate(k.happened_on)}</Text>
        </View>
      )}
      <View style={{ flex: 1, justifyContent: 'center', overflow: 'hidden' }}>
        <Text
          adjustsFontSizeToFit
          minimumFontScale={0.45}
          numberOfLines={band ? 2 : k.format === 'polaroid' ? 8 : 4}
          style={{
            fontFamily: F.hand,
            fontSize: quote && !sealed ? quoteSize(quote, k.format) : 15,
            color: ink.hex,
            textAlign: band ? 'left' : 'center',
            opacity: quote && !sealed ? 1 : 0.6,
          }}
        >
          {sealed ? `sealed until ${k.opens_on}` : quote ? `“${quote}”` : 'nothing written on the back… yet'}
        </Text>
      </View>
      {(author || footer) && !band ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: F.semi, fontSize: 11, color: C.muted }}>{author ? `— ${author}` : ''}</Text>
          {footer}
        </View>
      ) : null}
    </View>
  );
}

/** A keepsake you can turn over. The front sets the size and the back sits exactly on top. */
export function FlipCard({
  flipped,
  author,
  footer,
  style,
  ...card
}: { k: Card; urls?: Record<string, string>; width?: number; photoIndex?: number; flipped: boolean; author?: string; footer?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const turn = useRef(new Animated.Value(flipped ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(turn, { toValue: flipped ? 1 : 0, duration: 480, useNativeDriver: true }).start();
  }, [flipped, turn]);

  const frontSpin = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const backSpin = turn.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  // opacity switch at the halfway point keeps Android happy where backface hiding is patchy
  const frontOpacity = turn.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [1, 1, 0, 0] });
  const backOpacity = turn.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [0, 0, 1, 1] });

  return (
    <View style={style}>
      <Animated.View style={{ backfaceVisibility: 'hidden', opacity: frontOpacity, transform: [{ perspective: 1000 }, { rotateY: frontSpin }] }} importantForAccessibility={flipped ? 'no-hide-descendants' : 'auto'}>
        <KeepsakeCard {...card} />
      </Animated.View>
      <Animated.View
        pointerEvents={flipped ? 'box-none' : 'none'}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backfaceVisibility: 'hidden', opacity: backOpacity, transform: [{ perspective: 1000 }, { rotateY: backSpin }] }}
        importantForAccessibility={flipped ? 'auto' : 'no-hide-descendants'}
      >
        <KeepsakeBack k={card.k} author={author} footer={footer} />
      </Animated.View>
    </View>
  );
}
