# iwards

Hold the stock. Get the gift card.

iwards rewards people for holding xStocks on Ink (AAPLx, NVDAx, TSLAx and more) with monthly gift cards and member perks. This repo is the landing page (a scroll story) and `/app`, where holders connect a wallet and claim.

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
- `app/lib/stocks.ts` — the xStocks featured on the page
- `public/logos/` — stock logos, `public/logo-mark.svg` — the logo mark
- `app/app/`, `app/api/` — the claim app and its API routes
- `lib/perks/` — tiers, prices and Ink balances; `lib/cryptorefills/` — gift card orders, paid in USDC on Base

## Launching the token

Claims are closed until `$IWARDS` exists. When it does, put its Ink contract address in `lib/perks/token.ts` (`IWARDS_TOKEN_CA`) and check its decimals. See `.env.example` for the keys real payouts need.
