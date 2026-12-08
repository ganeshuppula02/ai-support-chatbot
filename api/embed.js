// POST { texts: string[], type: "document" | "query" } -> { vectors: number[][] }
// Turns text into embedding vectors so we can search by meaning.
import { gemini, fail, EMBED_MODEL, EMBED_DIMS } from "./_gemini.js";

const MAX_TEXTS = 200, MAX_CHARS = 2000, BATCH = 100;

function normalize(v) {
  const n = Math.sqrt(v.reduce((s, x) => s + x * x, 0)) || 1;
  return v.map(x => +(x / n).toFixed(5));
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const { texts, type } = req.body || {};
  if (!Array.isArray(texts) || !texts.length || texts.length > MAX_TEXTS)
    return res.status(400).json({ error: `Send 1-${MAX_TEXTS} texts.` });

  const taskType = type === "query" ? "RETRIEVAL_QUERY" : "RETRIEVAL_DOCUMENT";
  try {
    const vectors = [];
    for (let i = 0; i < texts.length; i += BATCH) {
      const batch = texts.slice(i, i + BATCH).map(t => ({
        model: `models/${EMBED_MODEL}`,
        content: { parts: [{ text: String(t).slice(0, MAX_CHARS) }] },
        taskType,
        outputDimensionality: EMBED_DIMS,
      }));
      const data = await gemini(`models/${EMBED_MODEL}:batchEmbedContents`, { requests: batch });
      vectors.push(...data.embeddings.map(e => normalize(e.values)));
    }
    return res.status(200).json({ vectors });
  } catch (e) { return fail(res, e); }
}
