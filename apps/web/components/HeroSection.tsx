"use client";

import {
  CalendarDays,
  MapPin,
  CheckSquare,
  Wallet,
  CheckCheck,
} from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface HeroSectionProps {
  locale: Locale;
}

export default function HeroSection({ locale }: HeroSectionProps) {
  const t = translations[locale];
  const hero = t.hero;
  const mockup = t.mockup;

  return (
    <section
      id="home"
      className="relative min-h-screen flex items-center overflow-hidden bg-[#F6F2E9] pt-20"
      aria-labelledby="hero-heading"
    >
      {/* Subtle background decoration */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
      >
        <div className="absolute top-1/4 -left-32 w-96 h-96 rounded-full bg-[#B9D8C5]/30 blur-3xl" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 rounded-full bg-[#E8AD72]/20 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-6 py-20 lg:py-28 grid lg:grid-cols-2 gap-16 items-center w-full">
        {/* Left: Text Content */}
        <div className="max-w-xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-[#244C3A]/20 bg-white/80 px-4 py-1.5 text-sm font-medium text-[#244C3A] mb-8">
            <MapPin size={14} aria-hidden="true" />
            <span>Travel Planning App</span>
          </div>

          <h1
            id="hero-heading"
            className="text-4xl sm:text-5xl lg:text-6xl font-bold text-[#1F2937] leading-tight tracking-tight"
            style={{ whiteSpace: "pre-line" }}
          >
            {hero.headline}
          </h1>

          <p className="mt-6 text-lg text-[#6B7280] leading-relaxed">
            {hero.description}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row gap-3">
            <a
              href="#create-trip"
              id="hero-cta-primary"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#244C3A] px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-[#244C3A]/20 transition-all hover:bg-[#1a3829] hover:shadow-lg hover:shadow-[#244C3A]/25 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#244C3A]"
            >
              {hero.ctaPrimary}
            </a>
            <a
              href="#explore"
              id="hero-cta-secondary"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3.5 text-base font-semibold text-[#1F2937] transition-all hover:border-[#244C3A]/30 hover:bg-[#F6F2E9] hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#244C3A]"
            >
              {hero.ctaSecondary}
            </a>
          </div>
        </div>

        {/* Right: Dashboard Mockup */}
        <div className="hidden lg:flex justify-center" aria-hidden="true">
          <div className="relative w-full max-w-sm xl:max-w-md">
            {/* Main card */}
            <div className="rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-gray-200/80 overflow-hidden">
              {/* Card header */}
              <div className="bg-[#244C3A] px-5 py-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin size={16} className="text-[#B9D8C5]" />
                  <span className="text-white font-semibold text-sm">
                    {mockup.tripName}
                  </span>
                </div>
                <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white/90">
                  {mockup.tripLabel}
                </span>
              </div>

              <div className="p-5 space-y-5">
                {/* Destination & Dates */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#F6F2E9]">
                    <CalendarDays size={18} className="text-[#244C3A]" />
                  </div>
                  <div>
                    <p className="text-xs text-[#6B7280]">{mockup.destination}</p>
                    <p className="text-sm font-semibold text-[#1F2937]">
                      {mockup.dates}
                    </p>
                  </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-gray-100" />

                {/* Itinerary */}
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-3">
                    {mockup.itineraryTitle}
                  </p>
                  <div className="space-y-2">
                    {mockup.itineraryItems.map((item, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-xs font-mono text-[#6B7280] w-10 shrink-0">
                          {item.time}
                        </span>
                        <span className="text-sm text-[#1F2937]">
                          {item.activity}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Divider */}
                <div className="h-px bg-gray-100" />

                {/* Budget */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-1.5">
                      <Wallet size={14} className="text-[#244C3A]" />
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                        {mockup.budgetTitle}
                      </p>
                    </div>
                    <span className="text-xs text-[#6B7280]">
                      {mockup.budgetUsed} / {mockup.budgetTotal}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#E8AD72] transition-all"
                      style={{ width: `${mockup.budgetPercent}%` }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-right text-[#6B7280]">
                    {mockup.budgetPercent}% terpakai
                  </p>
                </div>

                {/* Divider */}
                <div className="h-px bg-gray-100" />

                {/* Packing Checklist */}
                <div>
                  <div className="flex items-center gap-1.5 mb-3">
                    <CheckSquare size={14} className="text-[#244C3A]" />
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                      {mockup.checklistTitle}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {mockup.checklistItems.map((item, i) => (
                      <div key={i} className="flex items-center gap-2.5">
                        <div
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                            item.done
                              ? "bg-[#244C3A]"
                              : "border border-gray-300 bg-white"
                          }`}
                        >
                          {item.done && (
                            <CheckCheck
                              size={10}
                              className="text-white"
                              strokeWidth={3}
                            />
                          )}
                        </div>
                        <span
                          className={`text-sm ${
                            item.done
                              ? "line-through text-[#6B7280]"
                              : "text-[#1F2937]"
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Floating accent card */}
            <div className="absolute -bottom-6 -left-8 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-lg flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#B9D8C5]/40 flex items-center justify-center shrink-0">
                <CheckCheck size={18} className="text-[#244C3A]" />
              </div>
              <div>
                <p className="text-xs text-[#6B7280]">Trip Ready</p>
                <p className="text-sm font-semibold text-[#244C3A]">2/4 done</p>
              </div>
            </div>
          </div>
        </div>

        {/* Mobile mockup (simplified) */}
        <div className="lg:hidden mt-4" aria-hidden="true">
          <div className="rounded-2xl border border-gray-200 bg-white shadow-xl overflow-hidden max-w-sm mx-auto">
            <div className="bg-[#244C3A] px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin size={16} className="text-[#B9D8C5]" />
                <span className="text-white font-semibold text-sm">
                  {mockup.tripName}
                </span>
              </div>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs text-white/90">
                {mockup.tripLabel}
              </span>
            </div>
            <div className="p-4">
              <p className="text-xs text-[#6B7280]">{mockup.destination}</p>
              <p className="text-sm font-semibold text-[#1F2937] mt-0.5">
                {mockup.dates}
              </p>
              <div className="mt-3 h-px bg-gray-100" />
              <div className="mt-3 space-y-1.5">
                {mockup.itineraryItems.map((item, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[#6B7280] w-10 shrink-0">
                      {item.time}
                    </span>
                    <span className="text-sm text-[#1F2937]">{item.activity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
