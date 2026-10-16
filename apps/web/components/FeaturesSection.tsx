"use client";

import { CalendarDays, Wallet, Package, Bus } from "lucide-react";
import type { Locale } from "@/lib/i18n";
import { translations } from "@/lib/i18n";

interface FeaturesSectionProps {
  locale: Locale;
}

const featureIcons = [
  CalendarDays,
  Wallet,
  Package,
  Bus,
] as const;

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
          <div className="inline-flex items-center gap-2 rounded-full border border-[#244C3A]/15 bg-[#F6F2E9] px-4 py-1.5 text-sm font-medium text-[#244C3A] mb-6">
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
                className="group relative flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-6 transition-all duration-300 hover:border-[#B9D8C5] hover:shadow-md hover:shadow-[#244C3A]/5 hover:-translate-y-1"
              >
                {/* Icon */}
                <div className="flex items-center justify-center w-12 h-12 rounded-xl bg-[#F6F2E9] group-hover:bg-[#B9D8C5]/30 transition-colors">
                  <Icon
                    size={22}
                    className="text-[#244C3A]"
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

                {/* Subtle accent line */}
                <div className="absolute bottom-0 left-6 right-6 h-0.5 rounded-full bg-[#244C3A]/0 group-hover:bg-[#244C3A]/10 transition-all duration-300" />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
