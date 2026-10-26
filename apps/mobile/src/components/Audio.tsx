import { useEffect, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { C, useInk } from '../lib/theme';
import { Icon } from './Doodle';
import { Card, T } from './ui';

function Wave({ seed }: { seed: string }) {
  const ink = useInk();
  let h = 7;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 26 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 18 }, (_, i) => (
        <View key={i} style={{ width: 2, borderRadius: 1, height: 4 + ((h * (i + 3) * 17) % 22), backgroundColor: ink.hex }} />
      ))}
    </View>
  );
}

/** Plays a voice note from a (signed) URL. */
export function AudioButton({ src, seed = 'v', label = 'Play voice note' }: { src?: string; seed?: string; label?: string }) {
  const ink = useInk();
  const player = useAudioPlayer(src ? { uri: src } : null);
  const status = useAudioPlayerStatus(player);
  const toggle = () => {
    if (!src) return;
    if (status.playing) player.pause();
    else {
      if (status.didJustFinish || (status.duration && status.currentTime >= status.duration)) player.seekTo(0);
      player.play();
    }
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={status.playing ? 'Pause' : label} onPress={toggle} disabled={!src} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: ink.hex, alignItems: 'center', justifyContent: 'center', opacity: src ? 1 : 0.5 }}>
        <Icon name={status.playing ? 'pause' : 'play'} size={16} color={C.ground} />
      </Pressable>
      <Wave seed={seed} />
    </View>
  );
}

/** Records a voice note; hands back the local file uri. */
export function VoiceRecorder({ onDone }: { onDone: (uri: string) => void }) {
  const ink = useInk();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder);
  const [done, setDone] = useState(false);

  useEffect(() => {
    (async () => {
      const status = await AudioModule.requestRecordingPermissionsAsync();
      if (!status.granted) Alert.alert('Microphone is off', 'Allow the microphone in Settings to record voice notes.');
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
    })();
  }, []);

  const start = async () => {
    setDone(false);
    await recorder.prepareToRecordAsync();
    recorder.record();
  };
  const stop = async () => {
    await recorder.stop();
    if (recorder.uri) {
      setDone(true);
      onDone(recorder.uri);
    }
  };
  const secs = Math.floor((state.durationMillis ?? 0) / 1000);

  return (
    <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={state.isRecording ? 'Stop recording' : 'Record a voice note'} onPress={state.isRecording ? stop : start} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: ink.hex, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={state.isRecording ? 'stop' : 'mic'} size={26} color={C.ground} ground={ink.hex} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <T v="bold">{state.isRecording ? `Recording… 0:${String(secs).padStart(2, '0')}` : done ? 'Voice note ready' : 'Say it out loud'}</T>
        <T v="hand" style={{ fontSize: 17, color: C.muted }}>
          {done ? 'tap the mic to record again' : '“it\'s 11pm and I\'m still grinning…”'}
        </T>
      </View>
    </Card>
  );
}
