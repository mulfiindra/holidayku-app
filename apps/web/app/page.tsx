import type { Metadata } from "next";
import LandingPage from "@/components/LandingPage";

export const metadata: Metadata = {
  title: "Holidayku – Rencanakan Liburanmu dalam Satu Tempat",
  description:
    "Holidayku membantu kamu menyusun itinerary, checklist barang bawaan, transportasi, dan anggaran perjalanan dalam satu platform yang terorganisasi.",
};

export default function Home() {
  return <LandingPage />;
}
