# shvil.run

One-page site for Shvil running coaching. Astro (static) on Cloudflare Workers with static assets.

- Hebrew at `/he/`, English at `/en/`.
- `/` picks the language in `src/worker.ts`: 1) saved choice (`lang` cookie, set by the language switch), 2) browser language (`Accept-Language`), 3) Hebrew.
- Themes: System (default), Light, Dark — saved in `localStorage`, applied before first paint.
- Text for both languages lives in `src/i18n.ts`. Brand: see the Shvil design system.
- Waiting list: the form opens a ready-to-send email to run@shvil.run (no server yet).

## Commands

    npm install
    npm run dev       # Astro dev server
    npm run preview   # build + run the worker locally (wrangler dev)
    npm run deploy    # build + deploy to Cloudflare (needs `npx wrangler login` once)

`wrangler.jsonc` attaches the worker to shvil.run and www.shvil.run (www redirects to shvil.run).
