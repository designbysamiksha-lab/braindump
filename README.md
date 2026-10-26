# Memory Bank

Keep the moments that never came with a ticket. Make a ticket, postcard, polaroid, boarding pass, wristband or time capsule for any memory, add voice notes, photos and the song of the moment, and keep it in a memory bank: a **shoebox**, a **corkboard** or a **scrapbook**, just for you or shared with your people.

This repo has two apps that share one backend:

| | What | Tech |
| --- | --- | --- |
| `apps/web` | The full website | React + Vite |
| `apps/mobile` | The iPhone and Android app | React Native + Expo (SDK 58) |
| `packages/core` | Colours, doodles, types and every Supabase call, shared by both | TypeScript |
| `supabase/migrations` | The database, security rules and storage | Postgres on Supabase |

Everything here runs on free tiers: Supabase (database, sign in, file storage), Vercel or Netlify (website) and Expo Go (try the app on your phone).

---

## 1. Set up Supabase (about 5 minutes)

1. Create a free account at [supabase.com](https://supabase.com) and make a **new project**.
2. Open **SQL Editor → New query**, paste everything from `supabase/migrations/0001_init.sql`, and press **Run**. This creates the tables, the security rules, the 5 hour edit window and the private `media` bucket for photos, videos and voice notes.
3. Open **Authentication → Sign In / Providers → Email** and make sure email is on.
   - While you are testing, you can turn off **Confirm email** so new accounts can sign in straight away. Turn it back on before you share the app widely.
4. Open **Authentication → URL Configuration** and add your website address (for example `http://localhost:5173` while testing, and later your Vercel address) to **Site URL** and **Redirect URLs**.
5. Open **Project Settings → API** (or **Connect**) and copy the **Project URL** and the **publishable key**. You'll paste these into both apps.

## 2. Run the website

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
cp apps/web/.env.example apps/web/.env      # then paste your Supabase URL and publishable key
npm run web                                  # opens http://localhost:5173
```

### Put it online for free (Vercel)

1. Push this repo to GitHub, then go to [vercel.com](https://vercel.com) → **Add New → Project** and import it.
2. Set **Root Directory** to `apps/web`. Vercel picks Vite automatically.
3. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
4. Deploy. `apps/web/vercel.json` already makes links like `/join/abc123` work.
5. Add the new address to Supabase's URL Configuration (step 1.4).

## 3. Run the app on your phone

1. Install **Expo Go** from the App Store or Google Play.
2. Then:

```bash
cp apps/mobile/.env.example apps/mobile/.env   # Supabase URL + key, and your website address for invite links
npm run mobile                                  # scan the QR code with your phone camera (iPhone) or Expo Go (Android)
```

When you're ready for the App Store or Google Play, Expo's free EAS tier can build and submit it: `npx eas-cli@latest build`.

---

## What's built

- **Sign up and sign in** with email and password.
- **The shelf** with All / Just me / Shared, an "On this day" strip, and the cat: tap it, it peeks up for a second, then pops out a random memory.
- **New memory bank:** pick shoebox, corkboard or scrapbook, an ink colour (the whole bank wears it), a name, a tagline and a cover doodle. Banks start as **Just for me**; switch that off to get an invite link.
- **Inside a bank:**
  - Shoebox and corkboard are big surfaces that scroll both ways. On the website you can drag your own keepsakes around (admins can move any).
  - Scrapbooks flip page by page.
  - Every keepsake carries a name tag for who added it.
- **Make a keepsake in 3 steps:** format and era, then design (words, date, paper, stamp, how well loved), then the story (voice note, song link, photos and videos, a little writing prompt). The preview updates as you type.
- **The back of a keepsake:** anyone in the bank can add their side (a note, a voice note, a photo or a stamp).
- **5 hour edit window:** you can edit your own keepsake for 5 hours, then it's sealed like real ink. This is enforced by the database, not just the screen.
- **Removing things gently:**
  - Hide anything from your side only.
  - Remove your own keepsake for everyone. If others added to its back, they keep a faded copy.
- **Settings and people:**
  - Change the kind, ink, name and cover any time.
  - WhatsApp style admins: promote or demote people, "make everyone admin", "only admins change cover and ink", pause a bank, remove people.
- **Step out** of a bank: keep a read-only copy or delete it from your side, and optionally remove what you added. If the last admin leaves, the longest standing member becomes admin.
- **On this day:** keepsakes from today's date in earlier years. Paused banks and sealed time capsules stay quiet.
- **Download:**
  - A **scrapbook PDF** in A4 or A5 (shoeboxes and corkboards are laid out as a scrapbook too, with QR codes so voice notes and songs still play).
  - **Every memory as a zip:** each keepsake as an image exactly as it looks, plus original photos, videos, voice notes and a notes file.

### Good to know

- Songs are saved as links (Spotify, Apple Music, or a search link). The audio itself can't be stored or downloaded because of copyright.
- In the phone app you can make the scrapbook PDF and share it. The full zip download is on the website for now.
- Dragging keepsakes around a shoebox or corkboard is on the website for now. In the app you scroll and tap.
- The app icon and splash screen are still Expo's placeholders. Swap in your own at `apps/mobile/assets`.

## Project map

```
packages/core/src
  tokens.ts     inks, paper colours, fonts, cover list
  doodles.ts    every line doodle as path data (used by web SVG and app SVG)
  helpers.ts    edit window, dates, scrapbook pagination, formats
  api.ts        all Supabase reads and writes
apps/web/src
  pages/        Shelf, NewBank, Bank, CreateKeepsake, Keepsake, BankSettings, Join, OnThisDay, Me, Download
  components/   Doodle, KeepsakeCard, Cat, Audio (record + play), Layout
apps/mobile/src
  app/          expo-router screens (index = shelf, bank/[id], keepsake/[id], new, on-this-day, me, download, join/[code])
  components/   the same pieces in React Native
supabase/migrations/0001_init.sql
```

Handy commands: `npm run typecheck` checks all three packages, and `npm run web:build` builds the site.
