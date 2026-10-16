"use client";

import { CalendarDays, Wallet, Package, Bus } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface FeaturesSectionProps {
  locale: Locale;
}

const featureIcons = [CalendarDays, Wallet, Package, Bus] as const;

export default function FeaturesSection({ locale }: FeaturesSectionProps) {
  const t = translations[locale].features;

  return (
    <section
      id="features"
      className="py-24 bg-white"
      aria-labelledby="features-heading"
    >
      <div className="mx-auto max-w-6xl px-6">
        {/* Section Header */}
        <div className="mx-auto max-w-2xl text-center mb-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F97316]/20 bg-[#FFF7ED] px-4 py-1.5 text-sm font-medium text-[#F97316] mb-6">
            Fitur Utama
          </div>
          <h2
            id="features-heading"
            className="text-3xl sm:text-4xl font-bold text-[#1F2937] leading-tight"
            style={{ whiteSpace: "pre-line" }}
          >
            {t.title}
          </h2>
          <p className="mt-4 text-lg text-[#6B7280]">{t.description}</p>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.items.map((feature, i) => {
            const Icon = featureIcons[i];
            return (
              <div
                key={feature.title}
                className="group flex flex-col gap-4 rounded-2xl border border-[#E5E7EB] bg-white p-6 transition-all duration-300 hover:border-[#F97316]/30 hover:shadow-sm hover:-translate-y-1"
              >
                {/* Icon */}
                <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#FFF7ED] group-hover:bg-[#FED7AA]/50 transition-colors">
                  <Icon
                    size={22}
                    className="text-[#F97316]"
                    aria-hidden="true"
                  />
                </div>

                {/* Text */}
                <div>
                  <h3 className="text-base font-semibold text-[#1F2937] mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-[#6B7280] leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
