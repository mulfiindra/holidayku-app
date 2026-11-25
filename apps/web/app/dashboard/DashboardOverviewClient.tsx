"use client";

import Link from "next/link";
import {
  Compass,
  Calendar,
  PlusCircle,
  ArrowRight,
  Sparkles,
  Info,
  MapPin,
} from "lucide-react";
import { useLocale } from "@/context/LocaleContext";

interface RecentTripItem {
  id: string;
  trip_type: string;
  trip_code: string;
  trip_name: string;
  destination: string;
  start_date: string;
  end_date: string;
}

interface DashboardOverviewClientProps {
  userName?: string | null;
  totalTrips: number;
  upcomingTrips: number;
  pastTrips: number;
  ongoingTrips: number;
  recentTrips: RecentTripItem[];
}

export default function DashboardOverviewClient({
  userName,
  totalTrips,
  upcomingTrips,
  pastTrips,
  ongoingTrips,
  recentTrips,
}: DashboardOverviewClientProps) {
  const { locale } = useLocale();
  const isId = locale === "id";
  const dateLocale = isId ? "id-ID" : "en-US";

  const statCards = [
    {
      title: isId ? "Jumlah Perjalanan" : "Total Trips",
      value: isId
        ? `${totalTrips} Perjalanan`
        : `${totalTrips} ${totalTrips === 1 ? "Trip" : "Trips"}`,
      status:
        totalTrips === 0
          ? isId
            ? "Belum ada perjalanan dibuat"
            : "No trips created yet"
          : isId
            ? `${upcomingTrips} aktif/mendatang, ${pastTrips} selesai`
            : `${upcomingTrips} active/upcoming, ${pastTrips} completed`,
      icon: Compass,
      color: "text-orange-600 dark:text-orange-400",
      bgColor: "bg-orange-50 dark:bg-orange-950/40",
      borderColor: "border-orange-100 dark:border-orange-900/30",
    },
    {
      title: isId ? "Perjalanan Mendatang" : "Upcoming Trips",
      value:
        upcomingTrips > 0
          ? isId
            ? `${upcomingTrips} Perjalanan`
            : `${upcomingTrips} ${upcomingTrips === 1 ? "Trip" : "Trips"}`
          : isId
            ? "Belum Ada"
            : "None Yet",
      status:
        upcomingTrips > 0
          ? isId
            ? `${ongoingTrips > 0 ? `${ongoingTrips} sedang berjalan, ` : ""}${upcomingTrips} terjadwal`
            : `${ongoingTrips > 0 ? `${ongoingTrips} ongoing, ` : ""}${upcomingTrips} scheduled`
          : isId
            ? "Jadwalkan liburan barumu"
            : "Schedule your next holiday",
      icon: Calendar,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-50 dark:bg-blue-950/40",
      borderColor: "border-blue-100 dark:border-blue-900/30",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#F97316] to-[#EA580C] rounded-2xl p-6 sm:p-8 text-white shadow-sm">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-xs mb-3 text-orange-50">
            <Sparkles size={14} />
            <span>{isId ? "Selamat Datang di Holidayku" : "Welcome to Holidayku"}</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-orange-100">
            {isId ? `Halo, ${userName || "Traveler"}!` : `Hello, ${userName || "Traveler"}!`}
          </h2>
          <p className="text-sm sm:text-base text-orange-100 mt-1.5 leading-relaxed">
            {isId
              ? "Mulai rencanakan liburan impianmu. Atur agenda harian, daftar barang bawaan, transportasi, dan pantau pengeluaran dalam satu dasbor."
              : "Start planning your dream vacation. Organize daily itineraries, packing checklists, transportation, and track expenses in one dashboard."}
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/dashboard/create-trip"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 text-[#EA580C] dark:text-white! font-semibold text-xs sm:text-sm hover:bg-orange-50 dark:hover:bg-gray-800 transition-all shadow-xs"
            >
              <PlusCircle size={16} />
              <span>{isId ? "Buat Perjalanan Baru" : "Create New Trip"}</span>
            </Link>
            <Link
              href="/dashboard/manage-trips"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/15 text-white hover:bg-black/25 font-semibold text-xs sm:text-sm transition-all"
            >
              <span>{isId ? "Lihat Daftar Trip" : "View Trip List"}</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Decorative circle */}
        <div className="absolute -right-8 -bottom-16 w-56 h-56 rounded-full bg-white/10 blur-xl pointer-events-none" />
      </div>

      {/* Summary Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-[#1F2937] dark:text-white">
            {isId ? "Ringkasan Aktivitas" : "Activity Summary"}
          </h3>
          <span className="text-xs text-[#6B7280] dark:text-gray-400">
            {isId ? "Status Perjalanan Terkini" : "Latest Trip Status"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="bg-white dark:bg-gray-900 rounded-2xl border border-[#E5E7EB] dark:border-gray-800 p-5 shadow-2xs hover:shadow-xs transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-[#6B7280] dark:text-gray-400">
                    {card.title}
                  </span>
                  <div
                    className={`w-9 h-9 rounded-xl ${card.bgColor} ${card.color} flex items-center justify-center shrink-0`}
                  >
                    <Icon size={18} />
                  </div>
                </div>
                <div className="text-xl font-bold text-[#1F2937] dark:text-white mb-1">
                  {card.value}
                </div>
                <div className="text-xs text-[#9CA3AF] dark:text-gray-500 flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-gray-300 dark:bg-gray-600" />
                  <span className="line-clamp-1">{card.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Trips Section */}
      {recentTrips.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#E5E7EB] dark:border-gray-800 p-6 shadow-2xs transition-colors">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-[#1F2937] dark:text-white">
                {isId ? "Perjalanan Terkini" : "Recent Trips"}
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-0.5">
                {isId
                  ? "Daftar liburan terbaru yang sedang atau akan kamu jalani."
                  : "List of recent holidays you are currently taking or planning."}
              </p>
            </div>
            <Link
              href="/dashboard/manage-trips"
              className="text-xs font-semibold text-[#F97316] dark:text-orange-400 hover:text-[#EA580C] flex items-center gap-1"
            >
              <span>{isId ? "Kelola Semua Trip" : "Manage All Trips"}</span>
              <ArrowRight size={13} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {recentTrips.map((trip) => {
              const sFormatted = new Date(trip.start_date).toLocaleDateString(dateLocale, {
                day: "numeric",
                month: "short",
              });
              const eFormatted = new Date(trip.end_date).toLocaleDateString(dateLocale, {
                day: "numeric",
                month: "short",
                year: "numeric",
              });

              return (
                <div
                  key={trip.id}
                  className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-700/60 hover:border-orange-200 dark:hover:border-orange-800/60 transition-colors flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-orange-100 dark:bg-orange-950/60 text-[#EA580C] dark:text-orange-300">
                        {trip.trip_type === "solo" ? "Solo" : "Group"}
                      </span>
                      <span className="text-[10px] font-mono text-gray-500 dark:text-gray-400 font-semibold">
                        {trip.trip_code}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-[#1F2937] dark:text-white line-clamp-1">
                      {trip.trip_name}
                    </h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                      <MapPin size={12} className="text-gray-400 dark:text-gray-500 shrink-0" />
                      <span className="line-clamp-1">{trip.destination}</span>
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-gray-200/60 dark:border-gray-700/60 flex items-center gap-1.5 text-[11px] text-gray-600 dark:text-gray-400">
                    <Calendar size={12} className="text-[#F97316] dark:text-orange-400" />
                    <span>
                      {sFormatted} - {eFormatted}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Flowchart / Quick Roadmap Guidance */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#E5E7EB] dark:border-gray-800 p-6 shadow-2xs transition-colors">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 rounded-xl bg-orange-50 dark:bg-orange-950/50 text-[#F97316] dark:text-orange-400 shrink-0 mt-0.5">
            <Info size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#1F2937] dark:text-white">
              {isId ? "Panduan Alur Liburan Holidayku" : "Holidayku Trip Workflow Guide"}
            </h4>
            <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-0.5">
              {isId
                ? "Ikuti langkah-langkah terstruktur berikut untuk mempersiapkan perjalananmu secara optimal."
                : "Follow these structured steps to prepare your trip smoothly."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#FFFBF8] dark:bg-gray-800/60 border border-[#FFEDD5] dark:border-gray-700">
            <span className="text-[11px] font-bold text-[#EA580C] dark:text-orange-400 uppercase tracking-wider block mb-1">
              {isId ? "Langkah 1" : "Step 1"}
            </span>
            <p className="text-xs font-semibold text-[#1F2937] dark:text-white">
              {isId ? "Buat Rencana Trip" : "Create Trip Plan"}
            </p>
            <p className="text-[11px] text-[#6B7280] dark:text-gray-400 mt-1">
              {isId
                ? "Tentukan destinasi, tanggal liburan, dan pilih jenis perjalanan Solo atau Group."
                : "Set your destination, travel dates, and choose between Solo or Group trip."}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFBF8] dark:bg-gray-800/60 border border-[#FFEDD5] dark:border-gray-700">
            <span className="text-[11px] font-bold text-[#EA580C] dark:text-orange-400 uppercase tracking-wider block mb-1">
              {isId ? "Langkah 2" : "Step 2"}
            </span>
            <p className="text-xs font-semibold text-[#1F2937] dark:text-white">
              {isId ? "Susun Jadwal & Persiapan" : "Plan Schedule & Prep"}
            </p>
            <p className="text-[11px] text-[#6B7280] dark:text-gray-400 mt-1">
              {isId
                ? "Atur itinerary harian, catat tiket/transportasi, dan centang checklist barang bawaan."
                : "Arrange daily itineraries, log tickets/transport, and tick off your packing checklist."}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFBF8] dark:bg-gray-800/60 border border-[#FFEDD5] dark:border-gray-700">
            <span className="text-[11px] font-bold text-[#EA580C] dark:text-orange-400 uppercase tracking-wider block mb-1">
              {isId ? "Langkah 3" : "Step 3"}
            </span>
            <p className="text-xs font-semibold text-[#1F2937] dark:text-white">
              {isId ? "Bagikan Kode Perjalanan" : "Share Trip Code"}
            </p>
            <p className="text-[11px] text-[#6B7280] dark:text-gray-400 mt-1">
              {isId
                ? "Gunakan Trip Code unik yang dihasilkan sistem untuk memudahkan pencatatan dan referensi liburan."
                : "Use the system-generated unique Trip Code for easy tracking and holiday reference."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
