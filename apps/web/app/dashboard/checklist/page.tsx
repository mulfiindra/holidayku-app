"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  CheckSquare,
  Plus,
  Edit2,
  Trash2,
  Compass,
  AlertCircle,
  Loader2,
  X,
  ChevronDown,
  User,
  Users,
  Calendar,
  MapPin,
  PlusCircle,
  AlertTriangle,
  Search,
  Check,
  Sparkles,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import type { Trip } from "@/lib/trips";
import type { ChecklistItem } from "@/lib/checklists";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";

const QUICK_SUGGESTIONS = [
  { id: "KTP, Paspor, & Identitas", en: "ID Card, Passport & Identity" },
  { id: "Tiket Pesawat & Bukti Booking", en: "Flight Tickets & Booking Proof" },
  { id: "Charger HP & Powerbank", en: "Phone Charger & Powerbank" },
  { id: "Pakaian Ganti & Jaket", en: "Change of Clothes & Jacket" },
  { id: "Sunscreen & Obat-obatan Pribadi", en: "Sunscreen & Personal Medicine" },
  { id: "Peralatan Mandi & Skincare", en: "Toiletries & Skincare" },
  { id: "Uang Tunai & Kartu ATM/Kredit", en: "Cash & ATM/Credit Cards" },
  { id: "Kamera & Memory Card", en: "Camera & Memory Card" },
  { id: "Kacamata Hitam & Topi", en: "Sunglasses & Hat" },
  { id: "Colokan Adaptor Universal", en: "Universal Power Adapter" },
];

