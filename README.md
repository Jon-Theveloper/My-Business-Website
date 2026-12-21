# Webco website — final version

Two copies of the same site. **Deploy one of them**, not both.

| Folder | What it is | Use it when |
|---|---|---|
| `html-version/` | Plain HTML, CSS and JavaScript. No build step. | You want the simplest, most SEO-friendly option (recommended). |
| `react-version/` | React + Vite, same design and same content. | You plan to grow the site into an app. |
| `supabase/schema.sql` | Database table for the contact form. | Run once in Supabase. |
| `docs/webgpu-references.md` | The WebGPU spec links. | Reference. |

Both copies share the same stylesheet, copy, `/api/contact` and `/api/reviews` functions, light mode by default with a visible dark mode button, a purple/gold palette, and Privacy Policy + Terms of Service links in every footer.

## 1. Database (Supabase)
1. Open your **webco** project -> SQL Editor -> paste `supabase/schema.sql` -> Run. It is safe to re-run and adds missing columns if `enquiries` already exists.
2. Copy the project URL and the **service_role** key (Settings -> API) into Vercel as `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. The table has row-level security with no public policies, so only the server function can read or write it.

## 2. Live Google reviews
The reviews section stays **hidden until this is set up**, so nothing fake is ever shown.
1. Google Cloud Console -> create a project -> enable **Places API (New)** -> create an API key. Restrict it to *Places API (New)* only.
2. Find your **Place ID** with Google's Place ID Finder (search your business name).
3. Add `GOOGLE_PLACES_API_KEY` and `GOOGLE_PLACE_ID` in Vercel and redeploy.
4. New reviews appear automatically (the response refreshes about every hour).

Limits to know: Google's Places API returns at most **5 reviews** per request, chosen by Google, plus your overall rating and total count. Showing every review needs the Google Business Profile API (owner OAuth and approval from Google). Google also requires billing to be enabled on the Cloud project; this volume is normally within the free monthly credit, but check Google's current pricing.

## 3. Deploy to Vercel
1. Push the folder you chose to GitHub.
2. Vercel -> Add New Project -> import the repo. Set **Root Directory** to `html-version` or `react-version`.
   - HTML: no build command, no output directory.
   - React: framework preset Vite (`npm run build`, output `dist`).
3. Add the environment variables from `.env.example`.
4. Turn on **Web Analytics** (Project -> Analytics). Both versions already include the tracking script.
5. Domain: add it in Project -> Domains, then replace `https://jontheveloper.vercel.app` in `sitemap.xml`, `robots.txt` and the canonical/OG tags with your final address.

## 4. Things to finish by hand
- **Barber Boy and Nail Tech Studio** show a typographic tile because I had no screenshots. Save images in `img/projects/` and set `image: '...webp'` (React: `src/content.js`; HTML: add an `<img>` like the other cards).
- The social share image (`assets/img/og-image.png`) is a simple branded card. Replace it if you have a nicer one.
- Contact form notifications: submissions are stored in Supabase. To get an email or WhatsApp alert, create an n8n workflow with a webhook and put its URL in `N8N_WEBHOOK_URL`.

## 5. What was and wasn't tested
Tested here in a headless browser: both versions load with no console errors, menu, light/dark toggle, form validation and submit (mocked API), page links, mobile width (no sideways scroll), reviews rendering with mock data (text is escaped), and the WebGPU shader compiling and drawing (software renderer). The two API functions were tested against mocked Supabase and Google responses.

**Not tested** (needs your accounts or real devices): the live Supabase insert, the live Google Places call, Vercel Analytics, real-GPU WebGPU performance, screen readers, and Lighthouse/accessibility scores. Run these after deploying and fix anything they flag.

Notes: the React version uses `#privacy`, `#terms` and `#catalog` addresses (no router needed) and renders in the browser, so the HTML version is the better one for Google search. The privacy policy and terms are drafts written for this business; have them reviewed before relying on them.
