import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { C, F, useInk } from '../lib/theme';
import { Icon } from './Doodle';

type Variant = 'h1' | 'h2' | 'body' | 'bold' | 'small' | 'muted' | 'hand' | 'mono' | 'eyebrow' | 'label';

const VARIANTS: Record<Variant, TextStyle> = {
  h1: { fontFamily: F.bold, fontSize: 32, lineHeight: 34, letterSpacing: -0.5 },
  h2: { fontFamily: F.bold, fontSize: 18 },
  body: { fontFamily: F.regular, fontSize: 16, lineHeight: 22 },
  bold: { fontFamily: F.bold, fontSize: 16 },
  small: { fontFamily: F.regular, fontSize: 13, lineHeight: 18 },
  muted: { fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: C.muted },
  hand: { fontFamily: F.hand, fontSize: 19, lineHeight: 22 },
  mono: { fontFamily: F.mono, fontSize: 11, letterSpacing: 0.5 },
  eyebrow: { fontFamily: F.bold, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: C.muted },
  label: { fontFamily: F.bold, fontSize: 13, marginBottom: 6 },
};

export function T({ v = 'body', style, children, color, numberOfLines }: { v?: Variant; style?: StyleProp<TextStyle>; children: ReactNode; color?: string; numberOfLines?: number }) {
  const ink = useInk();
  return (
    <Text numberOfLines={numberOfLines} style={[{ color: color ?? ink.hex }, VARIANTS[v], v === 'muted' || v === 'eyebrow' ? { color: C.muted } : null, style]}>
      {children}
    </Text>
  );
}

export function Btn({ title, onPress, kind = 'solid', disabled, ticket, icon, style }: { title: string; onPress?: () => void; kind?: 'solid' | 'ghost' | 'dashed'; disabled?: boolean; ticket?: boolean; icon?: string; style?: StyleProp<ViewStyle> }) {
  const ink = useInk();
  const solid = kind === 'solid';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: solid ? ink.hex : 'transparent', borderColor: ink.hex, borderStyle: kind === 'dashed' ? 'dashed' : 'solid', opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        ticket && { transform: [{ rotate: '-1.5deg' }] },
        style,
      ]}
    >
      {ticket && <View style={[s.notch, { left: -8 }]} />}
      {icon && <Icon name={icon} size={20} color={solid ? C.ground : ink.hex} ground={solid ? ink.hex : C.ground} />}
      <Text style={{ fontFamily: F.bold, fontSize: 15, color: solid ? C.ground : ink.hex }}>{title}</Text>
      {ticket && <View style={[s.notch, { right: -8 }]} />}
    </Pressable>
  );
}

export function Pill({ label, on, onPress, color }: { label: string; on?: boolean; onPress?: () => void; color?: string }) {
  const ink = useInk();
  const c = color ?? ink.hex;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress} style={[s.pill, { borderColor: c, backgroundColor: on ? c : 'transparent' }]}>
      <Text style={{ fontFamily: on ? F.bold : F.semi, fontSize: 13, color: on ? C.ground : c }}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style, tinted, dashed }: { children: ReactNode; style?: StyleProp<ViewStyle>; tinted?: boolean; dashed?: boolean }) {
  const ink = useInk();
  return <View style={[s.card, { borderColor: ink.hex, backgroundColor: tinted ? ink.tint : C.card, borderStyle: dashed ? 'dashed' : 'solid' }, style]}>{children}</View>;
}

export function Row({ children, style, gap = 10 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}

export function Field({ label, hand, ...props }: TextInputProps & { label: string; hand?: boolean }) {
  const ink = useInk();
  return (
    <View style={{ flex: 1 }}>
      <T v="label">{label}</T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={C.muted}
        {...props}
        style={[s.input, { borderColor: ink.hex, color: ink.hex, fontFamily: hand ? F.hand : F.regular, fontSize: hand ? 19 : 16 }, props.multiline && { minHeight: 84, textAlignVertical: 'top', paddingTop: 10 }, props.style]}
      />
    </View>
  );
}

export function Toggle({ label, hint, on, onToggle, disabled }: { label: string; hint?: string; on: boolean; onToggle: () => void; disabled?: boolean }) {
  const ink = useInk();
  return (
    <Row style={{ minHeight: 52, opacity: disabled ? 0.5 : 1 }}>
      <View style={{ flex: 1 }}>
        <T v="bold">{label}</T>
        {hint ? <T v="muted">{hint}</T> : null}
      </View>
      <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: on }} disabled={disabled} onPress={onToggle} style={[s.switch, { borderColor: ink.hex, backgroundColor: on ? ink.hex : 'transparent', alignItems: on ? 'flex-end' : 'flex-start' }]}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: on ? C.ground : ink.hex }} />
      </Pressable>
    </Row>
  );
}

