// Shared helper for calling the Gemini API with retries.
// Files starting with "_" are not exposed as routes on Vercel.

export const CHAT_MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
export const EMBED_MODEL = "gemini-embedding-001";
export const EMBED_DIMS = 768;

export async function gemini(path, body) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw Object.assign(new Error("Server is missing GEMINI_API_KEY"), { status: 500 });

  let r;
  for (let attempt = 0; attempt < 3; attempt++) {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
    });
    if (![429, 500, 503].includes(r.status)) break;
    await new Promise(res => setTimeout(res, 1500 * (attempt + 1)));
  }
  if (!r.ok) {
    let msg = await r.text();
    try { msg = JSON.parse(msg).error.message; } catch {}
    throw Object.assign(new Error(`AI service error (${r.status}): ${String(msg).slice(0, 160)}`), { status: 502 });
  }
  return r.json();
}

export function fail(res, e) {
  return res.status(e.status || 500).json({ error: e.message });
}
