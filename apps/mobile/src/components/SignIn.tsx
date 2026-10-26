import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg from 'react-native-svg';
import { APP_INK, CAT, paper } from '@memory-bank/core';
import { supabase } from '@/lib/supabase';
import { F } from '@/lib/theme';
import { Shapes } from './Doodle';
import { Btn, Field, Note, Pill, Row } from './ui';

export function SignIn() {
  const [mode, setMode] = useState<'up' | 'in'>('up');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'error' | 'notice'; text: string } | null>(null);

  const submit = async () => {
    setBusy(true);
    setMsg(null);
    const res =
      mode === 'up'
        ? await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: name.trim() || undefined } } })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (res.error) setMsg({ kind: 'error', text: res.error.message });
    else if (mode === 'up' && !res.data.session) setMsg({ kind: 'notice', text: 'Check your email to confirm, then come back and sign in.' });
  };

  const cream = { ink: paper.ground, tint: paper.ground, ground: APP_INK.hex };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: APP_INK.hex }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 16, alignItems: 'center' }} keyboardShouldPersistTaps="handled">
          <Text style={{ fontFamily: F.mono, fontSize: 12, color: paper.ground, letterSpacing: 2 }}>MEMORY BANK · NO. 0001</Text>
          <Text style={{ fontFamily: F.bold, fontSize: 56, lineHeight: 54, color: paper.ground, textAlign: 'center' }}>{'ADMIT\nONE\nMORE'}</Text>
          <Svg width={140} height={122} viewBox={CAT.viewBox}>
            <Shapes shapes={CAT.head} colors={cream} />
            <Shapes shapes={CAT.box.map((s) => ({ ...s, fill: 'ink' as const }))} colors={cream} />
            <Shapes shapes={CAT.heart} colors={{ ...cream, ink: APP_INK.hex }} />
          </Svg>
          <Text style={{ fontFamily: F.regular, fontSize: 17, color: paper.ground, textAlign: 'center' }}>Keep the moments that never came with a ticket.</Text>

          <View style={{ width: '100%', backgroundColor: paper.ground, borderRadius: 18, padding: 18, gap: 14 }}>
            <Row>
              <Pill label="New here" on={mode === 'up'} onPress={() => setMode('up')} />
              <Pill label="I have an account" on={mode === 'in'} onPress={() => setMode('in')} />
            </Row>
            {mode === 'up' && <Field label="Your name" value={name} onChangeText={setName} placeholder="Sam" autoComplete="given-name" />}
            <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'up' ? 'new-password' : 'current-password'} />
            {msg && <Note kind={msg.kind}>{msg.text}</Note>}
            <Btn title={busy ? 'One sec…' : mode === 'up' ? 'Start my first memory bank' : 'Open my shelf'} onPress={submit} disabled={busy || !email || password.length < 6} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
