// Instagram (professional account) comments, replies and DMs.
//
// New Meta apps use the Instagram API with Unified Login: a Business Integration
// System User token (starts with "EAA", never expires) on graph.facebook.com.
// Permissions: instagram_basic, instagram_manage_comments, instagram_manage_messages.
// The account is found with me/assigned_instagram_accounts, or set IG_USER_ID.
//
// Older apps may still have an Instagram Login token (starts with "IG", 60 days,
// on graph.instagram.com); that works too and is renewed about once a week.
import { getJson, item } from "../util.js";
import { currentToken, renewed } from "../store.js";

export const name = "Instagram";
export const enabled = (env) => Boolean(env.IG_TOKEN);

const isInstagramLogin = (t) => String(t).startsWith("IG");

async function token(env) {
  const t = await currentToken(env.DB, "instagram", env.IG_TOKEN);
  if (!isInstagramLogin(t)) return t; // system-user tokens don't expire
  return renewed(env.DB, "instagram", t, async (old) => {
    const r = await getJson(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(old)}`, "Instagram token refresh");
    return r.access_token;
  });
}

// Which account, and how to build each URL, for the two kinds of token.
async function account(env, raw, t, v) {
  if (isInstagramLogin(raw)) {
    const host = "https://graph.instagram.com";
    const me = await getJson(`${host}/${v}/me?fields=user_id,username&access_token=${t}`, "Instagram profile");
    return { host, id: "me", username: me.username };
  }
  const host = "https://graph.facebook.com";
  if (env.IG_USER_ID) {
    const me = await getJson(`${host}/${v}/${env.IG_USER_ID}?fields=id,username&access_token=${t}`, "Instagram profile");
    return { host, id: me.id, username: me.username };
  }
  const list = await getJson(`${host}/${v}/me/assigned_instagram_accounts?fields=id,username&access_token=${t}`, "Instagram account");
  const acct = list.data?.[0];
  if (!acct) throw new Error("Instagram account: none assigned to this token; set IG_USER_ID");
  return { host, id: acct.id, username: acct.username };
}

export async function collect(env) {
  const v = env.GRAPH_VERSION || "v27.0";
  const raw = await token(env);
  const t = encodeURIComponent(raw);
  const { host, id, username } = await account(env, raw, t, v);
  const mine = (u) => u && username && u.toLowerCase() === username.toLowerCase();
  const out = [];

  // Comments and replies on the 10 newest posts and reels.
  const media = await getJson(`${host}/${v}/${id}/media?fields=id,caption,permalink,timestamp&limit=10&access_token=${t}`, "Instagram posts");
  for (const m of media.data || []) {
    const c = await getJson(
      `${host}/${v}/${m.id}/comments?fields=id,text,timestamp,username,from,replies{id,text,timestamp,username,from}&limit=50&access_token=${t}`,
      "Instagram comments",
    );
    for (const cm of c.data || []) {
      const who = cm.username || cm.from?.username;
      if (!mine(who)) out.push(item({ network: "instagram", kind: "comment", id: cm.id, author: who, text: cm.text, link: m.permalink, time: cm.timestamp, on: m.caption }));
      for (const r of cm.replies?.data || []) {
        const rw = r.username || r.from?.username;
        if (!mine(rw)) out.push(item({ network: "instagram", kind: "reply", id: r.id, author: rw, text: r.text, link: m.permalink, time: r.timestamp, on: m.caption }));
      }
    }
  }

  // Direct messages: the last few messages of the 20 most recent conversations.
  const conv = await getJson(
    `${host}/${v}/${id}/conversations?platform=instagram&fields=id,updated_time,messages.limit(5){id,message,from,created_time}&limit=20&access_token=${t}`,
    "Instagram messages",
  );
  for (const cv of conv.data || []) {
    for (const msg of cv.messages?.data || []) {
      const who = msg.from?.username;
      if (!mine(who)) out.push(item({ network: "instagram", kind: "message", id: msg.id, author: who, text: msg.message, link: "https://www.instagram.com/direct/inbox/", time: msg.created_time }));
    }
  }
  return out;
}
