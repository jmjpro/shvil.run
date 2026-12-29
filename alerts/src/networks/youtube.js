// YouTube comments on your 10 newest videos and Shorts, via the YouTube Data API
// with a plain API key. Uses about 12 quota units a run, about 600 a day
// (the free quota is 10,000 a day).
import { getJson, item } from "../util.js";

const HOST = "https://www.googleapis.com/youtube/v3";

export const name = "YouTube";
export const enabled = (env) => Boolean(env.YT_API_KEY && env.YT_CHANNEL_ID);

export async function collect(env) {
  const key = encodeURIComponent(env.YT_API_KEY);
  const ch = env.YT_CHANNEL_ID;
  const out = [];

  const c = await getJson(`${HOST}/channels?part=contentDetails&id=${ch}&key=${key}`, "YouTube channel");
  const uploads = c.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploads) throw new Error("YouTube channel: no uploads list found, check YT_CHANNEL_ID");

  let list;
  try {
    list = await getJson(`${HOST}/playlistItems?part=contentDetails,snippet&playlistId=${uploads}&maxResults=10&key=${key}`, "YouTube videos");
  } catch (e) {
    // A channel with no videos yet has no uploads list: nothing to check.
    if (/playlist.*cannot be found/i.test(e.message)) return out;
    throw e;
  }
  for (const v of list.items || []) {
    const vid = v.contentDetails.videoId;
    const title = v.snippet?.title;
    let threads;
    try {
      threads = await getJson(`${HOST}/commentThreads?part=snippet,replies&videoId=${vid}&maxResults=50&order=time&key=${key}`, "YouTube comments");
    } catch (e) {
      if (/disabled comments/i.test(e.message)) continue; // comments turned off on this video
      throw e;
    }
    for (const th of threads.items || []) {
      const top = th.snippet.topLevelComment;
      const s = top.snippet;
      if (s.authorChannelId?.value !== ch) {
        out.push(item({ network: "youtube", kind: "comment", id: top.id, author: s.authorDisplayName, text: s.textOriginal, link: `https://www.youtube.com/watch?v=${vid}&lc=${top.id}`, time: s.publishedAt, on: title }));
      }
      for (const r of th.replies?.comments || []) {
        const rs = r.snippet;
        if (rs.authorChannelId?.value !== ch) {
          out.push(item({ network: "youtube", kind: "reply", id: r.id, author: rs.authorDisplayName, text: rs.textOriginal, link: `https://www.youtube.com/watch?v=${vid}&lc=${r.id}`, time: rs.publishedAt, on: title }));
        }
      }
    }
  }
  return out;
}
