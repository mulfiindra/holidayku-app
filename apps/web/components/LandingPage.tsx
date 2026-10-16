"use client";

import { useState } from "react";
import type { Locale } from "@/lib/i18n";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturesSection from "@/components/FeaturesSection";
import HowItWorksSection from "@/components/HowItWorksSection";
import ExploreTripSection from "@/components/ExploreTripSection";
import FinalCTASection from "@/components/FinalCTASection";
import Footer from "@/components/Footer";

export default function LandingPage() {
  const [locale, setLocale] = useState<Locale>("id");

  return (
    <>
      <Navbar locale={locale} onLocaleChange={setLocale} />
      <main id="main-content">
        <HeroSection locale={locale} />
        <FeaturesSection locale={locale} />
        <HowItWorksSection locale={locale} />
        <ExploreTripSection locale={locale} />
        <FinalCTASection locale={locale} />
      </main>
      <Footer locale={locale} />
    </>
  );
}
