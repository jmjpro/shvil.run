// Small helpers shared by the network modules.

export async function getJson(url, label) {
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  const body = await res.text();
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    throw new Error(`${label}: HTTP ${res.status}, not JSON`);
  }
  if (!res.ok || data.error) {
    const msg = data.error?.message || data.error?.errors?.[0]?.message || `HTTP ${res.status}`;
    throw new Error(`${label}: ${msg}`);
  }
  return data;
}

// Strip tokens and keys from anything that might end up in an email or log.
export function redact(text) {
  return String(text).replace(/(access_token|key)=[^&\s]+/g, "$1=***");
}

export function clip(text, max = 300) {
  const t = String(text ?? "").replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1) + "…" : t;
}

export function item({ network, kind, id, author, text, link, time, on }) {
  return {
    key: `${network}:${id}`,
    network,
    kind, // "comment", "reply", "message" or "mention"
    author: author || "someone",
    text: clip(text),
    link: link || "",
    time: time || "",
    on: on ? clip(on, 80) : "", // the post it belongs to, if any
  };
}
