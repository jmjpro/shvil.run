# Shvil alerts

A small Cloudflare Worker, `shvil-alerts`, separate from the shvil.run site. Every
30 minutes it checks Shvil's Instagram, Facebook Page, Threads and YouTube and
emails one digest to jmjpro@gmail.com when someone comments, replies or sends a
message. LinkedIn and X send their own emails. A scheduled task in Claude can then
read all of these in Gmail twice a day and say what needs a reply.

It runs on Cloudflare's free plan and the networks' free APIs. Tokens are kept as
secrets in Cloudflare, never in this repository.

| Network | What it checks | Needs |
| --- | --- | --- |
| Instagram | Comments and replies on the 10 newest posts, DMs | A professional account (@shvil.run is one), `IG_TOKEN` |
| Facebook Page | Comments and replies on the 15 newest posts (Messenger too, with `pages_messaging`) | `FB_PAGE_TOKEN` for the Shvil Running Page |
| Threads | Replies on the 10 newest posts | `THREADS_TOKEN` |
| YouTube | Comments on the 10 newest videos and Shorts | `YT_API_KEY`, `YT_CHANNEL_ID` |

A network with no token or ID is skipped. Your own comments and replies are left
out. The first time a network works, everything already there is marked as seen
and you get one `[Shvil alerts] now checking …` email, so only new things are
emailed after that. This also applies to a network you add later.

## What's already set up

- The D1 database `shvil-alerts` (tables from `schema.sql`), its ID in `wrangler.toml`.
- Email through Cloudflare Email Service from `run@shvil.run`, the same sender as
  the site's notices. It can only deliver to verified addresses, which your Gmail is.
- Automatic deploys: `.github/workflows/alerts.yml` tests and deploys this folder on
  every push to `main` that changes it, using the `CLOUDFLARE_API_TOKEN` repository
  secret. The site's own deploy ignores changes here, and this one never touches the site.

## Adding a token

Tokens are secrets. Add each one in the Cloudflare dashboard: **Workers & Pages →
shvil-alerts → Settings → Variables and Secrets → Add**, type **Secret**, then
**Deploy**. Don't paste tokens into chats, files or commits. Choose **Secret**, not **Text**: a Text value is plain configuration and,
without `keep_vars`, the next GitHub deploy would remove it.

Plain IDs (`FB_PAGE_ID`, `YT_CHANNEL_ID`) go in `wrangler.toml` under `[vars]`,
because a deploy replaces variables set in the dashboard.

## Meta app (Instagram, Threads, Facebook)

One app at developers.facebook.com covers all three. It only reads your own
accounts, which works in Development mode, so it doesn't need Meta's app review.

1. The app is **Shvil Alerts** (ID 2425941884845784), owned by the **Shvil**
   business portfolio, with the use cases "Manage messaging & content on
   Instagram" and "Access the Threads API". @shvil.run is its Instagram tester
   and Threads tester.
2. Instagram: new apps get **API setup with Unified login** (the older
   "Instagram login" setup isn't offered any more). Under it, the configuration
   "Instagram API (Unified Login)" issues a system-user token that never expires.
   In **Generate access tokens**, add @shvil.run and generate a token; it needs
   `instagram_basic`, `instagram_manage_comments` and `instagram_manage_messages`
   (the ads permissions in the template aren't used). Save it as `IG_TOKEN`.
   The Worker finds the account itself; if it can't, put the Instagram account
   ID in `IG_USER_ID` under `[vars]`.
3. Add the use case **Access the Threads API**. Add @shvil.run as a Threads tester
   (App roles), accept the invite in Threads (Settings → Account → Website
   permissions → Invites), then generate a token with `threads_basic` and
   `threads_read_replies` and exchange it for a long-lived one. Save it as
   `THREADS_TOKEN`.
4. Facebook: the Page is **Shvil Running** (facebook.com/shvil.run), and the app has
   the "Manage everything on your Page" use case with `pages_show_list`,
   `pages_read_engagement` and `pages_read_user_content`. To make the token: in the
   [Graph API Explorer](https://developers.facebook.com/tools/explorer/) pick the
   Shvil Alerts app, choose **Get User Access Token** with those three
   permissions, then open the [Access Token Debugger](https://developers.facebook.com/tools/debug/accesstoken/),
   paste it and click **Extend Access Token**. Back in the Explorer, paste the
   extended token, run `me/accounts`, and copy the `access_token` shown for
   Shvil Running. Save it as `FB_PAGE_TOKEN`. A Page token made this way doesn't
   expire. Messenger messages also need `pages_messaging`, from the Messenger use
   case; without it the Worker checks comments only.

The Instagram token never expires. The Worker renews the Threads token about once a week, so it
doesn't run out. If you ever generate a new token, just replace the secret: the Worker
notices and switches to it.

## YouTube (channel: Shvil Running, @shvilrun)

1. At console.cloud.google.com, create a project and enable **YouTube Data API v3**.
2. Create an API key, restrict it to the YouTube Data API, and save it as `YT_API_KEY`.
3. The channel ID is already in `wrangler.toml`. (Google Cloud needs 2-step
   verification on the Google account before it lets you create a project.)

It uses about 12 of the 10,000 free quota units per run.

## LinkedIn and X

Turn on email notifications so they land in Gmail with the rest:

- **LinkedIn:** Settings → Notifications: email on for comments, mentions and messages.
- **X (@shvilrun):** Settings → Notifications → Preferences → Email notifications:
  replies, mentions and direct messages.

## The twice-a-day check in Claude

`claude-task-prompt.md` holds a prompt for a scheduled task that reads these emails.

## Test and run by hand

- `npm test` runs an offline test with made-up data. It needs no tokens.
- `npx wrangler dev --test-scheduled`, then open `http://localhost:8787/__scheduled`,
  runs one check locally (put tokens in a `.dev.vars` file, which git ignores).
- Logs: Cloudflare dashboard → shvil-alerts → Observability.
