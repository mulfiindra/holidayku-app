import Link from "next/link";
import { Compass, PlusCircle, Search, Filter, Clock } from "lucide-react";

export const instant = false;

export default function ManageTripsPlaceholderPage() {
  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
              <Compass size={20} />
            </span>
            Manage Trip
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Lihat daftar perjalanan aktif, bagikan kode trip, dan kelola rincian liburanmu.
          </p>
        </div>

        <Link
          href="/dashboard/create-trip"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs sm:text-sm transition-all shadow-xs self-start sm:self-center"
        >
          <PlusCircle size={16} />
          <span>Buat Trip Baru</span>
        </Link>
      </div>

      {/* Filter and Search Bar (Placeholder) */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            disabled
            placeholder="Cari perjalanan berdasarkan nama atau destinasi..."
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#9CA3AF] cursor-not-allowed"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold bg-white border border-[#E5E7EB] rounded-xl text-[#9CA3AF] cursor-not-allowed"
          >
            <Filter size={14} />
            <span>Semua Trip</span>
          </button>
        </div>
      </div>

      {/* Empty State Card */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-2xs">
        <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-4 border border-orange-100">
          <Compass size={28} />
        </div>
        <h3 className="text-base font-bold text-[#1F2937] mb-1.5">
          Belum Ada Perjalanan Tersimpan
        </h3>
        <p className="text-xs sm:text-sm text-[#6B7280] max-w-sm mx-auto leading-relaxed mb-6">
          Kamu belum membuat perjalanan apapun. Mulai dengan membuat perjalanan pertama untuk mengelola jadwal, transportasi, dan anggaranmu.
        </p>

        <Link
          href="/dashboard/create-trip"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs"
        >
          <PlusCircle size={16} />
          <span>Buat Perjalanan Pertama</span>
        </Link>

        <div className="mt-8 pt-6 border-t border-[#F3F4F6] flex items-center justify-center gap-1.5 text-xs text-[#9CA3AF]">
          <Clock size={13} />
          <span>Fitur integrasi data perjalanan tersimpan akan aktif pada tahap berikutnya.</span>
        </div>
      </div>
    </div>
  );
}
