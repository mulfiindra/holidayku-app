"use client";

import { PlusCircle, LayoutList, Smile } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface HowItWorksSectionProps {
  locale: Locale;
}

const stepIcons = [PlusCircle, LayoutList, Smile] as const;
const stepColors = [
  { bg: "bg-[#244C3A]", text: "text-white", step: "text-white/60" },
  { bg: "bg-[#E8AD72]", text: "text-[#1F2937]", step: "text-[#1F2937]/50" },
  { bg: "bg-[#B9D8C5]", text: "text-[#244C3A]", step: "text-[#244C3A]/50" },
];

export default function HowItWorksSection({ locale }: HowItWorksSectionProps) {
  const t = translations[locale].howItWorks;

  return (
    <section
      id="how-it-works"
      className="py-24 bg-[#F6F2E9]"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-6xl px-6">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#244C3A]/15 bg-white px-4 py-1.5 text-sm font-medium text-[#244C3A] mb-6">
            Cara Kerja
          </div>
          <h2
            id="how-it-works-heading"
            className="text-3xl sm:text-4xl font-bold text-[#1F2937] leading-tight"
            style={{ whiteSpace: "pre-line" }}
          >
            {t.title}
          </h2>
        </div>

        {/* Steps */}
        <div className="relative grid md:grid-cols-3 gap-8">
          {/* Connector line (desktop) */}
          <div
            className="hidden md:block absolute top-12 left-1/6 right-1/6 h-px bg-gradient-to-r from-transparent via-[#244C3A]/20 to-transparent"
            aria-hidden="true"
          />

          {t.steps.map((step, i) => {
            const Icon = stepIcons[i];
            const colors = stepColors[i];
            return (
              <div
                key={step.step}
                className="relative flex flex-col items-center text-center"
              >
                {/* Step icon circle */}
                <div
                  className={`relative z-10 flex items-center justify-center w-24 h-24 rounded-2xl ${colors.bg} shadow-lg mb-6`}
                >
                  <Icon size={36} className={colors.text} aria-hidden="true" />
                  {/* Step number */}
                  <span
                    className={`absolute top-2 right-3 text-xs font-bold ${colors.step}`}
                  >
                    {step.step}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-[#1F2937] mb-3">
                  {step.title}
                </h3>
                <p className="text-[#6B7280] leading-relaxed max-w-xs">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
