import { Plane, Clock, Plus, Train, Car } from "lucide-react";

export const instant = false;

export default function TransportationPlaceholderPage() {
  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
              <Plane size={20} />
            </span>
            Transportation Management
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Simpan nomor tiket, jadwal keberangkatan, dan rincian moda transportasi liburanmu.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 self-start sm:self-center">
          <Clock size={14} />
          Tahap Pengembangan (Coming Soon)
        </span>
      </div>

      {/* Action preview */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FFF7ED] text-[#EA580C] border border-[#FFEDD5] cursor-not-allowed"
          >
            <Plane size={13} />
            <span>Penerbangan</span>
          </button>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#6B7280] bg-white border border-[#E5E7EB] cursor-not-allowed"
          >
            <Train size={13} />
            <span>Kereta Api</span>
          </button>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#6B7280] bg-white border border-[#E5E7EB] cursor-not-allowed"
          >
            <Car size={13} />
            <span>Sewa Mobil / Bus</span>
          </button>
        </div>

        <button
          type="button"
          disabled
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-gray-100 text-gray-400 cursor-not-allowed"
        >
          <Plus size={14} />
          <span>Tambah Transportasi</span>
        </button>
      </div>

      {/* Cards preview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 opacity-75">
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Plane size={16} />
              </span>
              <div>
                <h4 className="text-xs font-bold text-[#1F2937]">Garuda Indonesia — GA 402</h4>
                <p className="text-[11px] text-[#6B7280]">Jakarta (CGK) → Bali (DPS)</p>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              Terkonfirmasi
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-[11px] text-gray-400 block">Waktu Keberangkatan</span>
              <span className="font-semibold text-gray-800">07:30 WIB (Terminal 3)</span>
            </div>
            <div>
              <span className="text-[11px] text-gray-400 block">Perkiraan Tiba</span>
              <span className="font-semibold text-gray-800">10:25 WITA</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Car size={16} />
              </span>
              <div>
                <h4 className="text-xs font-bold text-[#1F2937]">Sewa Mobil Toyota Innova</h4>
                <p className="text-[11px] text-[#6B7280]">Pick-up di Bandara Ngurah Rai</p>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
              Dengan Supir
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <span className="text-[11px] text-gray-400 block">Durasi Sewa</span>
              <span className="font-semibold text-gray-800">3 Hari Penuh</span>
            </div>
            <div>
              <span className="text-[11px] text-gray-400 block">Kontak Driver</span>
              <span className="font-semibold text-gray-800">Bli Wayan (+62 812-xxxx)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
