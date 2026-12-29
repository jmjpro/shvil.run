// Offline test: fakes the four APIs, the D1 database and the email sender,
// then runs the Worker twice (setup run, then a run with new comments).
import { run } from "../src/index.js";

// --- fake D1 ---------------------------------------------------------------
function fakeD1() {
  const seen = new Map();
  const kv = new Map();
  const exec = (sql, args) => {
    if (sql.startsWith("SELECT value FROM kv")) return kv.has(args[0]) ? [{ value: kv.get(args[0]) }] : [];
    if (sql.startsWith("INSERT INTO kv")) { kv.set(args[0], args[1]); return []; }
    if (sql.startsWith("SELECT id FROM seen")) return args.filter((a) => seen.has(a)).map((id) => ({ id }));
    if (sql.startsWith("INSERT OR IGNORE INTO seen")) { if (!seen.has(args[0])) seen.set(args[0], args[1]); return []; }
    throw new Error("unexpected SQL " + sql);
  };
  const prepare = (sql) => {
    const st = (args = []) => ({
      bind: (...a) => st(a),
      first: async () => exec(sql, args)[0] || null,
      all: async () => ({ results: exec(sql, args) }),
      run: async () => (exec(sql, args), { success: true }),
      _exec: () => exec(sql, args),
    });
    return st();
  };
  return { prepare, batch: async (stmts) => stmts.map((s) => s._exec()), seen, kv };
}

// --- fake APIs -------------------------------------------------------------
let extra = false; // second run adds new items
const calls = [];
globalThis.fetch = async (url) => {
  url = String(url);
  calls.push(url);
  const j = (o) => new Response(JSON.stringify(o), { status: 200 });
  if (url.includes("graph.instagram.com/refresh_access_token")) return j({ access_token: "IG2", expires_in: 5184000 });
  if (url.includes("graph.instagram.com") && url.includes("/me?")) return j({ user_id: "1", username: "shvil.run" });
  if (url.includes("graph.instagram.com") && url.includes("/me/media")) return j({ data: [{ id: "m1", caption: "Sunday long run tips", permalink: "https://www.instagram.com/p/abc/" }] });
  if (url.includes("graph.instagram.com") && url.includes("/m1/comments")) return j({ data: [
    { id: "c1", text: "Great tips!", username: "dana", timestamp: "2026-12-28T08:00:00+0000", replies: { data: [{ id: "c1r", text: "Thanks!", username: "shvil.run" }] } },
    ...(extra ? [{ id: "c2", text: "Do you coach beginners in Yad Binyamin?", username: "noam", timestamp: "2026-12-29T09:00:00+0000" }] : []),
  ] });
  if (url.includes("graph.instagram.com") && url.includes("/me/conversations")) return j({ data: [{ id: "cv1", messages: { data: [{ id: "dm1", message: "Hi! How much is a session?", from: { username: "avi" } }, { id: "dm0", message: "Hello", from: { username: "shvil.run" } }] } }] });
  if (url.includes("graph.facebook.com") && url.includes("/posts")) return j({ data: [{ id: "p1", message: "First reel!", permalink_url: "https://facebook.com/p1", comments: { data: [{ id: "f1", message: "Nice", from: { id: "999", name: "Rina" } }, { id: "f0", message: "Thanks all", from: { id: "PAGE1", name: "Shvil" } }] } }] });
  if (url.includes("graph.facebook.com") && url.includes("/conversations")) return j({ data: [] });
  if (url.includes("graph.threads.net/refresh_access_token")) return j({ access_token: "TH2" });
  if (url.includes("graph.threads.net") && url.includes("/me?")) return j({ id: "t", username: "shvil.run" });
  if (url.includes("graph.threads.net") && url.includes("/me/threads")) return j({ data: [{ id: "th1", text: "Why easy runs matter", permalink: "https://threads.net/t/1" }] });
  if (url.includes("graph.threads.net") && url.includes("/conversation")) return j({ data: extra ? [{ id: "tr1", text: "What pace counts as easy?", username: "yael" }] : [] });
  if (url.includes("youtube/v3/channels")) return j({ items: [{ contentDetails: { relatedPlaylists: { uploads: "UU1" } } }] });
  if (url.includes("youtube/v3/playlistItems")) return j({ items: [{ contentDetails: { videoId: "v1" }, snippet: { title: "Hill drills" } }, { contentDetails: { videoId: "v2" }, snippet: { title: "No comments here" } }] });
  if (url.includes("youtube/v3/commentThreads") && url.includes("videoId=v2")) return new Response(JSON.stringify({ error: { message: "The video identified by the videoId parameter has disabled comments." } }), { status: 403 });
  if (url.includes("youtube/v3/commentThreads")) return j({ items: [{ snippet: { topLevelComment: { id: "y1", snippet: { authorDisplayName: "Moshe", textOriginal: "Love this", authorChannelId: { value: "OTHER" } } } } }] });
  return new Response(JSON.stringify({ error: { message: "unmocked " + url } }), { status: 404 });
};

