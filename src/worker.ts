// Cloudflare worker for shvil.run.
// - www.shvil.run redirects to shvil.run.
// - "/" picks a language: 1) saved choice (lang cookie), 2) browser language
//   (Accept-Language), 3) Hebrew.
// - POST /api/waitlist saves a waiting-list sign-up (KV), at most 5 a minute
//   from one IP address (SIGNUP_LIMIT).
// - /admin lists the sign-ups (and /admin/waitlist.csv downloads them; a
//   POST to /admin/delete removes one), only for
//   people signed in through Cloudflare Access. Until ACCESS_TEAM_DOMAIN and
//   ACCESS_AUD are set, /admin answers 404.
// - Everything else is served from the static build.

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  WAITLIST?: KVNamespace;
  SIGNUP_LIMIT?: { limit(opts: { key: string }): Promise<{ success: boolean }> };
  ACCESS_TEAM_DOMAIN?: string; // e.g. "yourteam.cloudflareaccess.com"
  ACCESS_AUD?: string; // the Access application's Audience (AUD) tag
  // Emails on each new sign-up (see README, "Sign-up emails"):
  EMAIL?: { send(msg: Record<string, unknown>): Promise<unknown> }; // Cloudflare, to verified addresses only
  NOTIFY_TO?: string; // the owner's address for "new sign-up" notices
  RESEND_API_KEY?: string; // secret; Resend sends the confirmation to the person who signed up
}

interface Ctx { waitUntil(p: Promise<unknown>): void }

// Minimal KV types so the worker doesn't need extra type packages.
interface Signup { name: string; email: string; goal: string; lang: string; at: string; country: string | null }
interface KVNamespace {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { metadata?: unknown }): Promise<void>;
  delete(key: string): Promise<void>;
  list(opts?: { prefix?: string; cursor?: string }): Promise<{
    keys: { name: string; metadata?: unknown }[];
    list_complete: boolean;
    cursor?: string;
  }>;
}

type Lang = 'he' | 'en';

function fromCookie(header: string | null): Lang | null {
  const m = header?.match(/(?:^|;\s*)lang=(he|en)\b/);
  return (m?.[1] as Lang) ?? null;
}

function fromAcceptLanguage(header: string | null): Lang | null {
  if (!header) return null;
  const prefs = header
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(';');
      const q = params.find((p) => p.trim().startsWith('q='));
      return { tag, q: q ? parseFloat(q.split('=')[1]) : 1 };
    })
    .filter((p) => p.tag && p.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of prefs) {
    const base = tag.split('-')[0];
    if (base === 'he' || base === 'iw') return 'he';
    if (base === 'en') return 'en';
  }
  return null;
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });

const clean = (v: unknown, max: number) =>
  typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';

async function waitlist(request: Request, env: Env, ctx: Ctx): Promise<Response> {
  if (request.method !== 'POST') return json(405, { ok: false, error: 'method' });

  // Only accept posts from our own pages.
  const origin = request.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(request.url).host) {
    return json(403, { ok: false, error: 'origin' });
  }

  // Rate limit per IP address, so a bot can't flood the list (or use up KV writes).
  if (env.SIGNUP_LIMIT) {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await env.SIGNUP_LIMIT.limit({ key: `waitlist:${ip}` });
    if (!success) return json(429, { ok: false, error: 'rate' });
  }

  let data: Record<string, unknown>;
  try {
    const type = request.headers.get('Content-Type') || '';
    data = type.includes('application/json')
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());
  } catch {
    return json(400, { ok: false, error: 'body' });
  }

  // Honeypot: real people never fill the hidden "website" field.
  if (clean(data.website, 200)) return json(200, { ok: true });

  const name = clean(data.name, 100);
  const email = clean(data.email, 200).toLowerCase();
  const goal = clean(data.goal, 100);
  const lang: Lang = data.lang === 'en' ? 'en' : 'he';
  if (!name || !goal || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return json(400, { ok: false, error: 'invalid' });
  }

  const entry: Signup = {
    name, email, goal, lang,
    at: new Date().toISOString(),
    country: (request as Request & { cf?: { country?: string } }).cf?.country ?? null,
  };

  if (!env.WAITLIST) return json(500, { ok: false, error: 'unavailable' });
  let isNew = true;
  try {
    isNew = (await env.WAITLIST.get(`signup:${email}`)) === null;
    await env.WAITLIST.put(`signup:${email}`, JSON.stringify(entry), { metadata: entry });
  } catch (e) {
    console.error('waitlist: KV write failed', e);
    return json(500, { ok: false, error: 'unavailable' });
  }
  // Emails go out after the reply, so a slow or failed email never blocks the sign-up.
  // Someone who signs up again with the same address gets no second round.
  if (isNew) ctx.waitUntil(signupEmails(entry, env));
  return json(200, { ok: true });
}

