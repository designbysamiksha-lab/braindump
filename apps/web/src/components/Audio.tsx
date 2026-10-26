import { useEffect, useRef, useState } from 'react';
import { Icon, Wave } from './Doodle';

/** Plays a voice note from a (signed) URL. */
export function AudioButton({ src, label = 'Play voice note', seed }: { src?: string; label?: string; seed?: string }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => ref.current?.pause(), []);
  const toggle = () => {
    if (!src) return;
    if (!ref.current) {
      ref.current = new Audio(src);
      ref.current.onended = () => setPlaying(false);
    }
    if (playing) {
      ref.current.pause();
      setPlaying(false);
    } else {
      ref.current.play();
      setPlaying(true);
    }
  };
  return (
    <span className="row" style={{ gap: 8 }}>
      <button
        type="button"
        aria-label={playing ? 'Pause' : label}
        onClick={toggle}
        disabled={!src}
        style={{ width: 44, height: 44, borderRadius: '50%', border: 'none', background: 'var(--ink)', color: 'var(--ground)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
      >
        <Icon name={playing ? 'pause' : 'play'} size={16} />
      </button>
      <Wave seed={seed ?? src ?? 'v'} />
    </span>
  );
}

/** Records a voice note in the browser and hands back the audio. */
export function VoiceRecorder({ onDone }: { onDone: (blob: Blob, ext: string, type: string) => void }) {
  const [state, setState] = useState<'idle' | 'recording' | 'done'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearInterval(timer.current), []);

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
      const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = r.mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: mime });
        const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        setPreview(URL.createObjectURL(blob));
        setState('done');
        onDone(blob, ext, mime.split(';')[0]);
      };
      r.start();
      rec.current = r;
      setSeconds(0);
      setState('recording');
      timer.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } catch {
      setError('The microphone is blocked. Allow it in your browser to record.');
    }
  };

  const stop = () => {
    window.clearInterval(timer.current);
    rec.current?.stop();
  };

  return (
    <div className="card row" style={{ gap: 12 }}>
      <button
        type="button"
        onClick={state === 'recording' ? stop : start}
        aria-label={state === 'recording' ? 'Stop recording' : 'Record a voice note'}
        style={{ width: 56, height: 56, borderRadius: '50%', border: 'none', background: 'var(--ink)', color: 'var(--ground)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}
      >
        <Icon name={state === 'recording' ? 'stop' : 'mic'} size={26} style={{ ['--ground' as string]: 'var(--ink)' }} />
      </button>
      <div className="stack" style={{ gap: 2, flex: 1 }}>
        <strong>{state === 'recording' ? `Recording… 0:${String(seconds).padStart(2, '0')}` : state === 'done' ? 'Voice note ready' : 'Say it out loud'}</strong>
        {state === 'done' && preview ? <audio src={preview} controls style={{ width: '100%', height: 32 }} /> : <span className="hand muted" style={{ fontSize: 17 }}>“it's 11pm and I'm still grinning…”</span>}
        {error && <span className="error">{error}</span>}
      </div>
    </div>
  );
}
