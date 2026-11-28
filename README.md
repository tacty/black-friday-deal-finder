# DealSleuth — Black Friday 2026 Deal Finder

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/tacty/black-friday-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/tacty/black-friday-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

A Black Friday deal finder that runs entirely in the browser from static files.
48 real Black Friday 2026 deals from Amazon, Best Buy, Walmart, Target, Apple
and Disney+, each checked on 28 Nov 2026 against a named deal roundup, with
sale price, usual price, discount, a store link, the check time, and an honest
verdict on whether the cut is real.

## What it does

- **All deals board** — 48 listings across 10 categories (Audio, TV, Computing,
  Gaming, Home, Kitchen, Toys, Wearables, Smart home, Streaming) with live
  totals: deal count, average discount, deepest cut, total savings.
- **Search & filters that work** — full-text search, category chips, store
  filter, minimum-discount filter, and sorting by biggest % off, most dollars
  saved, lowest price, or name.
- **Best of the best** — only deals rated NEW LOW or STRONG DEAL, biggest
  discount first; routine sales are left out.
- **Honest verdict on every deal** — NEW LOW (lowest price seen), STRONG DEAL
  (a deep real cut), or ROUTINE SALE (a small cut off an inflated list price).
  The routine ones are shown, not hidden.
- **Same product, every store** — AirPods Pro 3 at Amazon, Walmart and Best
  Buy, the M5 MacBook Air at Amazon and Best Buy: each card says where else
  it is sold, and the detail page lines the stores up so the cheapest is
  obvious.
- **Deal detail pages** — hash routes (`#/deal/<id>`) with the full price
  history, the source that reported the price, and the cross-store table.
- **Saved deals** — star a deal to keep it in this browser only (localStorage);
  nothing leaves the device. Works on desktop and on a phone.

## How prices were checked

Every price was read on 28 Nov 2026, 01:00 UTC, from a deal roundup that names
the store: The Shortcut, TradingView/Benzinga, Fox News deals,
TechResearchOnline, BeeBulletin, Product Bible, Medium's Black Friday roundup,
and the Walmart Black Friday ad as transcribed by Weekly Ad Hunters. Each card
names its source and check time. No price was invented; where a source gave no
usual price, the deal is not listed. Prices move fast over Black Friday weekend,
so the site tells shoppers to confirm the price on the store page before buying.

## Run it

```sh
node serve.ts        # serves app/ at http://localhost:8080
```

Open `app/index.html` directly in a browser also works. There is no build step;
the board is plain HTML, CSS and ES modules, and all data lives in `app/data.js`.

## Hand-in

`main.ts` copies `app/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`)
and writes `dossier.json` with the kit's vendored `vendor/makefun-frontend.ts`.

## Support

If this entry wins a prize, the payout wallet is:

- Wallet (Solana): `8muodSLymFUxtKZi7r3Bb9uR2fHdj61naiViryKdWyjc`
- Referral code: `kwg9khhh`