// --- run ---------------------------------------------------------------------
const sent = [];
const env = {
  DB: fakeD1(),
  GRAPH_VERSION: "v27.0",
  ALERT_TO: "me@example.com",
  ALERT_FROM: "alerts@example.com",
  EMAIL: { send: async (m) => sent.push(m) },
  IG_TOKEN: "IG1",
  FB_PAGE_TOKEN: "FB1",
  FB_PAGE_ID: "PAGE1",
  THREADS_TOKEN: "TH1",
  YT_API_KEY: "YTKEY",
  YT_CHANNEL_ID: "MYCH",
};

const assert = (ok, msg) => { if (!ok) { console.error("FAIL:", msg); process.exitCode = 1; } else console.log("ok:", msg); };

// First run: every network starts quietly with one "now checking" email.
const r1 = await run(env);
assert(r1.started.length === 4 && r1.errors.length === 0, `first run starts all 4 networks with no errors (${JSON.stringify(r1.errors)})`);
assert(r1.quiet === 4 && r1.fresh === 0, `first run marks 4 existing items as seen and emails none (got ${r1.quiet})`);
assert(sent.length === 1 && sent[0].subject.startsWith("[Shvil alerts] now checking"), "first run sends only the setup email");
assert(!calls.some((u) => u.includes("refresh_access_token")), "new tokens aren't renewed in their first day");

const r2 = await run(env);
assert(r2.fresh === 0 && sent.length === 1, "second run with nothing new sends nothing");

extra = true;
const r3 = await run(env);
assert(r3.fresh === 2 && sent.length === 2, `third run finds 2 new items and sends one digest (got ${r3.fresh})`);
console.log("\n--- digest ---\n" + sent[1].subject + "\n\n" + sent[1].text);
assert(!sent[1].text.includes("shvil.run"), "your own replies are left out");

// A week later the tokens are renewed once, and stored.
for (const n of ["instagram", "threads"]) env.DB.kv.set(`refreshed:${n}`, new Date(Date.now() - 8 * 86400000).toISOString());
await run(env);
await run(env);
assert(env.DB.kv.get("token:instagram") === "IG2" && env.DB.kv.get("token:threads") === "TH2", "Instagram and Threads tokens renewed and stored");
assert(calls.filter((u) => u.includes("refresh_access_token")).length === 2, "tokens renewed once, not every run");

// A failed renewal doesn't stop the check: the current token keeps working.
env.DB.kv.set("refreshed:instagram", new Date(Date.now() - 8 * 86400000).toISOString());
let realFetch = globalThis.fetch;
globalThis.fetch = async (url) => (String(url).includes("graph.instagram.com/refresh_access_token") ? new Response(JSON.stringify({ error: { message: "token too new" } }), { status: 400 }) : realFetch(url));
const rf = await run(env);
assert(rf.errors.length === 0 && env.DB.kv.get("token:instagram") === "IG2", "failed renewal keeps the current token and checks anyway");
globalThis.fetch = realFetch;

// A new token in the secret replaces the stored one.
env.IG_TOKEN = "IG9";
calls.length = 0;
await run(env);
assert(calls.some((u) => u.includes("graph.instagram.com") && u.includes("access_token=IG9")), "a new secret is used instead of the stored token");

// A broken token: the error is emailed once that day, and other networks still work.
realFetch = globalThis.fetch;
globalThis.fetch = async (url) => (String(url).includes("graph.facebook.com") ? new Response(JSON.stringify({ error: { message: "Error validating access token" } }), { status: 400 }) : realFetch(url));
const before = sent.length;
const r4 = await run(env);
const r5 = await run(env);
assert(r4.errors.length === 1 && r5.errors.length === 1, "Facebook error is caught without stopping the others");
assert(sent.length === before + 1 && sent.at(-1).text.includes("Couldn't check"), "error emailed once a day, not every run");
assert(!sent.at(-1).text.includes("FB1"), "token never appears in the email");
globalThis.fetch = realFetch;

