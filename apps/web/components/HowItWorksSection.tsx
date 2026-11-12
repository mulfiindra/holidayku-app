"use client";

import { PlusCircle, LayoutList, Smile } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface HowItWorksSectionProps {
  locale: Locale;
}

const stepIcons = [PlusCircle, LayoutList, Smile] as const;
const stepStyles = [
  {
    bg: "bg-[#F97316]",
    iconColor: "text-white",
    numColor: "text-white/50",
  },
  {
    bg: "bg-[#FED7AA] dark:bg-orange-900/50",
    iconColor: "text-[#EA580C] dark:text-orange-300",
    numColor: "text-[#EA580C]/40 dark:text-orange-200/40",
  },
  {
    bg: "bg-[#FFF7ED] dark:bg-gray-800",
    iconColor: "text-[#F97316] dark:text-orange-400",
    numColor: "text-[#F97316]/40 dark:text-gray-500",
  },
];

export default function HowItWorksSection({ locale }: HowItWorksSectionProps) {
  const t = translations[locale].howItWorks;

  return (
    <section
      id="how-it-works"
      className="py-24 bg-[#FFF7ED] dark:bg-gray-950 transition-colors duration-200"
      aria-labelledby="how-it-works-heading"
    >
      <div className="mx-auto max-w-6xl px-6">
        {/* Header */}
        <div className="mx-auto max-w-2xl text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F97316]/20 dark:border-gray-700 bg-white dark:bg-gray-800 px-4 py-1.5 text-sm font-medium text-[#F97316] dark:text-orange-400 mb-6">
            {locale === "id" ? "Cara Kerja" : "How It Works"}
          </div>
          <h2
            id="how-it-works-heading"
            className="text-3xl sm:text-4xl font-bold text-[#1F2937] dark:text-white leading-tight"
            style={{ whiteSpace: "pre-line" }}
          >
            {t.title}
          </h2>
        </div>

        {/* Steps */}
        <div className="relative grid md:grid-cols-3 gap-8">
          {/* Connector line (desktop) */}
          <div
            className="hidden md:block absolute top-12 left-[22%] right-[22%] h-px bg-gradient-to-r from-transparent via-[#F97316]/25 dark:via-orange-500/20 to-transparent"
            aria-hidden="true"
          />

          {t.steps.map((step, i) => {
            const Icon = stepIcons[i];
            const s = stepStyles[i];
            return (
              <div
                key={step.step}
                className="relative flex flex-col items-center text-center"
              >
                {/* Step icon block */}
                <div
                  className={`relative z-10 flex items-center justify-center w-24 h-24 rounded-2xl ${s.bg} shadow-sm mb-6 border border-transparent dark:border-gray-800`}
                >
                  <Icon size={36} className={s.iconColor} aria-hidden="true" />
                  <span
                    className={`absolute top-2 right-3 text-xs font-bold ${s.numColor}`}
                  >
                    {step.step}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-[#1F2937] dark:text-white mb-3">
                  {step.title}
                </h3>
                <p className="text-[#6B7280] dark:text-gray-400 leading-relaxed max-w-xs">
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
