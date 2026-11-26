# bwards

Hold the stock. Get the gift card.

Bwards rewards people for holding stock tokens on Base (AAPLc, NVDAc, TSLAc and more) with monthly gift cards and member perks. This repo is the landing site: a scroll story built with Next.js.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Where things are

- `app/page.tsx` — page markup and all copy
- `app/tidewell/engine.ts` — the scroll and intro animations
- `app/tidewell/assets.ts` — stock cards, pixel icons, camera image
- `app/lib/stocks.ts` — Coinbase stock token addresses on Base
- `public/logos/` — stock logos, `public/logo-mark.svg` — the Bwards mark
