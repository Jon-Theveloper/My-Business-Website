// Vercel serverless function: receives the contact form and stores it in Supabase.
// Set SUPABASE_URL and either SUPABASE_SECRET_KEY (new sb_secret_ key) or
// SUPABASE_SERVICE_ROLE_KEY (legacy service_role JWT) in Vercel environment variables.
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

  // Vercel's Supabase link adds these with a STORAGE_ prefix; plain names still win if set by hand.
  const url = process.env.SUPABASE_URL || process.env.STORAGE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.STORAGE_SUPABASE_SECRET_KEY || process.env.STORAGE_SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error("Contact form: SUPABASE_URL or a Supabase server key is not set");
    return res.status(500).json({ error: "Server is not configured." });
  }

  try {
    const headers = {
      apikey: key,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    };
    // New sb_secret_ keys are not JWTs and must not be sent as Bearer tokens.
    // Legacy service_role keys are JWTs, so include Authorization for those.
    if (!key.startsWith("sb_secret_")) {
      headers.Authorization = "Bearer " + key;
    }

    const r = await fetch(url.replace(/\/$/, "") + "/rest/v1/enquiries", {
      method: "POST",
      headers,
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
      const details = await r.text();
      console.error("Contact form: Supabase insert failed", r.status, details);
      return res.status(502).json({ error: "Could not save your message." });
    }

    const rows = await r.json();
    console.log("New website enquiry saved", rows && rows[0] && rows[0].id, service || "(no service chosen)");
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("Contact form: unexpected error", err);
    return res.status(500).json({ error: "Something went wrong." });
  }
};
