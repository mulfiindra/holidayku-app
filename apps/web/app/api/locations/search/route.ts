import { NextRequest, NextResponse } from "next/server";
import {
  mapPhotonFeature,
  rankIndonesiaFirst,
  LocationSuggestion,
  LocationSearchResponse,
} from "@/lib/locations";

const PHOTON_API_BASE = "https://photon.komoot.io/api";
const PHOTON_TIMEOUT_MS = 5000;
const MAX_QUERY_LENGTH = 150;
const MIN_QUERY_LENGTH = 3;

export async function GET(request: NextRequest): Promise<NextResponse<LocationSearchResponse>> {
  try {
    const { searchParams } = new URL(request.url);
    const rawQuery = searchParams.get("q") ?? searchParams.get("query") ?? "";
    const trimmed = rawQuery.trim();

    // 1. Validation
    if (!trimmed) {
      return NextResponse.json(
        {
          status: "error",
          data: [],
          message: "Query pencarian lokasi wajib diisi.",
        },
        { status: 400 }
      );
    }

    if (trimmed.length < MIN_QUERY_LENGTH) {
      return NextResponse.json(
        {
          status: "error",
          data: [],
          message: `Query pencarian lokasi minimal ${MIN_QUERY_LENGTH} karakter.`,
        },
        { status: 400 }
      );
    }

    if (trimmed.length > MAX_QUERY_LENGTH) {
      return NextResponse.json(
        {
          status: "error",
          data: [],
          message: `Query pencarian lokasi maksimal ${MAX_QUERY_LENGTH} karakter.`,
        },
        { status: 400 }
      );
    }

    // 2. Fetch from Photon with Timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), PHOTON_TIMEOUT_MS);

    try {
      const photonUrl = `${PHOTON_API_BASE}/?q=${encodeURIComponent(trimmed)}&limit=15`;
      const res = await fetch(photonUrl, {
        signal: controller.signal,
        headers: {
          Accept: "application/json",
          "User-Agent": "HolidaykuApp/1.0 (https://holidayku.app)",
        },
      });

      clearTimeout(timeoutId);

      if (!res.ok) {
        return NextResponse.json(
          {
            status: "error",
            data: [],
            message: "Pencarian lokasi sementara tidak tersedia.",
          },
          { status: 502 }
        );
      }

      let json: any;
      try {
        json = await res.json();
      } catch {
        return NextResponse.json(
          {
            status: "error",
            data: [],
            message: "Pencarian lokasi sementara tidak tersedia.",
          },
          { status: 502 }
        );
      }

      const rawFeatures = Array.isArray(json?.features) ? json.features : [];

      // 3. Map to LocationSuggestion and deduplicate
      const seenDisplayNames = new Set<string>();
      const mappedList: LocationSuggestion[] = [];

      for (const feat of rawFeatures) {
        const item = mapPhotonFeature(feat);
        if (item) {
          const key = item.displayName.toLowerCase();
          if (!seenDisplayNames.has(key)) {
            seenDisplayNames.add(key);
            mappedList.push(item);
          }
        }
      }

      // 4. Apply Indonesia-First Ranking
      const ranked = rankIndonesiaFirst(mappedList, 7);

      return NextResponse.json({
        status: "success",
        data: ranked,
      });
    } catch (fetchErr: any) {
      clearTimeout(timeoutId);

      // Handle Timeout / Abort
      if (fetchErr.name === "AbortError") {
        return NextResponse.json(
          {
            status: "error",
            data: [],
            message: "Pencarian lokasi sementara tidak tersedia.",
          },
          { status: 504 }
        );
      }

      return NextResponse.json(
        {
          status: "error",
          data: [],
          message: "Pencarian lokasi sementara tidak tersedia.",
        },
        { status: 502 }
      );
    }
  } catch (err: any) {
    // Unexpected error fallback - do not expose internal stack trace
    return NextResponse.json(
      {
        status: "error",
        data: [],
        message: "Pencarian lokasi sementara tidak tersedia.",
      },
      { status: 500 }
    );
  }
}
