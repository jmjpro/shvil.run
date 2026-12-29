// Facebook Page comments and Messenger messages, via the Graph API.
// Needs a Page access token with pages_read_engagement, pages_read_user_content
// and pages_messaging. A Page token made from a long-lived user token doesn't expire.
import { getJson, item } from "../util.js";

const HOST = "https://graph.facebook.com";

export const name = "Facebook";
export const enabled = (env) => Boolean(env.FB_PAGE_TOKEN && env.FB_PAGE_ID);

export async function collect(env) {
  const v = env.GRAPH_VERSION || "v27.0";
  const t = encodeURIComponent(env.FB_PAGE_TOKEN);
  const page = env.FB_PAGE_ID;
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

  const conv = await getJson(
    `${HOST}/${v}/${page}/conversations?fields=id,link,updated_time,messages.limit(5){id,message,from,created_time}&limit=20&access_token=${t}`,
    "Facebook messages",
  );
  for (const cv of conv.data || []) {
    for (const msg of cv.messages?.data || []) {
      if (!mine(msg.from)) out.push(item({ network: "facebook", kind: "message", id: msg.id, author: msg.from?.name, text: msg.message, link: cv.link ? `https://www.facebook.com${cv.link}` : "", time: msg.created_time }));
    }
  }
  return out;
}
