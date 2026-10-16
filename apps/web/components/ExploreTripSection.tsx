"use client";

import { useState } from "react";
import { Search, AlertCircle, Loader2, Ticket } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface ExploreTripSectionProps {
  locale: Locale;
}

type ExploreState = "idle" | "loading" | "error-empty" | "error-invalid";

export default function ExploreTripSection({ locale }: ExploreTripSectionProps) {
  const t = translations[locale].explore;
  const [code, setCode] = useState("");
  const [state, setState] = useState<ExploreState>("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed = code.trim();
    if (!trimmed) {
      setState("error-empty");
      return;
    }

    setState("loading");

    // NOTE: Backend endpoint for trip-code lookup (GET /trips/:code) is not yet
    // implemented. This UI is ready; connect it once the endpoint is available.
    await new Promise((r) => setTimeout(r, 800)); // Simulate network delay
    setState("error-invalid");
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCode(e.target.value.toUpperCase());
    if (state !== "idle" && state !== "loading") setState("idle");
  };

  const errorMessage =
    state === "error-empty"
      ? t.errorEmpty
      : state === "error-invalid"
      ? t.errorInvalid
      : null;

  return (
    <section
      id="explore"
      className="py-24 bg-white"
      aria-labelledby="explore-heading"
    >
      <div className="mx-auto max-w-2xl px-6 text-center">
        {/* Icon */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#F6F2E9] mb-8 mx-auto">
          <Ticket size={30} className="text-[#244C3A]" aria-hidden="true" />
        </div>

        <h2
          id="explore-heading"
          className="text-3xl sm:text-4xl font-bold text-[#1F2937] mb-4"
        >
          {t.title}
        </h2>
        <p className="text-lg text-[#6B7280] mb-10">{t.description}</p>

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          aria-label="Explore Trip by code"
          noValidate
        >
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <div className="relative flex-1 max-w-sm mx-auto sm:mx-0">
              <label htmlFor="trip-code-input" className="sr-only">
                {t.placeholder}
              </label>
              <input
                id="trip-code-input"
                type="text"
                value={code}
                onChange={handleChange}
                placeholder={t.placeholder}
                maxLength={20}
                autoComplete="off"
                spellCheck={false}
                aria-required="true"
                aria-describedby={errorMessage ? "trip-code-error" : "trip-code-hint"}
                aria-invalid={!!errorMessage}
                className={`w-full rounded-xl border px-4 py-3.5 text-base font-mono tracking-widest text-[#1F2937] placeholder:font-sans placeholder:tracking-normal placeholder:text-gray-400 outline-none transition-all focus:ring-2 focus:ring-[#244C3A]/30 ${
                  errorMessage
                    ? "border-red-300 bg-red-50 focus:border-red-400"
                    : "border-gray-200 bg-white focus:border-[#244C3A]/50"
                }`}
              />
            </div>
            <button
              type="submit"
              disabled={state === "loading"}
              id="explore-trip-button"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#244C3A] px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-[#1a3829] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#244C3A]"
            >
              {state === "loading" ? (
                <>
                  <Loader2
                    size={18}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  {t.loading}
                </>
              ) : (
                <>
                  <Search size={18} aria-hidden="true" />
                  {t.button}
                </>
              )}
            </button>
          </div>

          {/* Error Message */}
          {errorMessage && (
            <div
              id="trip-code-error"
              role="alert"
              className="mt-3 flex items-center justify-center gap-2 text-sm text-red-600"
            >
              <AlertCircle size={15} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Hint */}
          {!errorMessage && (
            <p
              id="trip-code-hint"
              className="mt-4 text-sm text-[#6B7280]"
            >
              {t.note}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
