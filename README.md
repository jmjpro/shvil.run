# shvil.run

One-page site for Shvil running coaching. Astro (static) on Cloudflare Workers with static assets, deployed with the Cloudflare CLI (`cf`).

- Hebrew at `/he/`, English at `/en/`.
- `/` picks the language in `src/worker.ts`: 1) saved choice (`lang` cookie, set by the language switch), 2) browser language (`Accept-Language`), 3) Hebrew.
- Themes: System (default), Light, Dark — saved in `localStorage`, applied before first paint.
- Text for both languages lives in `src/i18n.ts`. Brand: see the Shvil design system.
- Waiting list: the form posts to `/api/waitlist` (in `src/worker.ts`), which saves each sign-up in the `WAITLIST` KV namespace (one key per email, so repeats overwrite instead of duplicating). Spam protection: a hidden honeypot field, a same-origin check, server-side validation, and a rate limit of 5 sign-ups a minute per IP address (`SIGNUP_LIMIT`).
- Admin: `/admin` lists sign-ups and `/admin/waitlist.csv` downloads them. It only works behind Cloudflare Access: create a self-hosted Access application for `shvil.run/admin` (allow only your email), then put the team domain and the application's AUD tag in `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in `cloudflare.config.ts` and deploy. Until both are set, `/admin` answers 404.
- Fonts (Secular One, Heebo) are self-hosted from `src/assets/fonts/` (Hebrew and Latin subsets, woff2; SIL Open Font License), declared in `src/styles/fonts.css`. Share images: `public/og-he.png`, `public/og-en.png` (1200×630).

## Commands

    npm install
    npm run dev       # Astro dev server (no worker; open /he/ or /en/)
    npm run preview   # build + run the worker locally
    npm run build     # astro build, then write Cloudflare Build Output to .cloudflare/output/
    npm run deploy    # build + `cf deploy --prebuilt` (run `npx cf auth login` once)

Worker settings are in `cloudflare.config.ts` (it attaches the worker to shvil.run and www.shvil.run; www redirects to shvil.run). `wrangler.config.ts` only tells the bundler where the static files are (`dist/`).

Why the two-step build: `cf build` expects the @astrojs/cloudflare adapter, which a plain static Astro site doesn't use, so `npm run build` runs Wrangler's Build Output writer after `astro build` instead.