export default function ChecklistPage() {
  const { showToast } = useToast();
  const { locale } = useLocale();
  const isId = locale === "id";

  // Trips & Selected Trip state
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string>("");
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [tripsError, setTripsError] = useState<string | null>(null);

  // Master checklist items state
  const [checklists, setChecklists] = useState<ChecklistItem[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");

  // Quick inline add state
  const [quickInput, setQuickInput] = useState("");
  const [isQuickAdding, setIsQuickAdding] = useState(false);

  // Add / Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ChecklistItem | null>(null);
  const [formItemName, setFormItemName] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete Modal state
  const [itemToDelete, setItemToDelete] = useState<ChecklistItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const formatDateShort = (dateStr: string) => {
    try {
      const cleanDate = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
      const d = new Date(`${cleanDate}T00:00:00`);
      return d.toLocaleDateString(isId ? "id-ID" : "en-US", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  // 1. Fetch user trips on mount
  const fetchTrips = async () => {
    setIsLoadingTrips(true);
    setTripsError(null);
    try {
      const res = await fetch("/api/trips", {
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        setTripsError(data.message || (isId ? "Gagal memuat daftar perjalanan." : "Failed to load trip list."));
        setTrips([]);
      } else {
        const userTrips: Trip[] = data.data || [];
        setTrips(userTrips);

        // Check if URL has ?tripId=...
        const urlParams = new URLSearchParams(window.location.search);
        const queryTripId = urlParams.get("tripId");

        if (queryTripId && userTrips.some((t) => t.id === queryTripId)) {
          setSelectedTripId(queryTripId);
        } else if (userTrips.length > 0) {
          setSelectedTripId(userTrips[0].id);
        }
      }
    } catch (err) {
      console.error("[Fetch Trips Error]", err);
      setTripsError(isId ? "Tidak dapat terhubung ke server backend." : "Unable to connect to the backend server.");
    } finally {
      setIsLoadingTrips(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  const selectedTrip = useMemo(() => {
    return trips.find((t) => t.id === selectedTripId) || null;
  }, [trips, selectedTripId]);

  // 2. Fetch master checklist items when selected trip changes
  const fetchChecklists = async (tripId: string) => {
    if (!tripId) return;
    setIsLoadingItems(true);
    setItemsError(null);

    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}/checklists`, {
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setItemsError(data.message || (isId ? "Gagal memuat daftar master checklist." : "Failed to load master checklist."));
        setChecklists([]);
      } else {
        setChecklists(data.data || []);
      }
    } catch (err) {
      console.error("[Fetch Checklists Error]", err);
      setItemsError(isId ? "Tidak dapat terhubung ke server backend." : "Unable to connect to the backend server.");
    } finally {
      setIsLoadingItems(false);
    }
  };

  useEffect(() => {
    if (selectedTripId) {
      fetchChecklists(selectedTripId);
      setSearchQuery("");
    }
  }, [selectedTripId]);

  // Filtered master items by search query
  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return checklists;
    const q = searchQuery.toLowerCase().trim();
    return checklists.filter((item) => item.item.toLowerCase().includes(q));
  }, [checklists, searchQuery]);

  // ── Quick Add (Direct input or Suggestion click) ──
  const handleQuickAdd = async (textToAdd?: string) => {
    if (!selectedTrip) return;
    const name = (textToAdd || quickInput).trim();
    if (!name) return;

    setIsQuickAdding(true);
    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(selectedTrip.id)}/checklists`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ item: name }),
        }
      );
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        showToast({
          message: data.message || (isId ? "Gagal menambahkan item master." : "Failed to add master item."),
          type: "error",
        });
      } else {
        showToast({
          message: isId ? "Item master checklist berhasil ditambahkan." : "Master checklist item added successfully.",
          type: "success",
        });
        setQuickInput("");
        await fetchChecklists(selectedTrip.id);
      }
    } catch (err) {
      console.error("[Quick Add Error]", err);
      showToast({ message: isId ? "Terjadi kesalahan koneksi." : "Connection error.", type: "error" });
    } finally {
      setIsQuickAdding(false);
    }
  };

  // ── Open Add Modal ──
  const handleOpenAdd = () => {
    if (editingItem) {
      setEditingItem(null);
      setFormItemName("");
    }
    setFormError(null);
    setIsModalOpen(true);
  };

  // ── Open Edit Modal ──
  const handleOpenEdit = (item: ChecklistItem) => {
    if (editingItem?.id !== item.id) {
      setEditingItem(item);
      setFormItemName(item.item);
    }
    setFormError(null);
    setIsModalOpen(true);
  };

  // ── Submit Add / Edit Form ──
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    const trimmed = formItemName.trim();
    if (!trimmed) {
      setFormError(isId ? "Nama item checklist wajib diisi." : "Checklist item name is required.");
      return;
    }

    if (trimmed.length > 255) {
      setFormError(isId ? "Nama item checklist maksimal 255 karakter." : "Checklist item name maximum is 255 characters.");
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      if (editingItem) {
        // Edit mode (PATCH)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/checklists/${encodeURIComponent(editingItem.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ item: trimmed }),
          }
        );
        const data = await res.json();

        if (!res.ok || data.status !== "success") {
          setFormError(data.message || (isId ? "Gagal memperbarui item checklist." : "Failed to update checklist item."));
          showToast({ message: data.message || (isId ? "Gagal memperbarui item." : "Failed to update item."), type: "error" });
        } else {
          showToast({
            message: isId ? "Item master checklist berhasil diperbarui." : "Master checklist item updated successfully.",
            type: "success",
          });
          setIsModalOpen(false);
          setEditingItem(null);
          setFormItemName("");
          await fetchChecklists(selectedTrip.id);
        }
      } else {
        // Create mode (POST)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/checklists`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ item: trimmed }),
          }
        );
        const data = await res.json();

        if (!res.ok || data.status !== "success") {
          setFormError(data.message || (isId ? "Gagal menambahkan item checklist." : "Failed to add checklist item."));
          showToast({ message: data.message || (isId ? "Gagal menambahkan item." : "Failed to add item."), type: "error" });
        } else {
          showToast({
            message: isId ? "Item master checklist berhasil ditambahkan." : "Master checklist item added successfully.",
            type: "success",
          });
          setIsModalOpen(false);
          setEditingItem(null);
          setFormItemName("");
          await fetchChecklists(selectedTrip.id);
        }
      }
    } catch (err) {
      console.error("[Submit Checklist Form Error]", err);
      setFormError(isId ? "Terjadi kesalahan koneksi ke server." : "Server connection error.");
      showToast({ message: isId ? "Terjadi kesalahan koneksi." : "Connection error.", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Delete Item ──
  const handleDeleteItem = async () => {
    if (!selectedTrip || !itemToDelete) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(selectedTrip.id)}/checklists/${encodeURIComponent(itemToDelete.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setDeleteError(data.message || (isId ? "Gagal menghapus item checklist." : "Failed to delete checklist item."));
        showToast({ message: data.message || (isId ? "Gagal menghapus item." : "Failed to delete item."), type: "error" });
      } else {
        showToast({
          message: isId ? "Item master checklist berhasil dihapus." : "Master checklist item deleted successfully.",
          type: "success",
        });
        setItemToDelete(null);
        await fetchChecklists(selectedTrip.id);
      }
    } catch (err) {
      console.error("[Delete Checklist Item Error]", err);
      setDeleteError(isId ? "Terjadi kesalahan koneksi ke server." : "Server connection error.");
      showToast({ message: isId ? "Terjadi kesalahan koneksi." : "Connection error.", type: "error" });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ── TOP HEADER ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center border border-orange-100">
              <CheckSquare size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
                {isId ? "Master Checklist Trip" : "Trip Master Checklist"}
              </h1>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                {isId
                  ? "Kelola daftar kebutuhan bersama untuk seluruh peserta. Progres persiapan diisi oleh masing-masing peserta."
                  : "Manage shared preparation items for all participants. Preparation progress is tracked individually by each member."}
              </p>
            </div>
          </div>
        </div>

        {selectedTrip && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/member-trip/${encodeURIComponent(selectedTrip.id)}?tab=checklists`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#EA580C] border border-orange-200 text-xs sm:text-sm font-semibold transition-all shadow-2xs"
              title={isId ? "Buka checklist pribadi Anda sebagai peserta trip ini" : "Open your personal checklist as a member of this trip"}
            >
              <CheckSquare size={15} />
              <span>{isId ? "Checklist Pribadi Saya" : "My Personal Checklist"}</span>
              <ExternalLink size={13} className="opacity-70" />
            </Link>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs cursor-pointer"
            >
              <Plus size={16} />
              <span>{isId ? "Tambah Item Master" : "Add Master Item"}</span>
            </button>
          </div>
        )}
      </div>

      {/* ── TRIP SELECTOR BANNER ───────────────────────────────────────── */}
      {isLoadingTrips ? (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs animate-pulse flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded-md w-1/4" />
            <div className="h-3 bg-gray-200 rounded-md w-1/2" />
          </div>
        </div>
      ) : tripsError ? (
        <div className="bg-red-50 rounded-2xl border border-red-200 p-5 text-center">
          <AlertCircle size={24} className="text-red-500 mx-auto mb-2" />
          <p className="text-xs sm:text-sm text-red-700 font-medium mb-3">{tripsError}</p>
          <button
            onClick={fetchTrips}
            className="px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors cursor-pointer"
          >
            {isId ? "Coba Lagi" : "Try Again"}
          </button>
        </div>
      ) : trips.length === 0 ? (
        /* Empty State: No Trips */
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-4 border border-orange-100">
            <Compass size={28} />
          </div>
          <h3 className="text-base font-bold text-[#1F2937] mb-1.5">
            {isId ? "Belum Ada Perjalanan Tersimpan" : "No Saved Trips Yet"}
          </h3>
          <p className="text-xs sm:text-sm text-[#6B7280] max-w-md mx-auto leading-relaxed mb-6">
            {isId
              ? "Kamu belum memiliki perjalanan aktif. Buat perjalanan pertamamu terlebih dahulu agar dapat menyusun daftar barang bawaan dan persiapan liburan."
              : "You don't have any active trips yet. Create your first trip to organize your packing list and holiday preparations."}
          </p>
          <Link
            href="/dashboard/create-trip"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs"
          >
            <PlusCircle size={16} />
            <span>{isId ? "Buat Perjalanan Sekarang" : "Create Trip Now"}</span>
          </Link>
        </div>
      ) : (
        /* Trip Selector Controls */
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 max-w-md">
              <label
                htmlFor="checklist-trip-select"
                className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wider mb-1.5"
              >
                {isId ? "Pilih Perjalanan Aktif" : "Select Active Trip"}
              </label>
              <div className="relative">
                <select
                  id="checklist-trip-select"
                  value={selectedTripId}
                  onChange={(e) => setSelectedTripId(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-gray-50 hover:bg-gray-100/80 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all cursor-pointer"
                >
                  {trips.map((trip) => (
                    <option key={trip.id} value={trip.id}>
                      {trip.trip_name} — {trip.destination}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none"
                />
              </div>
            </div>

            {selectedTrip && (
              <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-5">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    selectedTrip.trip_type === "solo"
                      ? "bg-amber-50 text-amber-800 border-amber-200"
                      : "bg-purple-50 text-purple-800 border-purple-200"
                  }`}
                >
                  {selectedTrip.trip_type === "solo" ? <User size={12} /> : <Users size={12} />}
                  <span>{selectedTrip.trip_type === "solo" ? "Solo Trip" : "Group Trip"}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-[#4B5563] border border-gray-200">
                  <Calendar size={12} className="text-[#F97316]" />
                  <span>
                    {formatDateShort(selectedTrip.start_date)} - {formatDateShort(selectedTrip.end_date)}
                  </span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-gray-100 text-[#4B5563] border border-gray-200">
                  <MapPin size={12} className="text-[#F97316]" />
                  <span className="truncate max-w-[150px]">{selectedTrip.destination}</span>
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── CHECKLIST CONTENT FOR SELECTED TRIP ────────────────────────── */}
      {selectedTrip && (
        <div className="space-y-6">
          {/* ── MASTER INFORMATION BANNER ─────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white text-[#EA580C] flex items-center justify-center shrink-0 border border-orange-200">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-[#1F2937]">
                      {isId ? "Master Kebutuhan Bersama" : "Shared Essential Checklist"}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#F97316] text-white">
                      {checklists.length} {isId ? "Item" : checklists.length === 1 ? "Item" : "Items"}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B7280] mt-1 leading-relaxed max-w-2xl">
                    {isId
                      ? "Item di bawah ini adalah master persiapan wajib yang akan tampil di halaman seluruh peserta trip. Setiap peserta memiliki daftar progres individual masing-masing."
                      : "Items below are shared essential preparations that appear on every trip member's page. Each participant has their own individual progress tracker."}
                  </p>
                </div>
              </div>

              {selectedTrip && (
                <div className="shrink-0 flex items-center gap-2">
                  <Link
                    href={`/member-trip/${encodeURIComponent(selectedTrip.id)}?tab=checklists`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-orange-50 border border-orange-300 text-[#EA580C] text-xs font-bold shadow-2xs transition-all"
                  >
                    <span>{isId ? "Buka Checklist Pribadi Anda" : "Open Your Personal Checklist"}</span>
                    <ExternalLink size={13} />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* ── QUICK ADD BAR & SUGGESTIONS ──────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 sm:p-5 shadow-2xs space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={quickInput}
                  onChange={(e) => setQuickInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleQuickAdd();
                    }
                  }}
                  placeholder={
                    isId
                      ? "Ketik item master baru (contoh: Tiket Pesawat, P3K Bersama) lalu tekan Enter..."
                      : "Type a new master item (e.g., Flight Tickets, Shared First Aid) and press Enter..."
                  }
                  className="w-full pl-3.5 pr-10 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] placeholder:text-gray-400 focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                  maxLength={255}
                />
              </div>
              <button
                type="button"
                onClick={() => handleQuickAdd()}
                disabled={isQuickAdding || !quickInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-2xs disabled:opacity-50 shrink-0 cursor-pointer"
              >
                {isQuickAdding ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                <span>{isId ? "Tambah Cepat" : "Quick Add"}</span>
              </button>
            </div>

            {/* Quick Packing Suggestions Chips */}
            <div>
              <div className="flex items-center gap-1.5 mb-2 text-[#6B7280]">
                <Sparkles size={13} className="text-[#F97316]" />
                <span className="text-[11px] font-bold uppercase tracking-wider">
                  {isId ? "Saran Cepat Master Perlengkapan:" : "Quick Packing Suggestions:"}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_SUGGESTIONS.map((sug) => {
                  const sugLabel = isId ? sug.id : sug.en;
                  const alreadyAdded = checklists.some(
                    (c) =>
                      c.item.toLowerCase() === sug.id.toLowerCase() ||
                      c.item.toLowerCase() === sug.en.toLowerCase()
                  );
                  return (
                    <button
                      key={sug.id}
                      type="button"
                      disabled={alreadyAdded || isQuickAdding}
                      onClick={() => handleQuickAdd(sugLabel)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg font-medium transition-all inline-flex items-center gap-1 border ${
                        alreadyAdded
                          ? "bg-gray-100 dark:bg-gray-800/80! text-gray-400 dark:text-gray-400! border-gray-200 dark:border-gray-700! cursor-default"
                          : "bg-orange-50/70 dark:bg-orange-950/50! hover:bg-orange-100 dark:hover:bg-orange-900/60! text-[#EA580C] dark:text-orange-300! border-orange-200 dark:border-orange-800/70! hover:border-orange-300 dark:hover:border-orange-700! shadow-2xs cursor-pointer"
                      }`}
                      title={
                        alreadyAdded
                          ? isId
                            ? "Sudah ada di daftar master"
                            : "Already in master list"
                          : isId
                            ? `Klik untuk menambahkan "${sugLabel}"`
                            : `Click to add "${sugLabel}"`
                      }
                    >
                      {alreadyAdded ? <Check size={11} /> : <Plus size={11} />}
                      <span>{sugLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ── TOOLBAR: SEARCH & COUNT ─────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#374151]">
                {isId ? "Daftar Master Checklist" : "Master Checklist Items"}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-700 border border-gray-200">
                {isId
                  ? `${filteredItems.length} dari ${checklists.length} Item`
                  : `${filteredItems.length} of ${checklists.length} ${checklists.length === 1 ? "Item" : "Items"}`}
              </span>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isId ? "Cari item master..." : "Search master items..."}
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#E5E7EB] rounded-xl text-xs font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* ── CHECKLIST ITEMS LIST ────────────────────────────────────── */}
          {isLoadingItems ? (
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 shadow-2xs text-center space-y-2 animate-pulse">
              <Loader2 size={24} className="animate-spin text-[#F97316] mx-auto" />
              <p className="text-xs text-[#6B7280]">
                {isId ? "Memuat daftar master checklist..." : "Loading master checklist..."}
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            /* Empty State */
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-lg mx-auto shadow-2xs">
              <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-3 border border-orange-100">
                <CheckSquare size={24} />
              </div>
              <h4 className="text-sm sm:text-base font-bold text-[#1F2937] mb-1">
                {searchQuery
                  ? isId
                    ? "Tidak Ada Item yang Cocok"
                    : "No Matching Items Found"
                  : isId
                    ? "Belum Ada Item Master Checklist"
                    : "No Master Checklist Items Yet"}
              </h4>
              <p className="text-xs text-[#6B7280] mb-5 max-w-sm mx-auto leading-relaxed">
                {searchQuery
                  ? isId
                    ? `Tidak ditemukan perlengkapan yang cocok dengan kata kunci "${searchQuery}".`
                    : `No items found matching "${searchQuery}".`
                  : isId
                    ? "Mulai tambahkan perlengkapan utama atau kebutuhan bersama untuk perjalanan ini agar seluruh peserta terorganisir."
                    : "Start adding essential supplies or shared needs for this trip so all participants stay organized."}
              </p>
              {!searchQuery && (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  <Plus size={14} />
                  <span>{isId ? "Tambah Item Pertama" : "Add First Item"}</span>
                </button>
              )}
            </div>
          ) : (
            /* Items List */
            <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-2xs divide-y divide-gray-100">
              {filteredItems.map((item, index) => {
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3.5 sm:p-4 transition-colors hover:bg-orange-50/20 group bg-white"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0 pr-3">
                      {/* Item Index / Icon */}
                      <div className="w-6 h-6 rounded-lg bg-orange-50 text-[#F97316] flex items-center justify-center font-bold text-[11px] shrink-0 border border-orange-100/80">
                        {index + 1}
                      </div>

                      {/* Item Text */}
                      <span className="text-xs sm:text-sm font-semibold text-[#1F2937] truncate select-none">
                        {item.item}
                      </span>
                    </div>

                    {/* Actions: Edit & Delete */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(item)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#F97316] hover:bg-orange-50 transition-colors cursor-pointer"
                        title={isId ? "Edit Nama Item" : "Edit Item Name"}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setItemToDelete(item);
                          setDeleteError(null);
                        }}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        title={isId ? "Hapus Item" : "Delete Item"}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── MODAL: TAMBAH / EDIT ITEM CHECKLIST ───────────────────────────── */}
      {isModalOpen && (
        <div
          onClick={() => !isSubmitting && setIsModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-md p-6 space-y-5 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-[#1F2937] flex items-center gap-2">
                <CheckSquare size={18} className="text-[#F97316]" />
                <span>
                  {editingItem
                    ? isId
                      ? "Edit Item Master"
                      : "Edit Master Item"
                    : isId
                      ? "Tambah Item Master"
                      : "Add Master Item"}
                </span>
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-500" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitForm} className="space-y-4">
              {/* Item Name */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Nama Item / Kebutuhan Bersama" : "Item / Shared Need Name"}{" "}
                  <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formItemName}
                  onChange={(e) => setFormItemName(e.target.value)}
                  placeholder={
                    isId
                      ? "Contoh: Tiket Pesawat, P3K Bersama, Kamera & Tripod"
                      : "Example: Flight Tickets, Shared First Aid, Camera & Tripod"
                  }
                  maxLength={255}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                  required
                />
                <p className="text-[11px] text-[#6B7280] mt-1.5">
                  {isId
                    ? "Item ini akan tampil pada checklist semua peserta perjalanan ini."
                    : "This item will appear on the checklist for all participants on this trip."}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5563] hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-all shadow-2xs disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting && <Loader2 size={14} className="animate-spin" />}
                  <span>
                    {isSubmitting
                      ? isId
                        ? "Menyimpan..."
                        : "Saving..."
                      : isId
                        ? "Simpan Item"
                        : "Save Item"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL KONFIRMASI HAPUS ────────────────────────────────────────── */}
      {itemToDelete && (
        <div
          onClick={() => !isDeleting && setItemToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-sm p-6 space-y-4 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
              <AlertTriangle size={24} />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-[#1F2937]">
                {isId ? "Hapus Item Master?" : "Delete Master Item?"}
              </h3>
              <p className="text-xs text-[#6B7280] mt-1.5">
                {isId ? "Apakah Anda yakin ingin menghapus " : "Are you sure you want to delete "}
                <span className="font-bold text-[#1F2937]">"{itemToDelete.item}"</span>{" "}
                {isId ? "dari daftar master?" : "from the master list?"}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1">
                {isId
                  ? "Item ini juga akan dihapus dari checklist seluruh peserta."
                  : "This item will also be removed from all participants' checklists."}
              </p>
            </div>

            {deleteError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-500" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5563] hover:bg-gray-100 transition-colors cursor-pointer"
              >
                {isId ? "Batal" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleDeleteItem}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isDeleting && <Loader2 size={14} className="animate-spin" />}
                <span>
                  {isDeleting
                    ? isId
                      ? "Menghapus..."
                      : "Deleting..."
                    : isId
                      ? "Ya, Hapus Item"
                      : "Yes, Delete Item"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
