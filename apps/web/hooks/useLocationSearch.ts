"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { LocationSuggestion, LocationSearchResponse } from "@/lib/locations";

export interface UseLocationSearchOptions {
  debounceMs?: number;
  enabled?: boolean;
}

export function useLocationSearch(
  query: string,
  options: UseLocationSearchOptions = {}
) {
  const { debounceMs = 300, enabled = true } = options;

  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const cacheRef = useRef<Map<string, LocationSuggestion[]>>(new Map());
  const activeQueryRef = useRef<string>("");

  const clearSuggestions = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setSuggestions([]);
    setIsLoading(false);
    setError(null);
  }, []);

  useEffect(() => {
    if (!enabled) {
      clearSuggestions();
      return;
    }

    const trimmed = query.trim();
    activeQueryRef.current = trimmed;

    // Rule: Only request suggestions when the query contains at least 3 characters
    if (trimmed.length < 3) {
      clearSuggestions();
      return;
    }

    // Check in-memory cache to prevent duplicate requests for the same query
    const cacheKey = trimmed.toLowerCase();
    if (cacheRef.current.has(cacheKey)) {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      setSuggestions(cacheRef.current.get(cacheKey) || []);
      setIsLoading(false);
      setError(null);
      return;
    }

    // Debounce
    setIsLoading(true);
    setError(null);

    const timer = setTimeout(async () => {
      // Abort previous in-flight request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await fetch(
          `/api/locations/search?q=${encodeURIComponent(trimmed)}`,
          {
            signal: controller.signal,
          }
        );

        const json: LocationSearchResponse = await res.json();

        // Check if query is still the latest active query
        if (activeQueryRef.current !== trimmed) {
          return;
        }

        if (res.ok && json.status === "success") {
          const results = json.data || [];
          cacheRef.current.set(cacheKey, results);
          setSuggestions(results);
          setError(null);
        } else {
          setError(json.message || "Pencarian lokasi sementara tidak tersedia.");
          setSuggestions([]);
        }
      } catch (err: any) {
        if (err.name === "AbortError") {
          // Request was intentionally cancelled, do nothing
          return;
        }
        if (activeQueryRef.current === trimmed) {
          setError("Gagal menghubungi server pencarian lokasi.");
          setSuggestions([]);
        }
      } finally {
        if (activeQueryRef.current === trimmed) {
          setIsLoading(false);
        }
      }
    }, debounceMs);

    return () => {
      clearTimeout(timer);
    };
  }, [query, debounceMs, enabled, clearSuggestions]);

  return {
    suggestions,
    isLoading,
    error,
    clearSuggestions,
  };
}
