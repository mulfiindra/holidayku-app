"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  PlusCircle,
  ArrowLeft,
  Calendar,
  MapPin,
  User,
  Users,
  AlertCircle,
  Loader2,
  Sparkles,
  Plus,
  Trash2,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";

export default function CreateTripPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [tripName, setTripName] = useState("");
  const [destination, setDestination] = useState("");
  const [tripType, setTripType] = useState<"solo" | "group">("solo");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [description, setDescription] = useState("");
  const [members, setMembers] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    tripName?: string;
    destination?: string;
    dates?: string;
    description?: string;
  }>({});

  const handleTripTypeChange = (type: "solo" | "group") => {
    setTripType(type);
    if (type === "group") {
      if (members.length === 0) {
        setMembers([""]);
      }
    } else {
      setMembers([]);
    }
  };

  const handleAddMember = () => {
    setMembers((prev) => [...prev, ""]);
  };

  const handleMemberChange = (index: number, val: string) => {
    setMembers((prev) => {
      const updated = [...prev];
      updated[index] = val;
      return updated;
    });
  };

  const handleRemoveMember = (index: number) => {
    setMembers((prev) => prev.filter((_, i) => i !== index));
  };

  // Reset state on mount or when returning to this page
  useEffect(() => {
    setIsSubmitting(false);
    setFieldErrors({});

    return () => {
      setIsSubmitting(false);
      setFieldErrors({});
    };
  }, []);

  const validateForm = () => {
    const errors: {
      tripName?: string;
      destination?: string;
      dates?: string;
      description?: string;
    } = {};

    if (!tripName.trim()) {
      errors.tripName = "Nama perjalanan tidak boleh kosong.";
    } else if (tripName.trim().length > 150) {
      errors.tripName = "Nama perjalanan maksimal 150 karakter.";
    }

    if (!destination.trim()) {
      errors.destination = "Destinasi perjalanan tidak boleh kosong.";
    }

    if (!startDate) {
      errors.dates = "Tanggal mulai wajib diisi.";
    } else if (!endDate) {
      errors.dates = "Tanggal selesai wajib diisi.";
    } else {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (end < start) {
        errors.dates = "Tanggal selesai tidak boleh sebelum tanggal mulai.";
      }
    }

    if (description && description.length > 1000) {
      errors.description = "Deskripsi maksimal 1000 karakter.";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const validMembers =
        tripType === "group"
          ? members.map((m) => m.trim()).filter((m) => m.length > 0)
          : [];

      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripName: tripName.trim(),
          destination: destination.trim(),
          tripType,
          startDate,
          endDate,
          description: description.trim() || undefined,
          members: validMembers.length > 0 ? validMembers : undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        showToast({
          type: "error",
          title: "Gagal Membuat Perjalanan",
          message: data.message || "Gagal membuat perjalanan baru.",
          duration: 4000,
        });
        setIsSubmitting(false);
        return;
      }

      const createdMemberCount = data.data?.members?.length || 0;

      showToast({
        type: "success",
        title: "Perjalanan Berhasil Dibuat!",
        message:
          createdMemberCount > 0
            ? `Perjalanan "${data.data?.trip_name}" dan ${createdMemberCount} kode akses anggota berhasil dibuat.`
            : `Perjalanan "${data.data?.trip_name}" siap dengan Trip Code: ${data.data?.trip_code}`,
        duration: 4500,
      });

      setTripName("");
      setDestination("");
      setTripType("solo");
      setStartDate("");
      setEndDate("");
      setDescription("");
      setMembers([]);
      setFieldErrors({});
      setIsSubmitting(false);

      router.push("/dashboard/manage-trips");
      router.refresh();
    } catch (err) {
      console.error("[Create Trip Error]", err);
      showToast({
        type: "error",
        title: "Koneksi Terputus",
        message: "Tidak dapat terhubung ke server. Pastikan koneksi stabil.",
        duration: 4000,
      });
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Back button */}
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 text-xs font-medium text-[#6B7280] dark:text-gray-400 hover:text-[#F97316] dark:hover:text-[#F97316] transition-colors"
      >
        <ArrowLeft size={14} />
        <span>Kembali ke Dashboard</span>
      </Link>

      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB] dark:border-gray-800">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] dark:text-white flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-100 dark:bg-orange-950/60 text-[#EA580C] dark:text-orange-400">
              <PlusCircle size={20} />
            </span>
            Create Your Trip
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-gray-400 mt-1">
            Mulai rencanakan destinasi liburan baru dan tentukan jadwal keberangkatan.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 self-start sm:self-center">
          <Sparkles size={14} />
          Fitur Aktif
        </span>
      </div>

      {/* Main Form */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#E5E7EB] dark:border-gray-800 p-6 sm:p-8 shadow-2xs max-w-2xl transition-colors">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Trip Name */}
          <div>
            <label
              htmlFor="tripName"
              className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
            >
              Nama Perjalanan / Trip <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                id="tripName"
                type="text"
                disabled={isSubmitting}
                value={tripName}
                onChange={(e) => {
                  setTripName(e.target.value);
                  if (fieldErrors.tripName) {
                    setFieldErrors((prev) => ({ ...prev, tripName: undefined }));
                  }
                }}
                placeholder="Contoh: Liburan Akhir Tahun di Bali"
                className={`w-full px-3.5 py-2.5 text-sm bg-white dark:bg-gray-800 border ${
                  fieldErrors.tripName
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#E5E7EB] dark:border-gray-700 focus:border-[#F97316]"
                } rounded-xl text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 focus:outline-none transition-colors disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed`}
              />
            </div>
            {fieldErrors.tripName && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle size={12} />
                <span>{fieldErrors.tripName}</span>
              </p>
            )}
          </div>

          {/* Destination */}
          <div>
            <label
              htmlFor="destination"
              className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
            >
              Destinasi Utama <span className="text-red-500">*</span>
            </label>
            <LocationAutocomplete
              id="destination"
              value={destination}
              onChange={(val) => {
                setDestination(val);
                if (fieldErrors.destination) {
                  setFieldErrors((prev) => ({ ...prev, destination: undefined }));
                }
              }}
              selectField="displayName"
              disabled={isSubmitting}
              required
              hasError={!!fieldErrors.destination}
              placeholder="Contoh: Bali, Indonesia"
            />
            {fieldErrors.destination && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle size={12} />
                <span>{fieldErrors.destination}</span>
              </p>
            )}
          </div>

          {/* Trip Type (Solo / Group) */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5">
              Jenis Perjalanan <span className="text-red-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleTripTypeChange("solo")}
                className={`p-3.5 rounded-xl text-center border-2 transition-all flex flex-col items-center gap-1 cursor-pointer ${
                  tripType === "solo"
                    ? "border-[#F97316] bg-orange-50/60 dark:bg-orange-950/40 shadow-xs"
                    : "border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              >
                <div
                  className={`p-2 rounded-lg ${
                    tripType === "solo"
                      ? "bg-orange-100 dark:bg-orange-900/60 text-[#EA580C] dark:text-orange-400"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                  }`}
                >
                  <User size={18} />
                </div>
                <span
                  className={`text-xs font-bold ${
                    tripType === "solo"
                      ? "text-orange-950 dark:text-orange-300"
                      : "text-[#374151] dark:text-gray-200"
                  }`}
                >
                  Solo Trip
                </span>
                <span className="text-[11px] text-[#6B7280] dark:text-gray-400">Perjalanan mandiri</span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleTripTypeChange("group")}
                className={`p-3.5 rounded-xl text-center border-2 transition-all flex flex-col items-center gap-1 cursor-pointer ${
                  tripType === "group"
                    ? "border-[#F97316] bg-orange-50/60 dark:bg-orange-950/40 shadow-xs"
                    : "border-[#E5E7EB] dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-600"
                }`}
              >
                <div
                  className={`p-2 rounded-lg ${
                    tripType === "group"
                      ? "bg-orange-100 dark:bg-orange-900/60 text-[#EA580C] dark:text-orange-400"
                      : "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400"
                  }`}
                >
                  <Users size={18} />
                </div>
                <span
                  className={`text-xs font-bold ${
                    tripType === "group"
                      ? "text-orange-950 dark:text-orange-300"
                      : "text-[#374151] dark:text-gray-200"
                  }`}
                >
                  Group Trip
                </span>
                <span className="text-[11px] text-[#6B7280] dark:text-gray-400">Bersama teman / keluarga</span>
              </button>
            </div>
          </div>

          {/* Member Assignment Section (Only visible for Group Trip) */}
          {tripType === "group" && (
            <div className="rounded-xl border border-[#E5E7EB] dark:border-gray-800 bg-white dark:bg-gray-850 p-4 space-y-3 transition-all animate-in fade-in duration-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <label className="text-xs font-semibold text-[#374151] dark:text-gray-300 flex items-center gap-1.5">
                    <Users size={15} className="text-[#F97316]" />
                    <span>Daftar Anggota Perjalanan</span>
                    <span className="text-[11px] font-normal text-[#9CA3AF]">(Opsional)</span>
                  </label>
                  <p className="text-[11px] text-[#6B7280] dark:text-gray-400 mt-0.5">
                    Setiap anggota akan mendapatkan kode akses personal unik (MEM-XXXXXX) untuk melihat trip dan checklist mereka.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleAddMember}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F97316] bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-900/60 border border-orange-200/80 dark:border-orange-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Plus size={13} />
                  <span>Tambah Anggota</span>
                </button>
              </div>

              {members.length === 0 ? (
                <div className="text-center py-4 px-3 border border-dashed border-[#E5E7EB] dark:border-gray-700 rounded-lg text-xs text-[#6B7280] dark:text-gray-400 bg-[#FAFAFA] dark:bg-gray-800">
                  Belum ada anggota yang ditambahkan. Klik{" "}
                  <button
                    type="button"
                    onClick={handleAddMember}
                    className="text-[#F97316] font-semibold hover:underline inline cursor-pointer"
                  >
                    Tambah Anggota
                  </button>{" "}
                  jika perjalanan ini diikuti oleh orang lain.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {members.map((member, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#9CA3AF] w-5 text-right">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        disabled={isSubmitting}
                        value={member}
                        onChange={(e) => handleMemberChange(idx, e.target.value)}
                        placeholder={`Nama anggota ${idx + 1} (contoh: Ujang, Siti)`}
                        className="flex-1 px-3 py-2 text-xs bg-white dark:bg-gray-800 border border-[#E5E7EB] dark:border-gray-700 rounded-lg text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 focus:border-[#F97316] focus:outline-none transition-colors"
                      />
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleRemoveMember(idx)}
                        className="p-2 text-[#9CA3AF] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
                        title="Hapus baris anggota"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Dates */}
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="startDate"
                  className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
                >
                  Tanggal Mulai <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="startDate"
                    type="date"
                    disabled={isSubmitting}
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (fieldErrors.dates) {
                        setFieldErrors((prev) => ({ ...prev, dates: undefined }));
                      }
                    }}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white dark:bg-gray-800 border ${
                      fieldErrors.dates
                        ? "border-red-400 focus:border-red-500"
                        : "border-[#E5E7EB] dark:border-gray-700 focus:border-[#F97316]"
                    } rounded-xl text-[#1F2937] dark:text-white focus:outline-none transition-colors disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="endDate"
                  className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
                >
                  Tanggal Selesai <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="endDate"
                    type="date"
                    disabled={isSubmitting}
                    value={endDate}
                    onChange={(e) => {
                      setEndDate(e.target.value);
                      if (fieldErrors.dates) {
                        setFieldErrors((prev) => ({ ...prev, dates: undefined }));
                      }
                    }}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white dark:bg-gray-800 border ${
                      fieldErrors.dates
                        ? "border-red-400 focus:border-red-500"
                        : "border-[#E5E7EB] dark:border-gray-700 focus:border-[#F97316]"
                    } rounded-xl text-[#1F2937] dark:text-white focus:outline-none transition-colors disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed`}
                  />
                </div>
              </div>
            </div>
            {fieldErrors.dates ? (
              <p className="mt-1.5 text-xs text-red-600 dark:text-red-400 flex items-center gap-1">
                <AlertCircle size={12} />
                <span>{fieldErrors.dates}</span>
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-[#9CA3AF] dark:text-gray-500 flex items-center gap-1">
                <Calendar size={12} />
                <span>Tanggal perjalanan lampau diperbolehkan untuk arsip liburan.</span>
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="description"
              className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
            >
              Deskripsi Singkat <span className="text-[#9CA3AF] font-normal">(Opsional)</span>
            </label>
            <div className="relative">
              <textarea
                id="description"
                rows={3}
                disabled={isSubmitting}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (fieldErrors.description) {
                    setFieldErrors((prev) => ({ ...prev, description: undefined }));
                  }
                }}
                placeholder="Catatan umum atau rencana khusus untuk perjalanan ini..."
                className={`w-full px-3.5 py-2.5 text-sm bg-white dark:bg-gray-800 border ${
                  fieldErrors.description
                    ? "border-red-400 focus:border-red-500"
                    : "border-[#E5E7EB] dark:border-gray-700 focus:border-[#F97316]"
                } rounded-xl text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 focus:outline-none transition-colors disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed`}
              />
            </div>
            <div className="flex justify-between items-center mt-1 text-[11px]">
              {fieldErrors.description ? (
                <span className="text-red-600 dark:text-red-400 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {fieldErrors.description}
                </span>
              ) : (
                <span className="text-[#9CA3AF] dark:text-gray-500">Maksimal 1000 karakter.</span>
              )}
              <span className="text-[#9CA3AF] dark:text-gray-500">{description.length}/1000</span>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl font-semibold text-sm bg-[#F97316] hover:bg-[#EA580C] text-white transition-all shadow-xs flex items-center justify-center gap-2 disabled:bg-orange-300 disabled:cursor-not-allowed cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Menyimpan & Generate Trip Code...</span>
              </>
            ) : (
              <>
                <PlusCircle size={16} />
                <span>Simpan Perjalanan & Buat Trip Code</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
