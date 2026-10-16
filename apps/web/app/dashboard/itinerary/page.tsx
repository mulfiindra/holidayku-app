import { Calendar, Clock, Plus, MapPin } from "lucide-react";

export const instant = false;

export default function ItineraryPlaceholderPage() {
  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
              <Calendar size={20} />
            </span>
            Itinerary Planner
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Susun jadwal perjalanan harian, waktu aktivitas, dan lokasi destinasi liburanmu.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 self-start sm:self-center">
          <Clock size={14} />
          Tahap Pengembangan (Coming Soon)
        </span>
      </div>

      {/* Tabs & Controls Preview (Placeholder) */}
      <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-2 overflow-x-auto">
        <button
          type="button"
          disabled
          className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#FFF7ED] text-[#EA580C] border border-[#FFEDD5] cursor-not-allowed shrink-0"
        >
          Hari 1 — Kedatangan & Eksplorasi
        </button>
        <button
          type="button"
          disabled
          className="px-4 py-2 text-xs sm:text-sm font-medium rounded-xl text-[#6B7280] hover:bg-gray-100 cursor-not-allowed shrink-0"
        >
          Hari 2 — Wisata Alam & Pantai
        </button>
        <button
          type="button"
          disabled
          className="px-4 py-2 text-xs sm:text-sm font-medium rounded-xl text-[#6B7280] hover:bg-gray-100 cursor-not-allowed shrink-0"
        >
          Hari 3 — Kepulangan
        </button>
      </div>

      {/* Schedule Items Preview (UI Only) */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 shadow-2xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <div>
            <span className="text-xs font-bold text-[#1F2937]">Pratinjau Agenda Aktivitas</span>
            <p className="text-[11px] text-[#6B7280]">
              Pengelolaan penambahan, pengubahan, dan urutan jadwal akan hadir di fase berikutnya.
            </p>
          </div>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-400 cursor-not-allowed"
          >
            <Plus size={14} />
            <span>Tambah Aktivitas</span>
          </button>
        </div>

        <div className="space-y-3 opacity-75">
          <div className="p-3.5 rounded-xl border border-gray-100 bg-[#FAFAFA] flex items-start gap-4">
            <span className="text-xs font-bold text-[#EA580C] bg-orange-50 px-2 py-1 rounded-md shrink-0">
              09:00 WIB
            </span>
            <div className="flex-1">
              <h4 className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                Tiba di Bandara & Pengambilan Bagasi
              </h4>
              <p className="text-xs text-[#6B7280] mt-0.5 flex items-center gap-1">
                <MapPin size={12} className="text-gray-400" />
                <span>Bandara Internasional Ngurah Rai</span>
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-gray-100 bg-[#FAFAFA] flex items-start gap-4">
            <span className="text-xs font-bold text-[#EA580C] bg-orange-50 px-2 py-1 rounded-md shrink-0">
              12:30 WIB
            </span>
            <div className="flex-1">
              <h4 className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                Check-in Villa & Istirahat Siang
              </h4>
              <p className="text-xs text-[#6B7280] mt-0.5 flex items-center gap-1">
                <MapPin size={12} className="text-gray-400" />
                <span>Seminyak, Bali</span>
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-gray-100 bg-[#FAFAFA] flex items-start gap-4">
            <span className="text-xs font-bold text-[#EA580C] bg-orange-50 px-2 py-1 rounded-md shrink-0">
              16:30 WIB
            </span>
            <div className="flex-1">
              <h4 className="text-xs sm:text-sm font-semibold text-[#1F2937]">
                Menikmati Sunset & Makan Malam Tepi Pantai
              </h4>
              <p className="text-xs text-[#6B7280] mt-0.5 flex items-center gap-1">
                <MapPin size={12} className="text-gray-400" />
                <span>Pantai Jimbaran</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
