// EEA, United Kingdom and Switzerland. Unknown countries fail closed to CMP.
export const GOOGLE_CMP_COUNTRIES = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" "));
export function usesGoogleCmp(country?: string | null) {
  return !country || !/^[A-Z]{2}$/.test(country) || country === "XX" || GOOGLE_CMP_COUNTRIES.has(country);
}
export function privacyRegionResponse(country?: string | null) {
  return Response.json({ googleCmp: usesGoogleCmp(country) }, {
    headers: { "cache-control": "private, no-store", "x-robots-tag": "noindex" },
  });
}