// A network added later starts quietly too, without emailing its old comments.
const env2 = { ...env, DB: fakeD1(), FB_PAGE_TOKEN: "", YT_API_KEY: "" };
sent.length = 0;
const a = await run(env2);
assert(a.started.length === 2 && sent.length === 1, "with two networks set, both start quietly");
env2.YT_API_KEY = "YTKEY";
const b = await run(env2);
assert(b.started.join() === "YouTube" && b.fresh === 0 && sent.at(-1).subject === "[Shvil alerts] now checking YouTube", "YouTube added later: its existing comments aren't emailed");

// Unified login: a system-user token ("EAA…") on graph.facebook.com, no renewal.
{
  const base = globalThis.fetch;
  globalThis.fetch = async (url) => {
    url = String(url);
    const j = (o) => new Response(JSON.stringify(o), { status: 200 });
    if (url.includes("graph.facebook.com") && url.includes("/me/assigned_instagram_accounts")) return j({ data: [{ id: "17841", username: "shvil.run" }] });
    if (url.includes("graph.facebook.com") && url.includes("/17841/media")) return j({ data: [{ id: "um1", caption: "Trail run", permalink: "https://www.instagram.com/p/u1/" }] });
    if (url.includes("graph.facebook.com") && url.includes("/um1/comments")) return j({ data: [{ id: "uc1", text: "Where is this trail?", username: "tali" }] });
    if (url.includes("graph.facebook.com") && url.includes("/17841/conversations")) return j({ data: [{ id: "ucv", messages: { data: [{ id: "udm", message: "Hi coach", from: { username: "ron" } }] } }] });
    return base(url);
  };
  const env3 = { DB: fakeD1(), GRAPH_VERSION: "v27.0", ALERT_TO: "me@example.com", ALERT_FROM: "a@example.com", EMAIL: { send: async (m) => sent.push(m) }, IG_TOKEN: "EAAtest" };
  calls.length = 0;
  const u1 = await run(env3);
  assert(u1.started.join() === "Instagram" && u1.quiet === 2 && u1.errors.length === 0, `Unified login token reads comments and DMs on graph.facebook.com (${JSON.stringify(u1)})`);
  env3.DB.kv.set("refreshed:instagram", new Date(Date.now() - 30 * 86400000).toISOString());
  await run(env3);
  assert(!calls.some((u) => u.includes("refresh_access_token")), "a system-user token is never renewed");
  globalThis.fetch = base;
}

// A new YouTube channel with no videos: no uploads list yet, which isn't an error.
{
  const base = globalThis.fetch;
  globalThis.fetch = async (url) => {
    url = String(url);
    if (url.includes("youtube/v3/playlistItems")) return new Response(JSON.stringify({ error: { message: "The playlist identified with the request's <code>playlistId</code> parameter cannot be found." } }), { status: 404 });
    return base(url);
  };
  const env4 = { DB: fakeD1(), ALERT_TO: "me@example.com", ALERT_FROM: "a@example.com", EMAIL: { send: async (m) => sent.push(m) }, YT_API_KEY: "YTKEY", YT_CHANNEL_ID: "MYCH" };
  const y = await run(env4);
  assert(y.errors.length === 0 && y.started.join() === "YouTube", "a YouTube channel with no videos yet starts without an error");
  globalThis.fetch = base;
}

// Facebook without FB_PAGE_ID or Messenger permission: finds its Page, still reads comments.
{
  const base = globalThis.fetch;
  globalThis.fetch = async (url) => {
    url = String(url);
    const j = (o, s = 200) => new Response(JSON.stringify(o), { status: s });
    if (url.includes("graph.facebook.com") && url.includes("/me?fields=id")) return j({ id: "PG9" });
    if (url.includes("graph.facebook.com") && url.includes("/PG9/posts")) return j({ data: [{ id: "p9", message: "Hello", comments: { data: [{ id: "fc9", message: "Nice page", from: { id: "u1", name: "Dina" } }] } }] });
    if (url.includes("graph.facebook.com") && url.includes("/PG9/conversations")) return j({ error: { message: "(#200) Requires pages_messaging permission to manage the object" } }, 400);
    return base(url);
  };
  const env5 = { DB: fakeD1(), ALERT_TO: "me@example.com", ALERT_FROM: "a@example.com", EMAIL: { send: async (m) => sent.push(m) }, FB_PAGE_TOKEN: "EAApage" };
  const f = await run(env5);
  assert(f.errors.length === 0 && f.started.join() === "Facebook" && f.quiet === 1, `Facebook works without FB_PAGE_ID or pages_messaging (${JSON.stringify(f)})`);
  globalThis.fetch = base;
}
