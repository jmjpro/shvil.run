// Instagram (business or creator account), via the Instagram API with Instagram Login.
// Permissions: instagram_business_basic, instagram_business_manage_comments,
// instagram_business_manage_messages.
import { getJson, item } from "../util.js";
import { currentToken, renewed } from "../store.js";

const HOST = "https://graph.instagram.com";

export const name = "Instagram";
export const enabled = (env) => Boolean(env.IG_TOKEN);

async function token(env) {
  const t = await currentToken(env.DB, "instagram", env.IG_TOKEN);
  return renewed(env.DB, "instagram", t, async (old) => {
    const r = await getJson(`${HOST}/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(old)}`, "Instagram token refresh");
    return r.access_token;
  });
}

export async function collect(env) {
  const v = env.GRAPH_VERSION || "v27.0";
  const t = encodeURIComponent(await token(env));
  const me = await getJson(`${HOST}/${v}/me?fields=user_id,username&access_token=${t}`, "Instagram profile");
  const mine = (u) => u && me.username && u.toLowerCase() === me.username.toLowerCase();
  const out = [];

  // Comments and replies on the 10 newest posts and reels.
  const media = await getJson(`${HOST}/${v}/me/media?fields=id,caption,permalink,timestamp&limit=10&access_token=${t}`, "Instagram posts");
  for (const m of media.data || []) {
    const c = await getJson(
      `${HOST}/${v}/${m.id}/comments?fields=id,text,timestamp,username,from,replies{id,text,timestamp,username,from}&limit=50&access_token=${t}`,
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
    `${HOST}/${v}/me/conversations?platform=instagram&fields=id,updated_time,messages.limit(5){id,message,from,created_time}&limit=20&access_token=${t}`,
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
