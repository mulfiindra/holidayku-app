// @ts-ignore
import { describe, it, expect } from "bun:test";
import {
  formatPhotonDisplayName,
  mapPhotonFeature,
  rankIndonesiaFirst,
  LocationSuggestion,
} from "../lib/locations";
import { GET } from "../app/api/locations/search/route";
import { NextRequest } from "next/server";

describe("Location Helpers & Ranking Logic", () => {
  it("formatPhotonDisplayName formats hierarchy correctly without duplicates", () => {
    const props = {
      name: "Kawah Putih",
      district: "Brusel",
      city: "Rancabali",
      county: "Kabupaten Bandung",
      state: "Jawa Barat",
      country: "Indonesia",
      countrycode: "ID",
    };
    const displayName = formatPhotonDisplayName(props);
    expect(displayName).toBe(
      "Kawah Putih, Brusel, Rancabali, Kabupaten Bandung, Jawa Barat, Indonesia"
    );
  });

  it("formatPhotonDisplayName handles street with housenumber", () => {
    const props = {
      name: "Stasiun Bandung",
      street: "Jalan Kebon Kawung",
      housenumber: "43",
      city: "Bandung",
      country: "Indonesia",
    };
    const displayName = formatPhotonDisplayName(props);
    expect(displayName).toBe("Stasiun Bandung, Jalan Kebon Kawung No. 43, Bandung, Indonesia");
  });

  it("formatPhotonDisplayName deduplicates parts when city equals name", () => {
    const props = {
      name: "Paris",
      city: "Paris",
      state: "Île-de-France",
      country: "France",
    };
    const displayName = formatPhotonDisplayName(props);
    expect(displayName).toBe("Paris, Île-de-France, France");
  });

  it("mapPhotonFeature correctly transforms GeoJSON feature", () => {
    const feature = {
      type: "Feature",
      properties: {
        name: "Pantai Kuta",
        city: "Badung",
        state: "Bali",
        country: "Indonesia",
        countrycode: "ID",
      },
    };
    const mapped = mapPhotonFeature(feature);
    expect(mapped).not.toBeNull();
    expect(mapped?.name).toBe("Pantai Kuta");
    expect(mapped?.country).toBe("Indonesia");
    expect(mapped?.countryCode).toBe("id");
    expect(mapped?.displayName).toBe("Pantai Kuta, Badung, Bali, Indonesia");
  });

  it("mapPhotonFeature returns null if feature lacks name", () => {
    const feature = {
      type: "Feature",
      properties: {
        city: "Bandung",
        country: "Indonesia",
      },
    };
    expect(mapPhotonFeature(feature)).toBeNull();
  });

  it("rankIndonesiaFirst puts Indonesian results before international results while preserving relative order", () => {
    const list: LocationSuggestion[] = [
      {
        name: "Paris",
        displayName: "Paris, France",
        country: "France",
        countryCode: "fr",
      },
      {
        name: "Paris van Java (Bandung)",
        displayName: "Paris van Java, Bandung, Indonesia",
        country: "Indonesia",
        countryCode: "id",
      },
      {
        name: "Paris Texas",
        displayName: "Paris, Texas, United States",
        country: "United States",
        countryCode: "us",
      },
      {
        name: "Paris Kediri",
        displayName: "Paris Kediri, Jawa Timur, Indonesia",
        country: "Indonesia",
        countryCode: "id",
      },
    ];

    const ranked = rankIndonesiaFirst(list, 7);
    expect(ranked.length).toBe(4);
    // Indonesian first, in order
    expect(ranked[0].name).toBe("Paris van Java (Bandung)");
    expect(ranked[1].name).toBe("Paris Kediri");
    // International second, in order
    expect(ranked[2].name).toBe("Paris");
    expect(ranked[3].name).toBe("Paris Texas");
  });

  it("rankIndonesiaFirst respects limit parameter", () => {
    const items: LocationSuggestion[] = Array.from({ length: 10 }).map((_, i) => ({
      name: `Location ${i}`,
      displayName: `Location ${i}, Indonesia`,
      country: "Indonesia",
      countryCode: "id",
    }));

    const ranked = rankIndonesiaFirst(items, 5);
    expect(ranked.length).toBe(5);
  });

  it("rankIndonesiaFirst still includes international results when no Indonesian result exists", () => {
    const items: LocationSuggestion[] = [
      { name: "Tokyo", displayName: "Tokyo, Japan", country: "Japan", countryCode: "jp" },
      { name: "Kyoto", displayName: "Kyoto, Japan", country: "Japan", countryCode: "jp" },
    ];
    const ranked = rankIndonesiaFirst(items, 7);
    expect(ranked.length).toBe(2);
    expect(ranked[0].name).toBe("Tokyo");
    expect(ranked[1].name).toBe("Kyoto");
  });
});