// --- Sign-up emails -------------------------------------------------------

const FROM = { email: 'run@shvil.run', name: 'Shvil' };
const FROM_LINE = 'Shvil <run@shvil.run>';

const confirmText: Record<Lang, { subject: string; lines: (name: string) => string[] }> = {
  en: {
    subject: 'You’re on the Shvil waiting list',
    lines: (name) => [
      `Hi ${name},`,
      'Thanks for joining the Shvil waiting list. Coaching opens in June 2027.',
      'Programs and prices will be published before then, and you’ll hear first, with 20% off as a founding runner.',
      'Questions in the meantime? Just reply to this email.',
      'Yehoshua',
      'shvil.run · instagram.com/shvil.run',
    ],
  },
  he: {
    subject: 'נרשמת לרשימת ההמתנה של Shvil',
    lines: (name) => [
      `היי ${name},`,
      'תודה שנרשמת לרשימת ההמתנה של Shvil. הליווי נפתח ביוני 2027.',
      'התוכניות והמחירים יפורסמו לפני כן, ואת/ה תשמע/י ראשון/ה, עם 20% הנחת מייסדים.',
      'שאלות בינתיים? פשוט עונים למייל הזה.',
      'יהושע',
      'shvil.run · instagram.com/shvil.run',
    ],
  },
};

// Images live in public/email/ so mail apps can load them from shvil.run.
const IMG = 'https://shvil.run/email';
const SIGNATURE: Record<Lang, { src: string; w: number; h: number; alt: string }> = {
  en: { src: `${IMG}/signature-en.png`, w: 174, h: 57, alt: 'Yehoshua' },
  he: { src: `${IMG}/signature-he.png`, w: 94, h: 66, alt: 'יהושע' },
};

// The signature line ("Yehoshua") is shown as the handwritten image; the plain-text
// version of the email keeps it as text.
function emailHtml(lines: string[], lang: Lang, signature = false) {
  const dir = lang === 'he' ? 'rtl' : 'ltr';
  const sig = SIGNATURE[lang];
  const body = lines.map((l) => signature && l === sig.alt
    ? `<p style="margin:4px 0 14px"><img src="${sig.src}" width="${sig.w}" height="${sig.h}" alt="${esc(sig.alt)}" style="display:block;border:0"></p>`
    : `<p style="margin:0 0 14px">${esc(l)}</p>`).join('');
  return `<!doctype html><html lang="${lang}" dir="${dir}"><body style="margin:0;background:#F6F1E7"><div dir="${dir}" style="max-width:520px;margin:0 auto;padding:28px 24px;font:16px/1.5 Arial,sans-serif;color:#1E2320;text-align:${dir === 'rtl' ? 'right' : 'left'}"><p style="margin:0 0 24px;text-align:center"><a href="https://shvil.run/"><img src="${IMG}/badge.png" width="120" height="120" alt="Shvil · Running" style="display:inline-block;border:0"></a></p>${body}</div></body></html>`;
}

