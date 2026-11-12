"use client";

import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";
import TravelIllustration from "@/components/TravelIllustration";

interface HeroSectionProps {
  locale: Locale;
}

export default function HeroSection({ locale }: HeroSectionProps) {
  const hero = translations[locale].hero;

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center overflow-hidden bg-[#FFF7ED] dark:bg-gray-950 transition-colors duration-200"
      aria-labelledby="hero-heading"
    >
      {/* Subtle decorative blobs */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-[#F97316]/8 dark:bg-[#F97316]/15 blur-2xl" />
        <div className="absolute -bottom-20 -left-20 w-72 h-72 rounded-full bg-[#F97316]/6 dark:bg-[#F97316]/10 blur-2xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-6 grid lg:grid-cols-2 gap-10 lg:gap-16 items-center w-full pt-20 pb-16">
        {/* ── Left: Text Content ── */}
        <div className="max-w-xl">
          <h1
            id="hero-heading"
            className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-[#1F2937] dark:text-white leading-tight tracking-tight"
            style={{ whiteSpace: "pre-line" }}
          >
            {hero.headline}
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[#6B7280] dark:text-gray-300 leading-relaxed max-w-md">
            {hero.description}
          </p>

          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <a
              href="#create-trip"
              id="hero-cta-primary"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F97316] px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-[#F97316]/25 transition-all hover:bg-[#EA580C] hover:shadow-lg hover:shadow-[#F97316]/30 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
            >
              {hero.ctaPrimary}
            </a>
            <a
              href="#explore"
              id="hero-cta-secondary"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#F97316]/30 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 px-6 py-3.5 text-sm font-semibold text-[#1F2937] dark:text-gray-100 transition-all hover:border-[#F97316]/50 hover:bg-white dark:hover:bg-gray-800 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F97316]"
            >
              {hero.ctaSecondary}
            </a>
          </div>

          {/* Credibility row */}
          <div className="mt-8 flex items-center gap-6">
            <div className="text-center">
              <p className="text-xl font-bold text-[#1F2937] dark:text-white">Solo</p>
              <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-0.5">& Group Trip</p>
            </div>
            <div className="w-px h-8 bg-[#F97316]/20 dark:bg-gray-700" aria-hidden="true" />
            <div className="text-center">
              <p className="text-xl font-bold text-[#1F2937] dark:text-white">4+</p>
              <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-0.5">
                {locale === "id" ? "Fitur Utama" : "Core Features"}
              </p>
            </div>
            <div className="w-px h-8 bg-[#F97316]/20 dark:bg-gray-700" aria-hidden="true" />
            <div className="text-center">
              <p className="text-xl font-bold text-[#1F2937] dark:text-white">Free</p>
              <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-0.5">
                {locale === "id" ? "Untuk Semua" : "For Everyone"}
              </p>
            </div>
          </div>
        </div>

        {/* ── Right: Travel Illustration — desktop only ── */}
        <div className="hidden lg:flex items-center justify-center" aria-hidden="true">
          <TravelIllustration className="w-full max-w-md xl:max-w-lg drop-shadow-sm" />
        </div>
      </div>
    </section>
  );
}