describe("API Route: /api/locations/search", () => {
  it("API-01: Rejects empty query with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/locations/search?q=");
    const res = await GET(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe("error");
    expect(json.message).toContain("wajib diisi");
  });

  it("API-02: Rejects query shorter than 3 characters with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/locations/search?q=ab");
    const res = await GET(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe("error");
    expect(json.message).toContain("minimal 3 karakter");
  });

  it("Rejects query longer than 150 characters with 400", async () => {
    const longQuery = "a".repeat(151);
    const req = new NextRequest(`http://localhost:3000/api/locations/search?q=${longQuery}`);
    const res = await GET(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe("error");
    expect(json.message).toContain("maksimal 150 karakter");
  });

  it("API-03 & API-04 & API-05: Valid query proxies to Photon and applies Indonesia-first ranking", async () => {
    const originalFetch = globalThis.fetch;
    // Mock Photon response
    globalThis.fetch = async (url: any) => {
      expect(String(url)).toContain("https://photon.komoot.io/api");
      return new Response(
        JSON.stringify({
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              properties: {
                name: "London",
                country: "United Kingdom",
                countrycode: "GB",
                state: "Greater London",
              },
            },
            {
              type: "Feature",
              properties: {
                name: "London Bakery",
                city: "Bandung",
                state: "Jawa Barat",
                country: "Indonesia",
                countrycode: "ID",
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    try {
      const req = new NextRequest("http://localhost:3000/api/locations/search?q=London");
      const res = await GET(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe("success");
      expect(json.data.length).toBe(2);
      // Indonesian ranked first
      expect(json.data[0].name).toBe("London Bakery");
      expect(json.data[0].countryCode).toBe("id");
      // International retained
      expect(json.data[1].name).toBe("London");
      expect(json.data[1].countryCode).toBe("gb");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("API-06: Photon returns empty results", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response(
        JSON.stringify({
          type: "FeatureCollection",
          features: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    };

    try {
      const req = new NextRequest("http://localhost:3000/api/locations/search?q=NonExistentPlace12345");
      const res = await GET(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.status).toBe("success");
      expect(json.data).toEqual([]);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("API-07: Photon timeout returns graceful error response", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      const err = new Error("The operation was aborted");
      err.name = "AbortError";
      throw err;
    };

    try {
      const req = new NextRequest("http://localhost:3000/api/locations/search?q=Kawah%20Putih");
      const res = await GET(req);
      expect([504, 502]).toContain(res.status);
      const json = await res.json();
      expect(json.status).toBe("error");
      expect(json.message).toBe("Pencarian lokasi sementara tidak tersedia.");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("API-08: Malformed Photon response handled gracefully", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      return new Response("<html>Not Found</html>", {
        status: 200,
        headers: { "Content-Type": "text/html" },
      });
    };

    try {
      const req = new NextRequest("http://localhost:3000/api/locations/search?q=Bandung");
      const res = await GET(req);
      expect([502, 500]).toContain(res.status);
      const json = await res.json();
      expect(json.status).toBe("error");
      expect(json.message).toBe("Pencarian lokasi sementara tidak tersedia.");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
