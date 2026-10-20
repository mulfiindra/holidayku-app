import type { Metadata } from "next";
import { Josefin_Sans } from "next/font/google";
import "./globals.css";

const josefinSans = Josefin_Sans({
  subsets: ["latin"],
  variable: "--font-josefin-sans",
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
    <html lang="id" className={`${josefinSans.variable} scroll-smooth`}>
      <body className="min-h-screen antialiased font-sans bg-white text-[#1F2937]">
        {children}
      </body>
    </html>
  );
}
