import {
  COVER_SHAPES,
  KIND_LABEL,
  KIND_SHAPES,
  ink as inkOf,
  isSealedCapsule,
  monthYear,
  paper,
  stubDate,
  toScrapbookPages,
  type Bank,
  type Keepsake,
  type Shape,
} from '@memory-bank/core';

export type PageSize = 'a4' | 'a5';
export const PAGE_PT: Record<PageSize, { w: number; h: number; per: number }> = {
  a4: { w: 595, h: 842, per: 4 },
  a5: { w: 420, h: 595, per: 2 },
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

function paths(shapes: Shape[], ink: string, tint: string) {
  return shapes
    .map((s) => {
      const fill = s.fill === 'ink' ? ink : s.fill === 'tint' ? tint : s.fill === 'ground' ? paper.ground : 'none';
      const stroke = s.stroke === 'none' ? 'none' : s.stroke === 'ground' ? paper.ground : ink;
      return `<path d="${s.d}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${s.dash ? ` stroke-dasharray="${s.dash}"` : ''}/>`;
    })
    .join('');
}

function bankArt(bank: Bank, w: number) {
  const i = inkOf(bank.ink);
  const k = KIND_SHAPES[bank.kind];
  return `<svg width="${w}" height="${(w * 2) / 3}" viewBox="0 0 120 80">${paths(k.shapes, i.hex, i.tint)}<g transform="translate(${k.cover.x} ${k.cover.y}) scale(${k.cover.size / 40})">${paths(COVER_SHAPES[bank.cover] ?? COVER_SHAPES.heart, i.hex, i.tint)}</g></svg>`;
}

function card(k: Keepsake, urls: Record<string, string>, w: number) {
  const date = stubDate(k.happened_on);
  const kicker = esc((k.kicker || k.title).toUpperCase());
  const first = k.photo_paths.find((p) => !/\.(mp4|mov|webm|m4v|3gp)$/i.test(p));
  const photo = first ? urls[first] : '';
  const box = `background:var(--paper);border:2px solid var(--ink);color:var(--ink);width:${w}px;`;
  switch (k.format) {
    case 'polaroid':
      return `<div style="${box}padding:6px 6px 28px;position:relative"><div style="aspect-ratio:1;border:2px solid var(--ink);background:var(--tint);${photo ? `background-image:url('${photo}');background-size:cover;background-position:center` : ''}"></div><div class="hand" style="position:absolute;left:8px;bottom:4px;font-size:15px">${esc(k.title)}</div></div>`;
    case 'postcard':
      return `<div style="${box}padding:10px;border-radius:4px"><div style="font-size:9px;font-weight:800;letter-spacing:1.5px">POSTCARD${k.kicker ? ' · ' + esc(k.kicker.toUpperCase()) : ''}</div>${k.big_text ? `<div style="font-size:12px;font-weight:800;margin-top:4px">${esc(k.big_text)}</div>` : ''}<div class="hand" style="font-size:18px;margin:4px 0">${esc(k.title)}</div><div class="mono">${date}</div></div>`;
    case 'song':
      return `<div style="${box}padding:10px;border-radius:6px;display:flex;gap:10px;align-items:center"><span style="width:54px;height:54px;border-radius:50%;background:var(--ink);box-shadow:inset 0 0 0 18px var(--ink),inset 0 0 0 27px var(--tint);flex-shrink:0"></span><div><div style="font-size:9px;font-weight:800;letter-spacing:1.5px">NOW PLAYING</div><div style="font-size:17px;font-weight:800">${esc(k.song_title ?? '')}</div>${k.song_artist ? `<div style="font-size:11px">${esc(k.song_artist)}</div>` : ''}<div class="hand">${esc(k.title)}</div></div></div>`;
    case 'voice':
      return `<div style="${box}padding:8px;border-radius:12px"><div style="background:var(--tint);border:2px solid var(--ink);border-radius:6px;padding:4px 8px"><div style="font-size:9px;font-weight:800;letter-spacing:1.5px">SIDE A · ${date}</div><div class="hand" style="font-size:17px">${esc(k.title)}</div></div><div style="margin:8px 18px 0;height:30px;border:2px solid var(--ink);border-radius:15px"></div></div>`;
    case 'boarding_pass':
      return `<div style="${box}border-radius:6px;overflow:hidden"><div style="background:var(--ink);color:${paper.ground};padding:5px 8px;font-size:9px;font-weight:800;letter-spacing:1.5px">BOARDING PASS · ${kicker}</div><div style="padding:6px 8px 0;font-size:22px;font-weight:800">${esc(k.big_text)}</div><div class="mono" style="padding:0 8px 8px">${date}${k.detail ? ' · ' + esc(k.detail.toUpperCase()) : ''}</div></div>`;
    case 'wristband':
      return `<div style="${box}border-radius:24px;padding:8px 14px;display:flex;gap:8px;align-items:center"><span style="width:18px;height:18px;border-radius:50%;background:var(--ink)"></span><div><div style="font-size:14px;font-weight:800">${esc(k.big_text)}</div><div style="font-size:9px;font-weight:800">${kicker} · ${date}</div></div></div>`;
    default:
      return `<div style="${box}border-radius:6px;display:flex;min-height:90px"><div style="flex:1;padding:8px 10px;display:flex;flex-direction:column;justify-content:space-between"><div style="font-size:9px;font-weight:800;letter-spacing:1.5px">${kicker}</div><div style="font-size:24px;font-weight:800;line-height:1">${esc(k.big_text || 'ADMIT ONE')}</div><div class="mono">${date}${k.detail ? ' · ' + esc(k.detail.toUpperCase()) : ''}</div></div><div style="width:30px;border-left:2px dashed var(--ink)"></div></div>`;
  }
}

/** Any bank, laid out as scrapbook pages, ready for expo-print. */
export function scrapbookHtml(bank: Bank, keepsakes: Keepsake[], names: Record<string, string>, urls: Record<string, string>, size: PageSize) {
  const i = inkOf(bank.ink);
  const p = PAGE_PT[size];
  const open = keepsakes.filter((k) => !isSealedCapsule(k));
  const cardW = size === 'a4' ? 250 : 190;
  const pages = toScrapbookPages(open, p.per)
    .map(
      (pg) => `<section class="page leaf"><div class="spine"></div><div class="mono">${pg.label}</div>${pg.items
        .map(
          (k, j) =>
            `<div class="item" style="flex-direction:${j % 2 ? 'row-reverse' : 'row'}"><div style="transform:rotate(${j % 2 ? 2 : -2}deg)">${card(k, urls, cardW)}</div><div class="side"><span class="tag">${esc(names[k.author_id ?? ''] ?? 'Someone')}</span>${k.note ? `<div class="hand">“${esc(k.note)}”</div>` : ''}${k.song_title && k.format !== 'song' ? `<div class="small">♪ ${esc(k.song_title)}${k.song_artist ? ' · ' + esc(k.song_artist) : ''}</div>` : ''}</div></div>`,
        )
        .join('')}<div class="mono foot">${monthYear(pg.items[0].happened_on)} · ${esc(bank.name)}</div></section>`,
    )
    .join('');

  return `<!doctype html><html><head><meta charset="utf-8"><link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,800&family=Gochi+Hand&family=Space+Mono&display=swap" rel="stylesheet"><style>
  @page { size: ${p.w}pt ${p.h}pt; margin: 0; }
  :root { --ink: ${i.hex}; --tint: ${i.tint}; --paper: ${paper.ground}; }
  * { box-sizing: border-box; } body { margin: 0; font-family: 'Bricolage Grotesque', sans-serif; color: var(--ink); }
  .page { width: ${p.w}pt; height: ${p.h}pt; page-break-after: always; position: relative; overflow: hidden; }
  .cover { background: ${paper.ground}; border: 10px solid var(--ink); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; text-align: center; padding: 30px; }
  .leaf { background: ${paper.card}; padding: 28px 24px 28px 50px; display: flex; flex-direction: column; gap: 18px; }
  .spine { position: absolute; left: 0; top: 0; bottom: 0; width: 22px; background: var(--tint); border-right: 2px dashed var(--ink); }
  .item { display: flex; gap: 12px; align-items: flex-start; }
  .side { display: flex; flex-direction: column; gap: 6px; flex: 1; }
  .tag { align-self: flex-start; border: 2px solid var(--ink); border-radius: 12px; padding: 1px 8px; font-size: 11px; font-weight: 600; }
  .hand { font-family: 'Gochi Hand', cursive; font-size: 15px; }
  .mono { font-family: 'Space Mono', monospace; font-size: 10px; }
  .small { font-size: 11px; }
  .foot { position: absolute; right: 20px; bottom: 14px; }
  </style></head><body>
  <section class="page cover">${bankArt(bank, p.w * 0.5)}<div style="font-size:${size === 'a4' ? 46 : 34}px;font-weight:800;line-height:1">${esc(bank.name)}</div>${bank.tagline ? `<div class="hand" style="font-size:22px">${esc(bank.tagline)}</div>` : ''}<div class="mono">${KIND_LABEL[bank.kind].toUpperCase()} · ${open.length} KEEPSAKES</div></section>
  ${pages}
  </body></html>`;
}
