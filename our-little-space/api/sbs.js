// Jalur cadangan khusus Storage Supabase (upload & lihat foto) buat jaringan yang ngeblok supabase.co.
// Rewrite biasa (/sb) nggak bisa dipakai buat Storage karena Supabase ngecek host aslinya ("Invalid tenant id").
export const config = { runtime: "edge" };
const SB = (process.env.VITE_SUPABASE_URL || "https://qbqrkxznegurqthvzvpr.supabase.co").replace(/\/$/, "");
const PASS = ["authorization", "apikey", "content-type", "x-upsert", "cache-control", "x-client-info", "range", "if-none-match"];
export default async function handler(req) {
  const u = new URL(req.url);
  const p = u.searchParams.get("p") || "";
  if (!p.startsWith("/storage/v1/")) return new Response("bad path", { status: 400 });
  const headers = new Headers();
  PASS.forEach(h => { const v = req.headers.get(h); if (v) headers.set(h, v); });
  const init = { method: req.method, headers, redirect: "follow" };
  if (!["GET", "HEAD"].includes(req.method)) { init.body = req.body; init.duplex = "half"; }
  const r = await fetch(SB + p, init);
  const out = new Headers();
  ["content-type", "content-length", "cache-control", "etag", "last-modified", "content-range", "accept-ranges"].forEach(h => { const v = r.headers.get(h); if (v) out.set(h, v); });
  return new Response(r.body, { status: r.status, headers: out });
}
