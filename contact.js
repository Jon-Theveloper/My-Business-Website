// Vercel serverless function: receives the contact form and stores it in Supabase.
// Required environment variables (Vercel > Project > Settings > Environment Variables):
//   SUPABASE_URL                e.g. https://fxkwxodcykmuxzvgujqr.supabase.co
//   SUPABASE_SERVICE_ROLE_KEY   Supabase > Project Settings > API Keys > service_role / secret key
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = {}; }
  }

  // Honeypot: real visitors never see or fill this field. Pretend success for bots.
  if (body.website) return res.status(200).json({ ok: true });

  const clean = (v, max) => String(v == null ? "" : v).trim().slice(0, max);
  const name = clean(body.name, 100);
  const email = clean(body.email, 200);
  const service = clean(body.type, 60);
  const message = clean(body.message, 3000);

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || body.consent !== true) {
    return res.status(400).json({ error: "Please complete all required fields." });
  }

  const url = process.env.https://fxkwxodcykmuxzvgujqr.supabase.co;
  const key = process.env.Ssb_publishable_aQyjJEThekK2FuyYLD38sw_yMtcSI2S;
  if (!url || !key) {
    console.error("Contact form: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not set");
    return res.status(500).json({ error: "Server is not configured." });
  }

  try {
    const r = await fetch(url.replace(/\/$/, "") + "/rest/v1/enquiries", {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        name,
        email,
        service,
        message,
        consent: true,
        user_agent: clean(req.headers["user-agent"], 300),
      }),
    });

    if (!r.ok) {
      console.error("Contact form: Supabase insert failed", r.status, await r.text());
      return res.status(502).json({ error: "Could not save your message." });
    }

    const rows = await r.json();
    // Shows up in Vercel > Project > Logs. Contains no personal details.
    console.log("New website enquiry saved", rows && rows[0] && rows[0].id, service || "(no service chosen)");
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Contact form: unexpected error", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
};
