import Link from "next/link";
import {
  Compass,
  Calendar,
  CheckSquare,
  Wallet,
  PlusCircle,
  ArrowRight,
  Sparkles,
  Info,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

export const instant = false;

export default async function DashboardOverviewPage() {
  const user = await getCurrentUser();

  const statCards = [
    {
      title: "Jumlah Perjalanan",
      value: "0 Perjalanan",
      status: "Belum ada perjalanan dibuat",
      icon: Compass,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-100",
    },
    {
      title: "Perjalanan Mendatang",
      value: "Belum Ada",
      status: "Jadwalkan liburan barumu",
      icon: Calendar,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-100",
    },
    {
      title: "Progress Checklist",
      value: "—",
      status: "Checklist belum dibuat",
      icon: CheckSquare,
      color: "text-emerald-600",
      bgColor: "bg-emerald-50",
      borderColor: "border-emerald-100",
    },
    {
      title: "Ringkasan Anggaran",
      value: "Rp 0",
      status: "Belum ada alokasi anggaran",
      icon: Wallet,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-100",
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#F97316] to-[#EA580C] rounded-2xl p-6 sm:p-8 text-white shadow-sm">
        <div className="relative z-10 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur-xs mb-3 text-orange-50">
            <Sparkles size={14} />
            <span>Selamat Datang di Holidayku</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold">
            Halo, {user?.name || "Traveler"}!
          </h2>
          <p className="text-sm sm:text-base text-orange-100 mt-1.5 leading-relaxed">
            Mulai rencanakan liburan impianmu. Atur agenda harian, daftar barang bawaan, transportasi, dan pantau pengeluaran dalam satu dasbor.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/dashboard/create-trip"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#EA580C] font-semibold text-xs sm:text-sm hover:bg-orange-50 transition-all shadow-xs"
            >
              <PlusCircle size={16} />
              <span>Buat Perjalanan Baru</span>
            </Link>
            <Link
              href="/dashboard/manage-trips"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/15 text-white hover:bg-black/25 font-semibold text-xs sm:text-sm transition-all"
            >
              <span>Lihat Daftar Trip</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Decorative circle */}
        <div className="absolute -right-8 -bottom-16 w-56 h-56 rounded-full bg-white/10 blur-xl pointer-events-none" />
      </div>

      {/* 4 Summary Cards (Empty State / Placeholder as per Flowchart) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-[#1F2937]">Ringkasan Aktivitas</h3>
          <span className="text-xs text-[#6B7280]">Status Perjalanan Terkini</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-shadow"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-[#6B7280]">{card.title}</span>
                  <div className={`w-9 h-9 rounded-xl ${card.bgColor} ${card.color} flex items-center justify-center shrink-0`}>
                    <Icon size={18} />
                  </div>
                </div>
                <div className="text-xl font-bold text-[#1F2937] mb-1">{card.value}</div>
                <div className="text-xs text-[#9CA3AF] flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-gray-300" />
                  <span>{card.status}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Flowchart / Quick Roadmap Guidance */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-2xs">
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 rounded-xl bg-orange-50 text-[#F97316] shrink-0 mt-0.5">
            <Info size={18} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-[#1F2937]">Panduan Alur Liburan Holidayku</h4>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Ikuti langkah-langkah terstruktur berikut untuk mempersiapkan perjalananmu secara optimal.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-xl bg-[#FFFBF8] border border-[#FFEDD5]">
            <span className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider block mb-1">
              Langkah 1
            </span>
            <p className="text-xs font-semibold text-[#1F2937]">Buat Rencana Trip</p>
            <p className="text-[11px] text-[#6B7280] mt-1">
              Tentukan destinasi, tanggal liburan, dan pilih jenis perjalanan Solo atau Group.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFBF8] border border-[#FFEDD5]">
            <span className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider block mb-1">
              Langkah 2
            </span>
            <p className="text-xs font-semibold text-[#1F2937]">Susun Jadwal & Persiapan</p>
            <p className="text-[11px] text-[#6B7280] mt-1">
              Atur itinerary harian, catat tiket/transportasi, dan centang checklist barang bawaan.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFBF8] border border-[#FFEDD5]">
            <span className="text-[11px] font-bold text-[#EA580C] uppercase tracking-wider block mb-1">
              Langkah 3
            </span>
            <p className="text-xs font-semibold text-[#1F2937]">Bagikan Kode Perjalanan</p>
            <p className="text-[11px] text-[#6B7280] mt-1">
              Bagikan Trip Code kepada teman atau keluarga agar mereka bisa melihat detail trip tanpa login.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
