import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Holidayku – Rencanakan Liburanmu dalam Satu Tempat",
  description:
    "Holidayku membantu kamu menyusun itinerary, checklist barang bawaan, transportasi, dan anggaran perjalanan dalam satu platform yang terorganisasi.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning className={`${manrope.variable} scroll-smooth`}>
      <body className="min-h-screen antialiased font-sans bg-white dark:bg-gray-950 text-[#1F2937] dark:text-gray-100 transition-colors duration-150">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
