// Shvil alerts: a Cloudflare Worker that runs every 30 minutes, collects new
// comments, replies and messages from Instagram, Facebook, Threads and YouTube,
// and emails you one digest when something new arrives.
import * as instagram from "./networks/instagram.js";
import * as facebook from "./networks/facebook.js";
import * as threads from "./networks/threads.js";
import * as youtube from "./networks/youtube.js";
import { filterUnseen, markSeen, kvGet, kvSet } from "./store.js";
import { digest, sendEmail } from "./email.js";
import { redact } from "./util.js";

const NETWORKS = [instagram, facebook, threads, youtube];

export async function run(env) {
  const fresh = []; // new items to email
  const started = []; // networks checked for the first time this run
  const errors = [];
  let quiet = 0; // existing items marked seen without emailing
  let checked = 0;

  for (const net of NETWORKS) {
    if (!net.enabled(env)) continue;
    checked++;
    let items;
    try {
      items = await net.collect(env);
    } catch (e) {
      errors.push(redact(e.message || e));
      continue;
    }
    const unseen = await filterUnseen(env.DB, items);
    if (!(await kvGet(env.DB, `initialized:${net.name}`))) {
      // The first time a network works, don't email what's already there:
      // mark it seen and say in one line that it's now being checked.
      await markSeen(env.DB, unseen);
      await kvSet(env.DB, `initialized:${net.name}`, new Date().toISOString());
      started.push(net.name);
      quiet += unseen.length;
    } else {
      fresh.push(...unseen);
    }
  }

  // Email errors at most once a day, so a broken token doesn't flood your inbox.
  let reportErrors = false;
  if (errors.length) {
    const today = new Date().toISOString().slice(0, 10);
    if ((await kvGet(env.DB, "error_email_day")) !== today) {
      reportErrors = true;
      await kvSet(env.DB, "error_email_day", today);
    }
  }

  if (fresh.length || started.length || reportErrors) {
    const { subject, text } = digest(fresh, reportErrors ? errors : [], { started, quiet, checked });
    await sendEmail(env, subject, text);
  }
  // Mark seen only after the email went out, so nothing is lost if sending fails.
  await markSeen(env.DB, fresh);
  console.log(`checked ${checked} network(s): ${fresh.length} new, ${started.length} started, ${errors.length} error(s)`);
  // Keep the last run's outcome (no message text, tokens already blanked) for troubleshooting.
  await kvSet(env.DB, "last_run", JSON.stringify({ at: new Date().toISOString(), checked, fresh: fresh.length, started, errors }));
  return { checked, fresh: fresh.length, started, quiet, errors };
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(run(env));
  },
  // The Worker's web address shows nothing but a status line.
  async fetch() {
    return new Response("Shvil alerts is running.", { headers: { "Content-Type": "text/plain" } });
  },
};
