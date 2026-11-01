/**
 * Holidayku - Location Autocomplete Types and Helpers
 * Maps Photon / OpenStreetMap responses and provides Indonesia-first ranking.
 */

export interface LocationSuggestion {
  name: string;
  displayName: string;
  country: string;
  countryCode: string;
}

export interface LocationSearchResponse {
  status: "success" | "error";
  data: LocationSuggestion[];
  message?: string;
}

export interface PhotonFeatureProperties {
  name?: string;
  osm_type?: string;
  osm_id?: number;
  osm_key?: string;
  osm_value?: string;
  type?: string;
  housenumber?: string;
  street?: string;
  district?: string;
  city?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country?: string;
  countrycode?: string;
  extra?: Record<string, any>;
}

export interface PhotonGeoJsonFeature {
  type: "Feature";
  properties: PhotonFeatureProperties;
  geometry?: {
    type: string;
    coordinates: number[];
  };
}

export interface PhotonGeoJsonResponse {
  type: "FeatureCollection";
  features: PhotonGeoJsonFeature[];
}

/**
 * Format Photon properties into a clean, comma-separated display hierarchy.
 * Deduplicates identical names (e.g. city === name).
 */
export function formatPhotonDisplayName(props: PhotonFeatureProperties): string {
  const parts: string[] = [];
  const seen = new Set<string>();

  const addPart = (val: string | undefined | null) => {
    if (!val) return;
    const trimmed = String(val).trim();
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      parts.push(trimmed);
    }
  };

  // 1. Primary place name
  addPart(props.name);

  // 2. Street with optional housenumber
  if (props.street) {
    const streetWithNum = props.housenumber
      ? `${props.street} No. ${props.housenumber}`
      : props.street;
    addPart(streetWithNum);
  }

  // 3. District / Sub-district / Village
  addPart(props.district);

  // 4. City / Town
  addPart(props.city);

  // 5. County / Regency (Kabupaten)
  addPart(props.county);

  // 6. State / Province (Provinsi)
  addPart(props.state);

  // 7. Country
  addPart(props.country);

  return parts.join(", ");
}

/**
 * Converts a raw Photon feature into a standardized LocationSuggestion object.
 * Returns null if the feature lacks a valid name.
 */
export function mapPhotonFeature(feature: any): LocationSuggestion | null {
  if (!feature || typeof feature !== "object") return null;
  const props: PhotonFeatureProperties = feature.properties || {};
  const rawName = props.name ? String(props.name).trim() : "";
  if (!rawName) return null;

  const country = (props.country || "").trim();
  const countryCode = (props.countrycode || "").trim().toLowerCase();
  const displayName = formatPhotonDisplayName(props);

  return {
    name: rawName,
    displayName,
    country,
    countryCode,
  };
}

/**
 * Indonesia-first ranking:
 * - Places Indonesian suggestions (countryCode === 'id') first.
 * - Places international suggestions after Indonesian ones.
 * - Preserves the internal relevance order returned by the provider within each country group.
 * - Slices the final results to the specified limit (default: 7).
 */
export function rankIndonesiaFirst(
  suggestions: LocationSuggestion[],
  limit = 7
): LocationSuggestion[] {
  const indonesiaList: LocationSuggestion[] = [];
  const internationalList: LocationSuggestion[] = [];

  for (const s of suggestions) {
    if (s.countryCode === "id") {
      indonesiaList.push(s);
    } else {
      internationalList.push(s);
    }
  }

  return [...indonesiaList, ...internationalList].slice(0, limit);
}