async function signupEmails(s: Signup, env: Env) {
  const sends: Promise<unknown>[] = [];

  // 1. Confirmation to the person who signed up, in their language.
  const c = confirmText[s.lang === 'en' ? 'en' : 'he'];
  const lines = c.lines(s.name);
  const confirm = { subject: c.subject, text: lines.join('\n\n'), html: emailHtml(lines, s.lang === 'en' ? 'en' : 'he', true) };
  if (env.RESEND_API_KEY) {
    sends.push(fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM_LINE, to: [s.email], reply_to: FROM.email, ...confirm }),
    }).then(async (r) => { if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`); }));
  } else if (env.EMAIL) {
    // Without Resend, Cloudflare can only deliver to verified addresses (such as the owner's own).
    sends.push(env.EMAIL.send({ from: FROM, to: s.email, replyTo: FROM.email, ...confirm }));
  }

  // 2. Notice to the owner.
  if (env.EMAIL && env.NOTIFY_TO) {
    const facts = [
      `Name: ${s.name}`, `Email: ${s.email}`, `Goal: ${s.goal}`,
      `Language: ${s.lang}`, `Country: ${s.country ?? '?'}`, `Time: ${s.at}`,
      'All sign-ups: https://shvil.run/admin/',
    ];
    sends.push(env.EMAIL.send({
      from: FROM, to: env.NOTIFY_TO, replyTo: s.email,
      subject: `New waiting-list sign-up: ${s.name}`,
      text: facts.join('\n'), html: emailHtml(facts, 'en'),
    }));
  }

  for (const r of await Promise.allSettled(sends)) {
    if (r.status === 'rejected') console.error('waitlist: email failed', r.reason);
  }
}

// ---------- admin (Cloudflare Access) ----------

const b64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), (c) => c.charCodeAt(0));

let certCache: { at: number; keys: JsonWebKey[] } | null = null;

// Verifies the Cf-Access-Jwt-Assertion token: signature (team's public keys),
// audience and expiry. Returns the signed-in email, or null.
async function accessUser(request: Request, env: Env): Promise<string | null> {
  const team = env.ACCESS_TEAM_DOMAIN, aud = env.ACCESS_AUD;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!team || !aud || !token) return null;
  const [h, p, sig] = token.split('.');
  if (!h || !p || !sig) return null;
  try {
    const header = JSON.parse(new TextDecoder().decode(b64url(h)));
    const payload = JSON.parse(new TextDecoder().decode(b64url(p)));
    const auds: string[] = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
    if (!auds.includes(aud) || payload.iss !== `https://${team}` || payload.exp * 1000 < Date.now()) return null;
    if (!certCache || Date.now() - certCache.at > 3600_000) {
      const res = await fetch(`https://${team}/cdn-cgi/access/certs`);
      certCache = { at: Date.now(), keys: ((await res.json()) as { keys: JsonWebKey[] }).keys };
    }
    const jwk = certCache.keys.find((k) => (k as JsonWebKey & { kid?: string }).kid === header.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(sig), new TextEncoder().encode(`${h}.${p}`));
    return ok ? String(payload.email || 'signed-in user') : null;
  } catch {
    return null;
  }
}

