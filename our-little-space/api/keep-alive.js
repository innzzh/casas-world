// Dipanggil otomatis oleh Vercel Cron sekali sehari (lihat vercel.json).
// Mengirim satu permintaan kecil ke Supabase supaya project gratis tidak di-pause karena sepi.
export default async function handler(req, res) {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return res.status(500).json({ ok: false, error: "VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY belum diisi di Vercel" });
  }
  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/rest/v1/wishes?select=id&limit=1`, {
      headers: { apikey: key }
    });
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status, at: new Date().toISOString() });
  } catch (err) {
    return res.status(502).json({ ok: false, error: String(err) });
  }
}
