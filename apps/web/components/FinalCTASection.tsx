"use client";

import { ArrowRight } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface FinalCTASectionProps {
  locale: Locale;
}

export default function FinalCTASection({ locale }: FinalCTASectionProps) {
  const t = translations[locale].finalCta;

  return (
    <section
      id="create-trip"
      className="py-24 bg-[#244C3A] relative overflow-hidden"
      aria-labelledby="cta-heading"
    >
      {/* Background decoration */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-white/5" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#B9D8C5]/10" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[#1a3829]/40" />
      </div>

      <div className="relative mx-auto max-w-3xl px-6 text-center">
        <h2
          id="cta-heading"
          className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white leading-tight"
          style={{ whiteSpace: "pre-line" }}
        >
          {t.title}
        </h2>
        <p className="mt-5 text-lg text-[#B9D8C5]">{t.description}</p>

        <div className="mt-10 flex justify-center">
          <a
            href="#"
            id="final-cta-button"
            className="inline-flex items-center gap-3 rounded-xl bg-[#E8AD72] px-8 py-4 text-base font-bold text-[#1F2937] shadow-lg shadow-black/20 transition-all hover:bg-[#e09f5a] hover:shadow-xl hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t.button}
            <ArrowRight size={20} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
