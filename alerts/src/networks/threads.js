// Threads replies to your posts, via the Threads API.
// Permissions: threads_basic, threads_read_replies. Mentions by other people
// need threads_manage_mentions with Meta's advanced access, so they're optional.
import { getJson, item } from "../util.js";
import { currentToken, renewed } from "../store.js";

const HOST = "https://graph.threads.net";

export const name = "Threads";
export const enabled = (env) => Boolean(env.THREADS_TOKEN);

async function token(env) {
  const t = await currentToken(env.DB, "threads", env.THREADS_TOKEN);
  return renewed(env.DB, "threads", t, async (old) => {
    const r = await getJson(`${HOST}/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(old)}`, "Threads token refresh");
    return r.access_token;
  });
}

export async function collect(env) {
  const t = encodeURIComponent(await token(env));
  const me = await getJson(`${HOST}/v1.0/me?fields=id,username&access_token=${t}`, "Threads profile");
  const mine = (u) => u && me.username && u.toLowerCase() === me.username.toLowerCase();
  const out = [];

  const posts = await getJson(`${HOST}/v1.0/me/threads?fields=id,text,permalink,timestamp&limit=10&access_token=${t}`, "Threads posts");
  for (const p of posts.data || []) {
    const conv = await getJson(`${HOST}/v1.0/${p.id}/conversation?fields=id,text,username,permalink,timestamp&reverse=false&access_token=${t}`, "Threads replies");
    for (const r of conv.data || []) {
      if (!mine(r.username)) out.push(item({ network: "threads", kind: "reply", id: r.id, author: r.username, text: r.text, link: r.permalink || p.permalink, time: r.timestamp, on: p.text }));
    }
  }

  if (env.THREADS_MENTIONS === "on") {
    const m = await getJson(`${HOST}/v1.0/me/mentions?fields=id,text,username,permalink,timestamp&access_token=${t}`, "Threads mentions");
    for (const r of m.data || []) {
      if (!mine(r.username)) out.push(item({ network: "threads", kind: "mention", id: r.id, author: r.username, text: r.text, link: r.permalink, time: r.timestamp }));
    }
  }
  return out;
}
