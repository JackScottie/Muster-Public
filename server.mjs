// Muster — dependency-free static server.
// npm start → http://127.0.0.1:5250 (honors PORT and HOST)
import { createServer } from "node:http";
import { readFile, stat, mkdir, writeFile, rename } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("./public/", import.meta.url)));
const PORT = Number(process.env.PORT) || 5250;
const HOST = process.env.HOST || "127.0.0.1";
// Google GNM Head v4.0 (Apache 2.0) for the realistic mannequin face. Cached
// outside public/ so it is never published; the live site loads it from
// Hugging Face instead.
const GNM_URL = "https://huggingface.co/google/gnm-v4/resolve/main/v4_0/gnm_openxr_head.npz";
const GNM_CACHE = resolve(fileURLToPath(new URL("./.cache/gnm/gnm_openxr_head.npz", import.meta.url)));
let gnmDownload = null;
async function gnmFile() {
  try { await stat(GNM_CACHE); return GNM_CACHE; } catch {}
  gnmDownload ??= (async () => {
    const r = await fetch(GNM_URL, { signal: AbortSignal.timeout(300000) });
    if (!r.ok) throw new Error(`download failed (${r.status})`);
    const buf = Buffer.from(await r.arrayBuffer());
    await mkdir(resolve(GNM_CACHE, ".."), { recursive: true });
    await writeFile(GNM_CACHE + ".part", buf);
    await rename(GNM_CACHE + ".part", GNM_CACHE);
    console.log(`[gnm] cached the GNM head model (${(buf.length / 1e6).toFixed(1)} MB)`);
    return GNM_CACHE;
  })().finally(() => { gnmDownload = null; });
  return gnmDownload;
}

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".mp4": "video/mp4", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8",
};

export function createApp() {
  return createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      return res.end(JSON.stringify({ ok: true, app: "muster" }));
    }
    if (url.pathname === "/vendor/gnm/gnm_openxr_head.npz") {
      try {
        const body = await readFile(await gnmFile());
        res.writeHead(200, { "content-type": "application/octet-stream", "cache-control": "max-age=86400" });
        return res.end(body);
      } catch (err) {
        res.writeHead(502, { "content-type": "text/plain" });
        return res.end("GNM head model unavailable: " + err.message);
      }
    }
    let rel;
    try { rel = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end("Bad request"); }
    if (rel.endsWith("/")) rel += "index.html";
    const file = normalize(join(ROOT, rel));
    if (!file.startsWith(ROOT + sep)) { res.writeHead(403); return res.end("Forbidden"); }
    try {
      const s = await stat(file);
      if (!s.isFile()) throw new Error("not a file");
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file).toLowerCase()] || "application/octet-stream", "cache-control": "no-cache" });
      res.end(body);
    } catch {
      res.writeHead(404, { "content-type": "text/plain" });
      res.end("Not found");
    }
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createApp().listen(PORT, HOST, () => {
    console.log(`Muster running at http://${HOST}:${PORT}/`);
  });
}
