import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import {
  KIND_LABEL,
  api,
  isSealedCapsule,
  monthYear,
  songSearchUrl,
  toScrapbookPages,
  type Bank,
  type Keepsake,
  type Layer,
} from '@memory-bank/core';
import { supabase } from '../lib/supabase';
import { errorText, useLoad } from '../lib/hooks';
import { BankArt, Icon } from '../components/Doodle';
import { KeepsakeCard } from '../components/KeepsakeCard';
import { BackLink, Loading } from '../components/Layout';
import { inkVars, NameTag } from '../components/InkScope';

type Size = 'a4' | 'a5';
const PAGE_PX: Record<Size, { w: number; h: number; per: number }> = {
  a4: { w: 794, h: 1123, per: 4 },
  a5: { w: 559, h: 794, per: 2 },
};

interface BankBundle {
  bank: Bank;
  keepsakes: Keepsake[];
  layers: Record<string, Layer[]>;
  names: Record<string, string>;
}

function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'memory';
}

async function loadBundle(bank: Bank): Promise<BankBundle> {
  const [keepsakes, members] = await Promise.all([api.listKeepsakes(supabase, bank.id), api.listMembers(supabase, bank.id)]);
  const open = keepsakes.filter((k) => !isSealedCapsule(k));
  const layerLists = await Promise.all(open.map((k) => api.listLayers(supabase, k.id)));
  return {
    bank,
    keepsakes: open,
    layers: Object.fromEntries(open.map((k, i) => [k.id, layerLists[i]])),
    names: Object.fromEntries(members.map((m) => [m.user_id, m.profile?.display_name ?? 'Someone'])),
  };
}

