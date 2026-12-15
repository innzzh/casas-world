// Jalur cadangan khusus Storage Supabase (upload & lihat foto) buat jaringan yang ngeblok supabase.co.
// Rewrite biasa (/sb) nggak bisa dipakai buat Storage karena Supabase ngecek host aslinya ("Invalid tenant id").
const SB = (process.env.VITE_SUPABASE_URL || "https://qbqrkxznegurqthvzvpr.supabase.co").trim().replace(/[/.\s]+$/, "");
const PASS = ["authorization", "apikey", "content-type", "x-upsert", "cache-control", "x-client-info", "range", "if-none-match"];
const BACK = ["content-type", "cache-control", "etag", "last-modified", "content-range", "accept-ranges"];

export default async function handler(req, res) {
  try {
    const u = new URL(req.url, "http://localhost");
    const p = u.searchParams.get("p") || "";
    if (!p.startsWith("/storage/v1/")) { res.statusCode = 400; return res.end("bad path"); }
    const headers = {};
    PASS.forEach(h => { const v = req.headers[h]; if (v) headers[h] = Array.isArray(v) ? v.join(",") : v; });
    let body;
    if (!["GET", "HEAD"].includes(req.method)) {
      const chunks = []; for await (const c of req) chunks.push(c); body = Buffer.concat(chunks);
    }
    const r = await fetch(SB + p, { method: req.method, headers, body });
    res.statusCode = r.status;
    BACK.forEach(h => { const v = r.headers.get(h); if (v) res.setHeader(h, v); });
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch (err) {
    res.statusCode = 502; res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ error: "proxy gagal", detail: String(err) }));
  }
}
