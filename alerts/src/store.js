// D1 helpers: which items were already emailed, plus a tiny key/value store.

export async function kvGet(db, key) {
  const row = await db.prepare("SELECT value FROM kv WHERE key = ?").bind(key).first();
  return row ? row.value : null;
}

export async function kvSet(db, key, value) {
  await db
    .prepare("INSERT INTO kv (key, value, updated) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated = excluded.updated")
    .bind(key, String(value), new Date().toISOString())
    .run();
}

// Returns the items whose keys are not in the seen table yet.
export async function filterUnseen(db, items) {
  const known = new Set();
  const keys = [...new Set(items.map((i) => i.key))];
  for (let i = 0; i < keys.length; i += 50) {
    const chunk = keys.slice(i, i + 50);
    const marks = chunk.map(() => "?").join(",");
    const { results } = await db.prepare(`SELECT id FROM seen WHERE id IN (${marks})`).bind(...chunk).all();
    for (const r of results) known.add(r.id);
  }
  const out = [];
  const added = new Set();
  for (const it of items) {
    if (!known.has(it.key) && !added.has(it.key)) {
      out.push(it);
      added.add(it.key);
    }
  }
  return out;
}

export async function markSeen(db, items) {
  if (!items.length) return;
  const now = new Date().toISOString();
  const stmt = db.prepare("INSERT OR IGNORE INTO seen (id, network, first_seen) VALUES (?, ?, ?)");
  for (let i = 0; i < items.length; i += 50) {
    await db.batch(items.slice(i, i + 50).map((it) => stmt.bind(it.key, it.network, now)));
  }
}

// Instagram and Threads tokens last 60 days. Keep the newest one in D1,
// starting from the secret, and renew it about once a week.
//
// If you put a new token in the secret later, the stored one is dropped
// (the secret's fingerprint changed), so the new secret wins.
async function fingerprint(text) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
  return [...new Uint8Array(bytes).slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function currentToken(db, name, seed) {
  const fp = await fingerprint(seed);
  if ((await kvGet(db, `seed:${name}`)) !== fp) {
    // A new secret: start from it. Meta only renews tokens that are at least
    // 24 hours old, so wait a day before the first renewal.
    await kvSet(db, `seed:${name}`, fp);
    await kvSet(db, `token:${name}`, seed);
    await kvSet(db, `refreshed:${name}`, new Date(Date.now() - 6 * 86400000).toISOString());
    return seed;
  }
  return (await kvGet(db, `token:${name}`)) || seed;
}

export async function refreshDue(db, name, days = 7) {
  const last = await kvGet(db, `refreshed:${name}`);
  if (!last) return true;
  return Date.now() - Date.parse(last) > days * 86400000;
}

export async function saveToken(db, name, token) {
  await kvSet(db, `token:${name}`, token);
  await kvSet(db, `refreshed:${name}`, new Date().toISOString());
}

// Renew a token if it's due. A failed renewal is not fatal: the current token
// still works until it expires, so keep using it and try again next run.
export async function renewed(db, name, token, refresh) {
  if (!(await refreshDue(db, name))) return token;
  try {
    const fresh = await refresh(token);
    if (fresh) {
      await saveToken(db, name, fresh);
      return fresh;
    }
  } catch (e) {
    console.log(`${name} token renewal failed, will retry: ${String(e.message || e).replace(/access_token=[^&\s]+/g, "access_token=***")}`);
  }
  return token;
}