async function allSignups(kv: KVNamespace): Promise<Signup[]> {
  const out: Signup[] = [];
  let cursor: string | undefined;
  do {
    const page = await kv.list({ prefix: 'signup:', cursor });
    for (const k of page.keys) {
      let s = k.metadata as Signup | undefined;
      if (!s) { const v = await kv.get(k.name); if (v) s = JSON.parse(v); }
      if (s) out.push(s);
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out.sort((a, b) => b.at.localeCompare(a.at));
}

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const csvCell = (v: unknown) => { const s = String(v ?? ''); return /[",\n]|^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s; };

async function admin(request: Request, env: Env, url: URL): Promise<Response> {
  const user = await accessUser(request, env);
  if (!user) return new Response('Not found', { status: 404 });
  const noStore = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };

  // Delete one sign-up. Only a POST from the admin page itself (same origin).
  if (url.pathname === '/admin/delete') {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: noStore });
    if (request.headers.get('Origin') !== url.origin) return new Response('Forbidden', { status: 403, headers: noStore });
    const email = clean((await request.formData()).get('email'), 200).toLowerCase();
    if (email && env.WAITLIST) await env.WAITLIST.delete(`signup:${email}`);
    return new Response(null, { status: 303, headers: { ...noStore, Location: `/admin/?deleted=${encodeURIComponent(email)}` } });
  }

  // KV's list can lag a deletion by up to a minute, so leave out the one just deleted.
  const deleted = (url.searchParams.get('deleted') || '').toLowerCase();
  const list = (env.WAITLIST ? await allSignups(env.WAITLIST) : []).filter((s) => !deleted || s.email !== deleted);

  if (url.pathname === '/admin/waitlist.csv') {
    const rows = [['Signed up (UTC)', 'Name', 'Email', 'Goal', 'Language', 'Country'],
      ...list.map((s) => [s.at, s.name, s.email, s.goal, s.lang, s.country ?? ''])];
    return new Response('﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n'), {
      headers: { ...noStore, 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="shvil-waitlist.csv"' },
    });
  }
  if (url.pathname !== '/admin' && url.pathname !== '/admin/') return new Response('Not found', { status: 404 });

  const byGoal = Object.entries(list.reduce<Record<string, number>>((m, s) => ((m[s.goal] = (m[s.goal] || 0) + 1), m), {}))
    .sort((a, b) => b[1] - a[1]);
  const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Jerusalem', dateStyle: 'medium', timeStyle: 'short' });
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Shvil · Waiting list</title><link rel="icon" href="/favicon.svg">
<style>
:root{color-scheme:light dark;--bg:light-dark(#F6F1E7,#1E2320);--card:light-dark(#fff,#272D29);--ink:light-dark(#1E2320,#F6F1E7);--muted:light-dark(#5C5A52,#C2BBAD);--line:light-dark(#CFC3AE,#3E4640)}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,sans-serif}
main{max-width:1100px;margin:0 auto;padding:32px 20px}
h1{font-size:32px;margin:0 0 4px}.sub{color:var(--muted);margin:0 0 24px}
.row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:20px}
.pill{background:var(--card);border:1px solid var(--line);border-radius:999px;padding:6px 14px}
a.btn{background:#B5481F;color:#fff;text-decoration:none;font-weight:600;border-radius:999px;padding:10px 18px}
.scroll{overflow-x:auto;background:var(--card);border:1px solid var(--line);border-radius:12px}
table{border-collapse:collapse;width:100%;min-width:720px}th,td{text-align:start;padding:10px 14px;border-bottom:1px solid var(--line)}
th{font-size:13px;color:var(--muted);font-weight:600}
td.act{text-align:end;width:1%}form{margin:0}
button.del{font:inherit;font-size:13px;font-weight:600;cursor:pointer;color:light-dark(#9A3412,#F4A37F);background:none;border:1px solid currentColor;border-radius:999px;padding:4px 12px}
button.del:hover{background:light-dark(#FDEBE3,#3A2A24)}
.note{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin-bottom:20px}tr:last-child td{border-bottom:0}td.he{direction:rtl;text-align:right}
.empty{padding:32px;text-align:center;color:var(--muted)}
</style></head><body><main>
<h1>Waiting list</h1><p class="sub">${list.length} ${list.length === 1 ? 'person' : 'people'} · signed in as ${esc(user)}</p>
${deleted ? `<p class="note" role="status">Deleted ${esc(deleted)}.</p>` : ''}
<div class="row"><a class="btn" href="/admin/waitlist.csv">Download CSV</a>${byGoal.map(([g, n]) => `<span class="pill">${esc(g)}: ${n}</span>`).join('')}</div>
<div class="scroll">${list.length ? `<table><thead><tr><th>Signed up</th><th>Name</th><th>Email</th><th>Goal</th><th>Lang</th><th>Country</th><th><span hidden>Delete</span></th></tr></thead><tbody>
${list.map((s) => `<tr><td>${esc(fmt(s.at))}</td><td${/[֐-׿]/.test(s.name) ? ' class="he"' : ''}>${esc(s.name)}</td><td><a href="mailto:${esc(s.email)}">${esc(s.email)}</a></td><td>${esc(s.goal)}</td><td>${esc(s.lang)}</td><td>${esc(s.country ?? '')}</td><td class="act"><form method="post" action="/admin/delete" data-who="${esc(`${s.name} (${s.email})`)}"><input type="hidden" name="email" value="${esc(s.email)}"><button class="del" type="submit">Delete</button></form></td></tr>`).join('')}
</tbody></table>` : '<p class="empty">No sign-ups yet.</p>'}</div>
</main><script>
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.dataset.who && !confirm('Delete ' + f.dataset.who + ' from the waiting list? This can\u2019t be undone.')) e.preventDefault();
});
</script></body></html>`;
  return new Response(html, { headers: { ...noStore, 'Content-Type': 'text/html; charset=utf-8' } });
}

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(request.url);

    if (url.hostname === 'www.shvil.run') {
      url.hostname = 'shvil.run';
      return Response.redirect(url.toString(), 301);
    }

    if (url.pathname === '/api/waitlist') return waitlist(request, env, ctx);
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) return admin(request, env, url);

    if (url.pathname === '/') {
      const lang =
        fromCookie(request.headers.get('Cookie')) ??
        fromAcceptLanguage(request.headers.get('Accept-Language')) ??
        'he';
      return new Response(null, {
        status: 302,
        headers: {
          Location: `/${lang}/${url.search}`,
          Vary: 'Cookie, Accept-Language',
          'Cache-Control': 'private, no-store',
        },
      });
    }

    return env.ASSETS.fetch(request);
  },
};
