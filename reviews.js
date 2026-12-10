// GET /api/reviews — live reviews from your Google Business profile (Places API, New).
// Needs GOOGLE_PLACES_API_KEY and GOOGLE_PLACE_ID in the Vercel environment.
// Google returns up to 5 reviews per request; the site shows whatever Google returns.

export default async function handler(req, res) {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;

  if (!key || !placeId) {
    res.setHeader('Cache-Control', 'public, s-maxage=300');
    return res.status(200).json({ configured: false });
  }

  try {
    const r = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`, {
      headers: {
        'X-Goog-Api-Key': key,
        'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews',
      },
    });
    if (!r.ok) throw new Error(`places ${r.status}`);
    const d = await r.json();

    const reviews = (d.reviews || []).map((v) => ({
      author: v.authorAttribution?.displayName || 'Google user',
      authorUrl: v.authorAttribution?.uri || '',
      photo: v.authorAttribution?.photoUri || '',
      rating: v.rating || 0,
      text: v.text?.text || v.originalText?.text || '',
      when: v.relativePublishTimeDescription || '',
    })).filter((v) => v.text);

    // Fresh for an hour at the edge, so new reviews appear without redeploying.
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({
      configured: true,
      rating: d.rating || null,
      count: d.userRatingCount || reviews.length,
      mapsUrl: d.googleMapsUri || '',
      writeUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`,
      reviews,
    });
  } catch {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ configured: true, error: true });
  }
}
