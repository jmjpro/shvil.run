// Facebook Page comments and replies (and Messenger messages, if the token has
// pages_messaging), via the Graph API. Needs a Page access token with
// pages_read_engagement and pages_read_user_content. A Page token made from a
// long-lived user token doesn't expire. FB_PAGE_ID is optional: the token knows its Page.
import { getJson, item } from "../util.js";

const HOST = "https://graph.facebook.com";

export const name = "Facebook";
export const enabled = (env) => Boolean(env.FB_PAGE_TOKEN);

export async function collect(env) {
  const v = env.GRAPH_VERSION || "v27.0";
  const t = encodeURIComponent(env.FB_PAGE_TOKEN);
  const page = env.FB_PAGE_ID || (await getJson(`${HOST}/${v}/me?fields=id&access_token=${t}`, "Facebook Page")).id;
  const mine = (from) => from?.id === page;
  const out = [];

  const posts = await getJson(
    `${HOST}/${v}/${page}/posts?fields=id,message,permalink_url,comments.limit(50).order(reverse_chronological){id,message,from,created_time,permalink_url,comments.limit(25){id,message,from,created_time,permalink_url}}&limit=15&access_token=${t}`,
    "Facebook posts",
  );
  for (const p of posts.data || []) {
    for (const c of p.comments?.data || []) {
      if (!mine(c.from)) out.push(item({ network: "facebook", kind: "comment", id: c.id, author: c.from?.name, text: c.message, link: c.permalink_url || p.permalink_url, time: c.created_time, on: p.message }));
      for (const r of c.comments?.data || []) {
        if (!mine(r.from)) out.push(item({ network: "facebook", kind: "reply", id: r.id, author: r.from?.name, text: r.message, link: r.permalink_url || p.permalink_url, time: r.created_time, on: p.message }));
      }
    }
  }

  // Messenger needs pages_messaging, which is optional: without it, skip messages.
  let conv = { data: [] };
  try {
    conv = await getJson(
      `${HOST}/${v}/${page}/conversations?fields=id,link,updated_time,messages.limit(5){id,message,from,created_time}&limit=20&access_token=${t}`,
      "Facebook messages",
    );
  } catch (e) {
    if (!/permission|\(#(10|200|230)\)|pages_messaging/i.test(e.message)) throw e;
  }
  for (const cv of conv.data || []) {
    for (const msg of cv.messages?.data || []) {
      if (!mine(msg.from)) out.push(item({ network: "facebook", kind: "message", id: msg.id, author: msg.from?.name, text: msg.message, link: cv.link ? `https://www.facebook.com${cv.link}` : "", time: msg.created_time }));
    }
  }
  return out;
}
