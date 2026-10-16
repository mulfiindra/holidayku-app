import Link from "next/link";
import { PlusCircle, Clock, ArrowLeft, AlertTriangle } from "lucide-react";

export const instant = false;

export default function CreateTripPlaceholderPage() {
  return (
    <div className="space-y-6">
      {/* Back button */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-xs font-medium text-[#6B7280] hover:text-[#F97316] transition-colors"
      >
        <ArrowLeft size={14} />
        <span>Kembali ke Dashboard</span>
      </Link>

      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
              <PlusCircle size={20} />
            </span>
            Create Your Trip
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Mulai rencanakan destinasi liburan baru dan tentukan jadwal keberangkatan.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 self-start sm:self-center">
          <Clock size={14} />
          Tahap Pengembangan (Coming Soon)
        </span>
      </div>

      {/* Feature Notice Banner */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-3">
        <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-800 leading-relaxed">
          <p className="font-semibold text-amber-900 mb-0.5">Informasi Fitur Pembuatan Trip</p>
          <p>
            Formulir di bawah ini merupakan pratinjau struktur antarmuka (UI Placeholder). Logika penyimpanan database, pemilihan kategori solo/group, dan pembuatan kode perjalanan unik (Trip Code) akan diimplementasikan pada fase berikutnya sesuai spesifikasi.
          </p>
        </div>
      </div>

      {/* Disabled Form Preview (UI Only) */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-6 sm:p-8 shadow-2xs max-w-2xl">
        <div className="space-y-5 opacity-70 pointer-events-none select-none">
          {/* Trip Name */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Nama Perjalanan / Trip
            </label>
            <input
              type="text"
              disabled
              placeholder="Contoh: Liburan Akhir Tahun di Bali"
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-400 cursor-not-allowed"
            />
          </div>

          {/* Destination */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Destinasi Utama
            </label>
            <input
              type="text"
              disabled
              placeholder="Contoh: Bali, Indonesia"
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-400 cursor-not-allowed"
            />
          </div>

          {/* Trip Type (Solo / Group) */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Jenis Perjalanan
            </label>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 border-2 border-orange-200 bg-orange-50/40 rounded-xl text-center">
                <span className="text-xs font-semibold text-orange-900 block">Solo Trip</span>
                <span className="text-[11px] text-orange-700">Perjalanan mandiri</span>
              </div>
              <div className="p-3 border border-gray-200 bg-gray-50 rounded-xl text-center">
                <span className="text-xs font-semibold text-gray-700 block">Group Trip</span>
                <span className="text-[11px] text-gray-500">Bersama teman / keluarga</span>
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                Tanggal Mulai
              </label>
              <input
                type="text"
                disabled
                placeholder="DD/MM/YYYY"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-400 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                Tanggal Selesai
              </label>
              <input
                type="text"
                disabled
                placeholder="DD/MM/YYYY"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-400 cursor-not-allowed"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1.5">
              Deskripsi Singkat (Opsional)
            </label>
            <textarea
              rows={3}
              disabled
              placeholder="Catatan umum atau rencana khusus untuk perjalanan ini..."
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl text-gray-400 cursor-not-allowed"
            />
          </div>

          {/* Submit Button (Disabled) */}
          <button
            type="button"
            disabled
            className="w-full py-3 rounded-xl font-semibold text-sm bg-gray-200 text-gray-500 cursor-not-allowed"
          >
            Simpan & Generate Trip Code (Segera Hadir)
          </button>
        </div>
      </div>
    </div>
  );
}
