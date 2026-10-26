import { Pressable, View } from 'react-native';
import { COVERS, INK_LIST, KIND_BLURB, KIND_LABEL, type BankKind, type NewBankInput } from '@memory-bank/core';
import { C, F, useInk } from '@/lib/theme';
import { BankArt, Cover } from './Doodle';
import { Card, Field, Row, T } from './ui';
import { Text } from 'react-native';

/** Kind, ink, name, tagline and cover for a memory bank. Used when creating and in settings. */
export function BankFields({ value, onChange }: { value: NewBankInput; onChange: (v: NewBankInput) => void }) {
  const ink = useInk();
  const set = (p: Partial<NewBankInput>) => onChange({ ...value, ...p });
  return (
    <>
      <Card tinted style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <BankArt kind={value.kind} cover={value.cover} width={104} height={70} />
        <View style={{ flex: 1 }}>
          <T v="bold" style={{ fontSize: 19 }}>
            {value.name || 'Name it'}
          </T>
          <T v="hand" style={{ fontSize: 17 }}>
            {value.tagline || 'a little tagline'}
          </T>
          <T v="muted">
            {KIND_LABEL[value.kind]} · {value.is_personal ? 'just me' : 'shared'}
          </T>
        </View>
      </Card>

      <View>
        <T v="label">What kind of memory bank?</T>
        <Row gap={8}>
          {(['shoebox', 'corkboard', 'scrapbook'] as BankKind[]).map((k) => {
            const on = value.kind === k;
            return (
              <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => set({ kind: k })} style={{ flex: 1, borderWidth: 2, borderColor: ink.hex, borderRadius: 12, padding: 8, alignItems: 'center', gap: 2, backgroundColor: on ? ink.hex : C.card }}>
                <BankArt kind={k} cover={value.cover} width={60} height={40} color={on ? C.ground : undefined} />
                <Text style={{ fontFamily: F.bold, fontSize: 14, color: on ? C.ground : ink.hex }}>{KIND_LABEL[k]}</Text>
                <Text style={{ fontFamily: F.regular, fontSize: 11, color: on ? C.ground : ink.hex }}>{KIND_BLURB[k]}</Text>
              </Pressable>
            );
          })}
        </Row>
        <T v="hand" style={{ fontSize: 16, marginTop: 4 }}>
          you can switch this later in settings
        </T>
      </View>

      <View>
        <T v="label">Its ink: {INK_LIST.find((i) => i.key === value.ink)?.name}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {INK_LIST.map((i) => (
            <Pressable key={i.key} accessibilityRole="radio" accessibilityLabel={i.name} accessibilityState={{ checked: value.ink === i.key }} onPress={() => set({ ink: i.key })} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: i.hex, borderWidth: value.ink === i.key ? 3 : 0, borderColor: C.ground, shadowColor: i.hex, outlineColor: i.hex, outlineWidth: value.ink === i.key ? 2 : 0, outlineStyle: 'solid' }} />
          ))}
        </View>
        <T v="hand" style={{ fontSize: 16, marginTop: 4 }}>
          this whole bank, inside and out, wears this colour
        </T>
      </View>

      <Row>
        <Field label="Name" value={value.name} onChangeText={(t) => set({ name: t })} maxLength={60} placeholder="Goa Trip 2026" />
        <Field label="Tagline" hand value={value.tagline} onChangeText={(t) => set({ tagline: t })} maxLength={80} placeholder="sand in every pocket" />
      </Row>

      <View>
        <T v="label">Cover doodle</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {COVERS.map((c) => (
            <Pressable key={c} accessibilityRole="radio" accessibilityLabel={c} accessibilityState={{ checked: value.cover === c }} onPress={() => set({ cover: c })} style={{ width: 52, height: 52, borderRadius: 10, borderWidth: 2, borderColor: ink.hex, backgroundColor: value.cover === c ? ink.tint : C.card, alignItems: 'center', justifyContent: 'center' }}>
              <Cover name={c} size={30} />
            </Pressable>
          ))}
        </View>
      </View>
    </>
  );
}
