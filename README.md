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

## Sign-up emails

Each new sign-up sends two emails, after the sign-up is saved (a failed email never loses a sign-up):

- **To you** (`NOTIFY_TO` in `cloudflare.config.ts`): name, email, goal, language, country and time. Sent by Cloudflare from run@shvil.run, free, because your address is a verified Email Routing destination. Reply goes to the runner.
- **To the runner**, in their language: a thank-you with what happens next. Sent by Resend once the `RESEND_API_KEY` secret is set (Cloudflare dashboard → Workers → shvil → Settings → Variables and Secrets → Add → Secret), and shvil.run is verified in Resend. Until then it only reaches verified addresses, such as your own.

Signing up again with the same address updates the entry but sends nothing.

## Photos and endorsements

- **Photos** ("On the trail"): put image files in `src/assets/gallery/` and list them, in order, in `src/data/gallery.ts` with a short description in both languages. The build makes small, fast copies.
- **Endorsements** ("What runners say"): add them to `src/data/endorsements.ts`. The file shows the format.

For each: 0 items hides the section, 1–3 sit side by side, and 4–10 become a carousel with arrows (swipe on phones). Only the first 10 are used. The three photos there now are placeholders.

## Hero video

The hero plays `public/video/hero-av1.mp4` (with `hero-h264.mp4` for browsers without AV1) on screens 761px and wider. Phones, reduced-motion and data-saver visitors see the still image `src/assets/hero/poster.jpg`. To swap the video, keep it short (6–12 s), silent and about 1–3 MB, replace those files with the same names, and export a new poster from its first frame. The current clip is an AI-generated stand-in (Google Flow).

## Automatic deploys

`.github/workflows/deploy.yml` builds the site on every push and pull request, and deploys it to shvil.run when you push to `main` (or press "Run workflow" on the Actions tab). A failed build never deploys. `npm run deploy` still works by hand.

It needs one secret, set up once:

1. Cloudflare dashboard → My Profile → API Tokens → Create Token → the **Edit Cloudflare Workers** template. Limit it to your account and the shvil.run zone.
2. GitHub → jmjpro/shvil.run → Settings → Secrets and variables → Actions → New repository secret, named `CLOUDFLARE_API_TOKEN`, with the token as its value.
