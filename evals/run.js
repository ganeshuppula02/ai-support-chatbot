// Automatic quality check: asks 10 test questions and grades the answers.
// Usage: GEMINI_API_KEY=your_key npm run eval
import { readFile } from "node:fs/promises";
import { chunkDoc, topK } from "../rag.js";
import embed from "../api/embed.js";
import chat from "../api/chat.js";

// Call an API handler directly, without a web server.
function call(handler, body) {
  return new Promise((resolve, reject) => {
    const res = { code: 200, status(c) { this.code = c; return this; },
      json(o) { this.code < 300 ? resolve(o) : reject(new Error(o.error)); } };
    handler({ method: "POST", body }, res).catch(reject);
  });
}

const dir = new URL("../samples/", import.meta.url);
const docs = await Promise.all(["faq.txt", "menu.txt", "policies.txt"]
  .map(async name => ({ name, text: await readFile(new URL(name, dir), "utf8") })));
const pieces = docs.flatMap(chunkDoc);
const { vectors } = await call(embed, { texts: pieces.map(p => p.text), type: "document" });
const chunks = pieces.map((p, i) => ({ id: i + 1, ...p, vec: vectors[i] }));
console.log(`Indexed ${chunks.length} chunks.\n`);

const tests = JSON.parse(await readFile(new URL("./questions.json", import.meta.url), "utf8"));
let passed = 0;
for (const t of tests) {
  await new Promise(r => setTimeout(r, 1000));   // stay under free-tier rate limits
  try {
  const [qv] = (await call(embed, { texts: [t.q], type: "query" })).vectors;
  const hits = topK(chunks, qv);
  const out = await call(chat, { question: t.q, businessName: "Brew & Bloom Café",
    context: hits.map(h => ({ id: h.id, source: h.source, text: h.text })) });
  const a = out.answer.toLowerCase();
  const problems = [];
  for (const w of t.must_include || []) if (!a.includes(w.toLowerCase())) problems.push(`missing "${w}"`);
  for (const w of t.must_not_include || []) if (a.includes(w.toLowerCase())) problems.push(`contains "${w}"`);
  if (t.handoff !== null && out.handoff !== t.handoff) problems.push(`handoff=${out.handoff}, expected ${t.handoff}`);
  const ok = problems.length === 0; if (ok) passed++;
  console.log(`${ok ? "✅" : "❌"} ${t.q}\n   → ${out.answer.replace(/\n/g, " ")}${ok ? "" : `\n   ⚠ ${problems.join("; ")}`}\n`);
  } catch (e) { console.log(`⚠️  ${t.q}\n   → ERROR: ${e.message}\n`); }
}
console.log(`Score: ${passed}/${tests.length} passed`);
process.exit(passed === tests.length ? 0 : 1);
