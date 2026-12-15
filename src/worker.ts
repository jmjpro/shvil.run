// Cloudflare worker for shvil.run.
// "/" picks a language: 1) saved choice (lang cookie), 2) browser language
// (Accept-Language), 3) Hebrew. Everything else is served from the static build.

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
}

const LANGS = ['he', 'en'] as const;
type Lang = (typeof LANGS)[number];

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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.hostname === 'www.shvil.run') {
      url.hostname = 'shvil.run';
      return Response.redirect(url.toString(), 301);
    }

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
