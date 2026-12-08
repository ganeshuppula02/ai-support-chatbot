// RAG helpers shared by the browser app and the eval script.

export const CHUNK_CHARS = 400;   // small, single-topic chunks retrieve more precisely
export const TOP_K = 4;

// Split a document by paragraphs, then pack paragraphs into chunks of ~400 chars.
// Each chunk starts with the document's title so it keeps its context.
export function chunkDoc(doc) {
  const paras = doc.text.replace(/\r/g, "").split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
  const title = paras[0]?.split("\n")[0].slice(0, 100) || doc.name;
  const chunks = []; let cur = "";
  for (const p of paras) {
    if (cur && (cur.length + p.length) > CHUNK_CHARS) { chunks.push(cur); cur = ""; }
    if (p.length > CHUNK_CHARS * 1.5) {           // very long paragraph: hard-split it
      for (let i = 0; i < p.length; i += CHUNK_CHARS) chunks.push(p.slice(i, i + CHUNK_CHARS));
      continue;
    }
    cur += (cur ? "\n\n" : "") + p;
  }
  if (cur) chunks.push(cur);
  return chunks.map(c => ({ source: doc.name, text: c.startsWith(title) ? c : `${title}\n${c}` }));
}

// Vectors are normalized, so the dot product equals cosine similarity.
export function dot(a, b) { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; }

export function topK(chunks, queryVec, k = TOP_K) {
  return chunks.map(c => ({ ...c, score: dot(queryVec, c.vec) }))
    .sort((a, b) => b.score - a.score).slice(0, k);
}

// Include the previous question so follow-ups like "how much is it?" still find the right chunks.
export function retrievalQuery(history, question) {
  const lastUser = [...history].reverse().find(m => m.role === "user")?.text || "";
  return lastUser ? `${lastUser}\n${question}` : question;
}
