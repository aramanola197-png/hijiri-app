# Nigeria Hijri — Website

Official Nigerian Hijri date based on Sultan of Sokoto / National Moonsighting Committee declarations.

**Official X account:** https://x.com/moonsightingng

## What it does

- Live Nigerian time (`Africa/Lagos`)
- Hijri date with **Maghrib boundary** (not midnight)
- Seeded with confirmed **1 Rajab 1448 AH = 11 December 2026**
- Admin page: paste official post text (+ optional URL)
- “Why this date?” explanation
- White Days (13–15)
- Never uses a global calculated calendar as “official Nigeria”

## How to use

1. Open `index.html` in a browser (or host the folder on any static host).
2. For a new month: open https://x.com/moonsightingng → copy the official declaration text → **Admin** → paste → Save.
3. Optional: paste the post URL as the source link.

## Host anywhere free

- Netlify, Cloudflare Pages, GitHub Pages, Vercel — just upload this folder.
- No server required. Anchors are stored in the browser (`localStorage`).

## Files

```
index.html          Home
admin/index.html    Paste official announcement
css/style.css
js/engine.js        Date engine + parser
js/app.js
js/admin.js
```
