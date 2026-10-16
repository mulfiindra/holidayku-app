import { CheckSquare, Clock, Plus, Check } from "lucide-react";

export const instant = false;

export default function ChecklistPlaceholderPage() {
  const sampleItems = [
    { category: "Dokumen & Identitas", items: ["KTP / Paspor", "Tiket Pesawat & Bukti Booking Hotel", "Kartu Asuransi Perjalanan"] },
    { category: "Elektronik & Gadget", items: ["Charger HP & Powerbank", "Kamera & Memory Card", "Adaptor Colokan Universal"] },
    { category: "Pakaian & Perlengkapan", items: ["Baju Ganti & Pakaian Renang", "Kacamata Hitam & Topi", "Sunscreen SPF 50+ & Obat Pribadi"] },
  ];

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
              <CheckSquare size={20} />
            </span>
            Packing Checklist
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            Pastikan seluruh barang bawaan dan kebutuhan liburanmu sudah siap sebelum berangkat.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 self-start sm:self-center">
          <Clock size={14} />
          Tahap Pengembangan (Coming Soon)
        </span>
      </div>

      {/* Progress placeholder */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-[#1F2937]">Status Kesiapan Barang Bawaan</span>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Pratinjau daftar barang bawaan yang sering dibutuhkan saat liburan.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-[#EA580C] bg-[#FFF7ED] px-3 py-1.5 rounded-lg border border-[#FFEDD5]">
            Pratinjau Template
          </span>
          <button
            type="button"
            disabled
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gray-100 text-gray-400 cursor-not-allowed"
          >
            <Plus size={14} />
            <span>Tambah Item</span>
          </button>
        </div>
      </div>

      {/* Categories grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 opacity-75">
        {sampleItems.map((group) => (
          <div
            key={group.category}
            className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs space-y-3"
          >
            <h4 className="text-xs font-bold text-[#1F2937] pb-2 border-b border-gray-100">
              {group.category}
            </h4>
            <div className="space-y-2">
              {group.items.map((item, idx) => (
                <div
                  key={item}
                  className="flex items-center gap-2.5 p-2 rounded-lg bg-gray-50 border border-gray-100 select-none text-xs text-gray-700"
                >
                  <div className={`w-4 h-4 rounded-md flex items-center justify-center border ${idx === 0 ? "bg-[#F97316] border-[#F97316] text-white" : "border-gray-300 bg-white"}`}>
                    {idx === 0 && <Check size={10} />}
                  </div>
                  <span className={idx === 0 ? "line-through text-gray-400" : ""}>{item}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
