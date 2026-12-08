// Local dev server: serves the site and runs api/*.js like Vercel does.
// Usage: GEMINI_API_KEY=your_key npm run dev   -> http://localhost:3000
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import embed from "./api/embed.js";
import chat from "./api/chat.js";

const routes = { "/api/embed": embed, "/api/chat": chat };
const types = { ".html": "text/html", ".txt": "text/plain", ".js": "text/javascript",
                ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };

http.createServer(async (req, res) => {
  const url = req.url.split("?")[0];
  if (routes[url]) {
    let raw = ""; for await (const c of req) raw += c;
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
    res.status = code => { res.statusCode = code; return res; };
    res.json = obj => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    return routes[url](req, res).catch(e => res.status(500).json({ error: e.message }));
  }
  const path = normalize(decodeURIComponent(url)).replace(/^(\.\.[/\\])+/, "");
  const file = join(process.cwd(), path === "/" ? "index.html" : path);
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": types[extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch { res.writeHead(404); res.end("Not found"); }
}).listen(process.env.PORT || 3000, () => console.log(`Running at http://localhost:${process.env.PORT || 3000}`));
