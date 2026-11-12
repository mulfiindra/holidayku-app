"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, AlertCircle, Loader2, Ticket } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface ExploreTripSectionProps {
  locale: Locale;
}

type ExploreState = "idle" | "loading" | "error-empty" | "error-invalid";

export default function ExploreTripSection({ locale }: ExploreTripSectionProps) {
  const router = useRouter();
  const t = translations[locale].explore;
  const [code, setCode] = useState("");
  const [state, setState] = useState<ExploreState>("idle");
  const [customError, setCustomError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setCustomError(null);
      setState("error-empty");
      return;
    }

    setState("loading");
    setCustomError(null);

    try {
      const res = await fetch("/api/member/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed }),
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setState("error-invalid");
        setCustomError(
          data.message ||
            (locale === "id"
              ? "Kode akses tidak valid atau tidak aktif. Periksa kembali kode dari pengelola trip Anda."
              : "Invalid or inactive access code. Please check the code provided by your trip manager.")
        );
        return;
      }

      // Store member token locally as client backup
      if (typeof window !== "undefined" && data.token) {
        localStorage.setItem("holidayku_member_token", data.token);
        localStorage.setItem("holidayku_member_code", trimmed);
      }

      // Redirect to dedicated member trip page
      router.push(`/member-trip/${encodeURIComponent(trimmed)}`);
    } catch (err) {
      console.error("[ExploreTripSection Error]", err);
      setState("error-invalid");
      setCustomError(
        locale === "id"
          ? "Terjadi gangguan koneksi. Silakan periksa jaringan dan coba lagi."
          : "Network connection error. Please check your connection and try again."
      );
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCode(e.target.value.toUpperCase());
    if (state !== "idle" && state !== "loading") {
      setState("idle");
      setCustomError(null);
    }
  };

  const errorMessage =
    customError ||
    (state === "error-empty"
      ? t.errorEmpty
      : state === "error-invalid"
      ? t.errorInvalid
      : null);

  return (
    <section
      id="explore"
      className="py-24 bg-white dark:bg-gray-900 transition-colors duration-200"
      aria-labelledby="explore-heading"
    >
      <div className="mx-auto max-w-2xl px-6 text-center">
        {/* Icon */}
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FFF7ED] dark:bg-orange-950/40 mb-8 mx-auto border border-transparent dark:border-orange-900/30">
          <Ticket size={30} className="text-[#F97316] dark:text-orange-400" aria-hidden="true" />
        </div>

        <h2
          id="explore-heading"
          className="text-3xl sm:text-4xl font-bold text-[#1F2937] dark:text-white mb-4"
        >
          {t.title}
        </h2>
        <p className="text-lg text-[#6B7280] dark:text-gray-300 mb-10">{t.description}</p>

        {/* Form */}
        <form onSubmit={handleSubmit} aria-label="Explore Trip by code" noValidate>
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
                className={`w-full rounded-xl border px-4 py-3.5 text-base font-mono tracking-widest text-[#1F2937] dark:text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-[#6B7280] dark:placeholder:text-gray-500 outline-none transition-all focus:ring-2 focus:ring-[#F97316]/25 ${
                  errorMessage
                    ? "border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 focus:border-red-400"
                    : "border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-gray-800 focus:border-[#F97316]/50"
                }`}
              />
            </div>
            <button
              type="submit"
              disabled={state === "loading"}
              id="explore-trip-button"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 py-3.5 text-base font-semibold text-white transition-all hover:bg-[#EA580C] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316] shadow-md shadow-orange-500/20 cursor-pointer"
            >
              {state === "loading" ? (
                <>
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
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
              className="mt-3 flex items-center justify-center gap-2 text-sm text-red-600 dark:text-red-400"
            >
              <AlertCircle size={15} aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Hint */}
          {!errorMessage && (
            <p id="trip-code-hint" className="mt-4 text-sm text-[#6B7280] dark:text-gray-400">
              {t.note}
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