export function Note({ children, kind = 'notice' }: { children: ReactNode; kind?: 'notice' | 'error' }) {
  const ink = useInk();
  return (
    <View style={{ backgroundColor: kind === 'error' ? '#F6DCD5' : ink.tint, borderRadius: 10, padding: 12 }}>
      <T v="small" color={kind === 'error' ? '#7D2A17' : ink.hex}>
        {children}
      </T>
    </View>
  );
}

export function Loading() {
  const ink = useInk();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ground, paddingVertical: 60 }}>
      <ActivityIndicator color={ink.hex} />
    </View>
  );
}

export function BackLink({ label, onPress }: { label: string; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Back to ${label}`} onPress={onPress ?? (() => router.back())} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, alignSelf: 'flex-start' }}>
      <Icon name="back" size={22} />
      <T v="bold">{label}</T>
    </Pressable>
  );
}

/** A screen with the paper background; content scrolls. */
export function Screen({ children, footer, scroll = true, padded = true }: { children: ReactNode; footer?: ReactNode; scroll?: boolean; padded?: boolean }) {
  const inner = <View style={[{ gap: 14 }, padded && { paddingHorizontal: 20, paddingTop: 8, paddingBottom: footer ? 120 : 40 }]}>{children}</View>;
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.ground }} edges={['top']}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled">{inner}</ScrollView> : <View style={{ flex: 1 }}>{inner}</View>}
      {footer}
    </SafeAreaView>
  );
}

export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const ink = useInk();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: C.dim, justifyContent: 'flex-end' }} onPress={onClose} accessibilityLabel="Close">
        <Pressable style={[s.sheet, { borderColor: ink.hex }]} onPress={() => {}}>
          <View style={{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: ink.hex }} />
          <ScrollView contentContainerStyle={{ gap: 14 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function NameTag({ name, filled }: { name: string; filled?: boolean }) {
  const ink = useInk();
  return (
    <View style={[s.tag, { borderColor: ink.hex }]}>
      <View style={[s.tagAv, { borderColor: ink.hex, backgroundColor: filled ? ink.hex : 'transparent' }]}>
        <Text style={{ fontFamily: F.bold, fontSize: 10, color: filled ? C.ground : ink.hex }}>{(name || '?').charAt(0).toUpperCase()}</Text>
      </View>
      <Text style={{ fontFamily: F.semi, fontSize: 12, color: ink.hex }}>{name}</Text>
    </View>
  );
}

export function Avatar({ name, filled }: { name: string; filled?: boolean }) {
  const ink = useInk();
  return (
    <View style={[s.avatar, { borderColor: ink.hex, backgroundColor: filled ? ink.hex : C.ground }]}>
      <Text style={{ fontFamily: F.bold, color: filled ? C.ground : ink.hex }}>{(name || '?').charAt(0).toUpperCase()}</Text>
    </View>
  );
}

export function ListRow({ icon, title, hint, onPress }: { icon: string; title: string; hint?: string; onPress?: () => void }) {
  const ink = useInk();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={[s.listrow, { borderColor: ink.hex }]}>
      <Icon name={icon} />
      <T v="bold" style={{ flex: 1 }}>
        {title}
      </T>
      {hint ? <T v="muted">{hint}</T> : null}
    </Pressable>
  );
}

export const s = StyleSheet.create({
  btn: { minHeight: 50, borderRadius: 8, borderWidth: 2, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  notch: { position: 'absolute', top: '50%', marginTop: -7, width: 14, height: 14, borderRadius: 7, backgroundColor: C.ground },
  pill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 2, justifyContent: 'center' },
  card: { borderWidth: 2, borderRadius: 14, padding: 14, gap: 10 },
  input: { minHeight: 46, borderWidth: 2, borderRadius: 10, paddingHorizontal: 12, backgroundColor: C.card },
  switch: { width: 52, height: 30, borderRadius: 15, borderWidth: 2, padding: 2, justifyContent: 'center' },
  sheet: { backgroundColor: C.ground, borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 2, borderBottomWidth: 0, padding: 20, paddingTop: 12, paddingBottom: 36, maxHeight: '90%', gap: 14 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 2, borderRadius: 12, paddingRight: 8, paddingLeft: 2, paddingVertical: 2, backgroundColor: C.ground, alignSelf: 'flex-start' },
  tagAv: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  listrow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, borderBottomWidth: 2, borderStyle: 'dashed' },
});