export function Download() {
  const [params] = useSearchParams();
  const { data: shelf, loading } = useLoad(() => api.listShelf(supabase), []);
  const [scope, setScope] = useState<string>(params.get('bank') ?? 'all');
  const [mode, setMode] = useState<'pdf' | 'files'>('pdf');
  const [size, setSize] = useState<Size>('a5');
  const [bundles, setBundles] = useState<BankBundle[] | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [qrs, setQrs] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!shelf) return;
    const chosen = scope === 'all' ? shelf : shelf.filter((b) => b.id === scope);
    setBundles(null);
    (async () => {
      try {
        const b = await Promise.all(chosen.map((s) => loadBundle(s)));
        const paths = b.flatMap((x) => x.keepsakes.flatMap((k) => api.mediaPathsOf(k, x.layers[k.id])));
        setUrls(await api.signedUrls(supabase, paths));
        const codes: Record<string, string> = {};
        for (const x of b)
          for (const k of x.keepsakes)
            if (k.voice_path || k.song_title || x.layers[k.id].some((l) => l.kind === 'voice'))
              codes[k.id] = await QRCode.toDataURL(k.voice_path || !k.song_title ? `${window.location.origin}/k/${k.id}` : k.song_url || songSearchUrl(k.song_title, k.song_artist), { margin: 0, width: 140 });
        setQrs(codes);
        setBundles(b);
      } catch (e) {
        setError(errorText(e));
      }
    })();
  }, [shelf, scope]);

  const total = bundles?.reduce((n, b) => n + b.keepsakes.length, 0) ?? 0;
  const page = PAGE_PX[size];
  const pageCount = bundles?.reduce((n, b) => n + 1 + Math.ceil(b.keepsakes.length / page.per), 0) ?? 0;
  const title = scope === 'all' ? 'all-my-memories' : slug(bundles?.[0]?.bank.name ?? 'memory-bank');

  const save = (blob: Blob, name: string) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };

  const makePdf = async () => {
    if (!pagesRef.current) return;
    await document.fonts.ready;
    const nodes = Array.from(pagesRef.current.querySelectorAll<HTMLElement>('[data-page]'));
    const pdf = new jsPDF({ format: size, unit: 'mm', orientation: 'portrait' });
    const w = pdf.internal.pageSize.getWidth();
    const h = pdf.internal.pageSize.getHeight();
    for (let i = 0; i < nodes.length; i++) {
      setStatus(`Laying out page ${i + 1} of ${nodes.length}…`);
      const png = await toPng(nodes[i], { pixelRatio: 2, cacheBust: true });
      if (i > 0) pdf.addPage(size, 'portrait');
      pdf.addImage(png, 'PNG', 0, 0, w, h);
    }
    save(pdf.output('blob'), `${title}-scrapbook-${size.toUpperCase()}.pdf`);
  };

  const makeZip = async () => {
    if (!bundles || !pagesRef.current) return;
    await document.fonts.ready;
    const zip = new JSZip();
    let done = 0;
    for (const b of bundles) {
      const folder = zip.folder(slug(b.bank.name))!;
      for (const k of b.keepsakes) {
        done++;
        setStatus(`Packing keepsake ${done} of ${total}…`);
        const sub = folder.folder(`${k.happened_on}-${slug(k.title)}`)!;
        const card = pagesRef.current.querySelector<HTMLElement>(`[data-card="${k.id}"]`);
        if (card) sub.file(`${slug(k.title)}-as-made.png`, (await toPng(card, { pixelRatio: 3, cacheBust: true })).split(',')[1], { base64: true });
        const layers = b.layers[k.id];
        const media: [string, string][] = [
          ...k.photo_paths.map((p, i) => [p, `photo-${i + 1}`] as [string, string]),
          ...(k.voice_path ? [[k.voice_path, `voice-note-${slug(b.names[k.author_id ?? ''] ?? 'someone')}`] as [string, string]] : []),
          ...layers.filter((l) => l.media_path).map((l, i) => [l.media_path!, `${l.kind}-${i + 1}-${slug(b.names[l.author_id ?? ''] ?? 'someone')}`] as [string, string]),
        ];
        for (const [path, name] of media) {
          const u = urls[path];
          if (!u) continue;
          const blob = await (await fetch(u)).blob();
          sub.file(`${name}.${path.split('.').pop()}`, blob);
        }
        const lines = [
          k.title,
          `${k.happened_on} · ${b.bank.name} · made by ${b.names[k.author_id ?? ''] ?? 'someone'}`,
          '',
          k.note,
          k.song_title ? `Song: ${k.song_title}${k.song_artist ? ' · ' + k.song_artist : ''}  ${k.song_url || songSearchUrl(k.song_title, k.song_artist)}` : '',
          ...layers.filter((l) => l.kind === 'note').map((l) => `\n${b.names[l.author_id ?? ''] ?? 'Someone'}: ${l.body}`),
        ].filter((x, i) => x || i < 3);
        sub.file('notes.txt', lines.join('\n'));
      }
    }
    setStatus('Zipping it up…');
    save(await zip.generateAsync({ type: 'blob' }), `${title}.zip`);
  };

  const run = async () => {
    setError(null);
    try {
      await (mode === 'pdf' ? makePdf() : makeZip());
      setStatus('Done! Check your downloads.');
    } catch (e) {
      setError(errorText(e));
      setStatus(null);
    }
  };

  if (loading && !shelf) return <Loading />;

  return (
    <div className="page narrow stack">
      <BackLink to="/me" label="Me" />
      <h1>Take your memories home</h1>

      <div className="field">
        <span className="label">Which memory bank?</span>
        <div className="row wrap" role="radiogroup" aria-label="Memory bank">
          {shelf?.map((b) => (
            <button key={b.id} type="button" role="radio" aria-checked={scope === b.id} className="pill" style={inkVars(b.ink, false)} onClick={() => setScope(b.id)}>
              {b.name}
            </button>
          ))}
          <button type="button" role="radio" aria-checked={scope === 'all'} className="pill" style={{ borderStyle: 'dashed' }} onClick={() => setScope('all')}>
            All of them
          </button>
        </div>
      </div>

      <div className="grid2" role="radiogroup" aria-label="Download as">
        <button type="button" role="radio" aria-checked={mode === 'pdf'} className="choice" onClick={() => setMode('pdf')}>
          <BankArt kind="scrapbook" cover="heart" width={46} height={32} />
          <strong>Scrapbook PDF</strong>
          <span className="sub">ready to print or keep</span>
        </button>
        <button type="button" role="radio" aria-checked={mode === 'files'} className="choice" onClick={() => setMode('files')}>
          <Icon name="download" size={32} />
          <strong>Every memory</strong>
          <span className="sub">all the files, one zip</span>
        </button>
      </div>

      {mode === 'pdf' ? (
        <>
          <div className="field">
            <span className="label">Page size</span>
            <div className="grid2" role="radiogroup" aria-label="Page size">
              <button type="button" role="radio" aria-checked={size === 'a4'} className="choice" onClick={() => setSize('a4')}><strong>A4</strong><span className="sub">big and roomy</span></button>
              <button type="button" role="radio" aria-checked={size === 'a5'} className="choice" onClick={() => setSize('a5')}><strong>A5</strong><span className="sub">journal size</span></button>
            </div>
          </div>
          <p className="notice">
            Shoeboxes and corkboards become a scrapbook too, laid out page by page in date order, with everyone's name tags. Voice notes
            and songs get a small QR code so they still play.
          </p>
        </>
      ) : (
        <p className="notice">
          Each ticket, polaroid and postcard as an image that looks exactly like it does in the bank, plus the original photos and
          videos, voice notes named by who recorded them, and a notes file with everyone's words and links to the songs. Songs
          themselves can't be included, only their links.
        </p>
      )}

      {error && <div className="error">{error}</div>}
      {status && <div className="notice">{status}</div>}
      <button type="button" className="btn wide" disabled={!bundles || !total} onClick={run}>
        <Icon name="download" style={{ color: '#F5EFE3', ['--ground' as string]: 'var(--ink)' }} />
        {!bundles ? 'Gathering your memories…' : !total ? 'Nothing to download yet' : mode === 'pdf' ? `Download scrapbook PDF (${pageCount} pages)` : `Download everything (${total} keepsakes)`}
      </button>

      {/* Off-screen pages used to draw the PDF and the keepsake images */}
      <div ref={pagesRef} aria-hidden style={{ position: 'fixed', left: -20000, top: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
        {bundles?.map((b) => (
          <div key={b.bank.id} style={inkVars(b.bank.ink)}>
            <div data-page style={{ width: page.w, height: page.h, background: '#F5EFE3', padding: 48, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 18, textAlign: 'center', border: '10px solid var(--ink)' }}>
              <BankArt kind={b.bank.kind} cover={b.bank.cover} width={page.w * 0.5} height={page.w * 0.33} />
              <div style={{ fontSize: size === 'a4' ? 54 : 40, fontWeight: 800, lineHeight: 1 }}>{b.bank.name}</div>
              {b.bank.tagline && <div className="hand" style={{ fontSize: 26 }}>{b.bank.tagline}</div>}
              <div className="mono">{KIND_LABEL[b.bank.kind].toUpperCase()} · {b.keepsakes.length} KEEPSAKES</div>
            </div>
            {toScrapbookPages(b.keepsakes, page.per).map((p, i) => (
              <div key={i} data-page style={{ width: page.w, height: page.h, background: '#FBF7EE', position: 'relative', padding: '36px 36px 36px 64px', display: 'flex', flexDirection: 'column', gap: 22, overflow: 'hidden' }}>
                <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 26, background: 'var(--tint)', borderRight: '2px dashed var(--ink)' }} />
                <div className="mono">{p.label}</div>
                {p.items.map((k, j) => (
                  <div key={k.id} style={{ display: 'flex', gap: 16, alignItems: 'flex-start', flexDirection: j % 2 ? 'row-reverse' : 'row' }}>
                    <div data-card={k.id} style={{ padding: 6, transform: `rotate(${j % 2 ? 2 : -2}deg)` }}>
                      <KeepsakeCard k={k} urls={urls} width={size === 'a4' ? 300 : 240} />
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 0 }}>
                      <NameTag name={b.names[k.author_id ?? ''] ?? 'Someone'} />
                      {k.note && <div className="hand" style={{ fontSize: 18 }}>{k.note}</div>}
                      {b.layers[k.id].filter((l) => l.kind === 'note').slice(0, 2).map((l) => (
                        <div key={l.id} className="hand" style={{ fontSize: 16 }}>“{l.body}” · {b.names[l.author_id ?? ''] ?? 'someone'}</div>
                      ))}
                      {qrs[k.id] && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <img src={qrs[k.id]} width={64} height={64} alt="" />
                          <span className="small">{k.song_title && !k.voice_path ? `scan to play ${k.song_title}` : 'scan to hear the voice notes'}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                <div className="mono" style={{ position: 'absolute', right: 28, bottom: 20 }}>{monthYear(p.items[0].happened_on)} · {b.bank.name}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
