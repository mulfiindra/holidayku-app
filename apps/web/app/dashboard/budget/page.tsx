"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Wallet,
  Receipt,
  TrendingDown,
  TrendingUp,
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
  ArrowUpRight,
  Filter,
  CheckCircle2,
  PieChart,
  Tag,
  DollarSign,
} from "lucide-react";
import type { Trip } from "@/lib/trips";
import type { BudgetCategory, Expense, BudgetSummary } from "@/lib/budget";
import { useToast } from "@/context/ToastContext";

const CATEGORY_SUGGESTIONS = [
  "Transportasi",
  "Akomodasi",
  "Kuliner & Minuman",
  "Tiket & Wisata",
  "Belanja & Oleh-oleh",
  "Lain-lain",
];

export default function BudgetPage() {
  const { showToast } = useToast();

  // Trips & Selected Trip state
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string>("");
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [tripsError, setTripsError] = useState<string | null>(null);

  // Budget data state
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Filter state for expenses log
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");

  // ── Category Modal (Add / Edit) ──
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<BudgetCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [catAllocated, setCatAllocated] = useState("");
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [isSubmittingCat, setIsSubmittingCat] = useState(false);

  // ── Expense Modal (Add / Edit) ──
  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [expDescription, setExpDescription] = useState("");
  const [expCategoryId, setExpCategoryId] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState("");
  const [expFormError, setExpFormError] = useState<string | null>(null);
  const [isSubmittingExp, setIsSubmittingExp] = useState(false);

  // ── Delete Category Modal ──
  const [catToDelete, setCatToDelete] = useState<BudgetCategory | null>(null);
  const [isDeletingCat, setIsDeletingCat] = useState(false);
  const [deleteCatError, setDeleteCatError] = useState<string | null>(null);

  // ── Delete Expense Modal ──
  const [expToDelete, setExpToDelete] = useState<Expense | null>(null);
  const [isDeletingExp, setIsDeletingExp] = useState(false);
  const [deleteExpError, setDeleteExpError] = useState<string | null>(null);

  // Currency Formatter
  const formatIDR = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const formatDateShort = (dateStr: string) => {
    try {
      const cleanDate = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;
      const d = new Date(`${cleanDate}T00:00:00`);
      return d.toLocaleDateString("id-ID", {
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
        setTripsError(data.message || "Gagal memuat daftar perjalanan.");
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
      setTripsError("Tidak dapat terhubung ke server backend.");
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

  // 2. Fetch budget summary, categories, and expenses when selected trip changes
  const fetchTripBudgetData = async (tripId: string) => {
    if (!tripId) return;
    setIsLoadingData(true);
    setDataError(null);

    try {
      // Parallel fetch for speed & consistency
      const [sumRes, catRes, expRes] = await Promise.all([
        fetch(`/api/trips/${encodeURIComponent(tripId)}/budget-summary`, {
          headers: { "Cache-Control": "no-cache" },
        }),
        fetch(`/api/trips/${encodeURIComponent(tripId)}/budget-categories`, {
          headers: { "Cache-Control": "no-cache" },
        }),
        fetch(`/api/trips/${encodeURIComponent(tripId)}/expenses`, {
          headers: { "Cache-Control": "no-cache" },
        }),
      ]);

      const [sumData, catData, expData] = await Promise.all([
        sumRes.json(),
        catRes.json(),
        expRes.json(),
      ]);

      if (sumRes.ok && sumData.status === "success") {
        setSummary(sumData.data);
      }
      if (catRes.ok && catData.status === "success") {
        setCategories(catData.data || []);
      }
      if (expRes.ok && expData.status === "success") {
        setExpenses(expData.data || []);
      }

      if (!sumRes.ok || !catRes.ok || !expRes.ok) {
        setDataError(sumData.message || catData.message || expData.message || "Gagal memuat data anggaran.");
      }
    } catch (err) {
      console.error("[Fetch Budget Data Error]", err);
      setDataError("Tidak dapat terhubung ke server backend.");
    } finally {
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (selectedTripId) {
      fetchTripBudgetData(selectedTripId);
      setSelectedCategoryFilter("all");
    }
  }, [selectedTripId]);

  // Filtered expenses based on category filter
  const filteredExpenses = useMemo(() => {
    if (selectedCategoryFilter === "all") return expenses;
    return expenses.filter((e) => e.budget_category_id === selectedCategoryFilter);
  }, [expenses, selectedCategoryFilter]);

  // ── Open Category Modal ──
  const handleOpenAddCategory = () => {
    setEditingCategory(null);
    setCatName("");
    setCatAllocated("");
    setCatFormError(null);
    setIsCatModalOpen(true);
  };

  const handleOpenEditCategory = (cat: BudgetCategory) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatAllocated(String(cat.allocated_amount));
    setCatFormError(null);
    setIsCatModalOpen(true);
  };

  // ── Submit Category (Add / Edit) ──
  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    const trimmedName = catName.trim();
    if (!trimmedName) {
      setCatFormError("Nama kategori anggaran wajib diisi.");
      return;
    }

    const parsedAllocated = Number(catAllocated);
    if (isNaN(parsedAllocated) || parsedAllocated < 0) {
      setCatFormError("Alokasi anggaran harus berupa angka positif atau nol.");
      return;
    }

    setIsSubmittingCat(true);
    setCatFormError(null);

    try {
      if (editingCategory) {
        // Edit mode (PATCH)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/budget-categories/${encodeURIComponent(editingCategory.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: trimmedName,
              allocated_amount: parsedAllocated,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          setCatFormError(data.message || "Gagal memperbarui kategori anggaran.");
          showToast({ message: data.message || "Gagal memperbarui kategori.", type: "error" });
        } else {
          showToast({ message: "Kategori anggaran berhasil diperbarui.", type: "success" });
          setIsCatModalOpen(false);
          await fetchTripBudgetData(selectedTrip.id);
        }
      } else {
        // Create mode (POST)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/budget-categories`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: trimmedName,
              allocated_amount: parsedAllocated,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          setCatFormError(data.message || "Gagal menambahkan kategori anggaran.");
          showToast({ message: data.message || "Gagal menambahkan kategori.", type: "error" });
        } else {
          showToast({ message: "Kategori anggaran berhasil ditambahkan.", type: "success" });
          setIsCatModalOpen(false);
          await fetchTripBudgetData(selectedTrip.id);
        }
      }
    } catch (err) {
      console.error("[Submit Category Error]", err);
      setCatFormError("Terjadi kesalahan koneksi ke server.");
      showToast({ message: "Terjadi kesalahan koneksi.", type: "error" });
    } finally {
      setIsSubmittingCat(false);
    }
  };

  // ── Delete Category ──
  const handleDeleteCategory = async () => {
    if (!selectedTrip || !catToDelete) return;

    setIsDeletingCat(true);
    setDeleteCatError(null);

    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(selectedTrip.id)}/budget-categories/${encodeURIComponent(catToDelete.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setDeleteCatError(data.message || "Gagal menghapus kategori anggaran.");
        showToast({ message: data.message || "Gagal menghapus kategori.", type: "error" });
      } else {
        showToast({ message: "Kategori anggaran berhasil dihapus.", type: "success" });
        setCatToDelete(null);
        await fetchTripBudgetData(selectedTrip.id);
      }
    } catch (err) {
      console.error("[Delete Category Error]", err);
      setDeleteCatError("Terjadi kesalahan koneksi ke server.");
      showToast({ message: "Terjadi kesalahan koneksi.", type: "error" });
    } finally {
      setIsDeletingCat(false);
    }
  };

  // ── Open Expense Modal ──
  const handleOpenAddExpense = (presetCategoryId?: string) => {
    if (!selectedTrip) return;
    setEditingExpense(null);
    setExpDescription("");
    setExpCategoryId(presetCategoryId || (categories[0]?.id || ""));
    setExpAmount("");

    // Default to today or trip start date
    const today = new Date().toISOString().split("T")[0];
    const tripStartIso = String(selectedTrip.start_date).split("T")[0];
    setExpDate(today >= tripStartIso ? today : tripStartIso);

    setExpFormError(null);
    setIsExpModalOpen(true);
  };

  const handleOpenEditExpense = (exp: Expense) => {
    setEditingExpense(exp);
    setExpDescription(exp.description);
    setExpCategoryId(exp.budget_category_id);
    setExpAmount(String(exp.amount));
    setExpDate(exp.expense_date ? String(exp.expense_date).split("T")[0] : "");
    setExpFormError(null);
    setIsExpModalOpen(true);
  };

  // ── Submit Expense (Add / Edit) ──
  const handleSubmitExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    const trimmedDesc = expDescription.trim();
    if (!trimmedDesc) {
      setExpFormError("Deskripsi pengeluaran wajib diisi.");
      return;
    }

    if (!expCategoryId) {
      setExpFormError("Kategori anggaran wajib dipilih.");
      return;
    }

    const parsedAmount = Number(expAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setExpFormError("Nominal pengeluaran harus berupa angka lebih besar dari 0.");
      return;
    }

    if (!expDate) {
      setExpFormError("Tanggal transaksi wajib diisi.");
      return;
    }

    setIsSubmittingExp(true);
    setExpFormError(null);

    try {
      if (editingExpense) {
        // Edit mode (PATCH)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/expenses/${encodeURIComponent(editingExpense.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              description: trimmedDesc,
              budget_category_id: expCategoryId,
              amount: parsedAmount,
              expense_date: expDate,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          setExpFormError(data.message || "Gagal memperbarui pengeluaran.");
          showToast({ message: data.message || "Gagal memperbarui pengeluaran.", type: "error" });
        } else {
          showToast({ message: "Pengeluaran berhasil diperbarui.", type: "success" });
          setIsExpModalOpen(false);
          await fetchTripBudgetData(selectedTrip.id);
        }
      } else {
        // Create mode (POST)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/expenses`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              description: trimmedDesc,
              budget_category_id: expCategoryId,
              amount: parsedAmount,
              expense_date: expDate,
            }),
          }
        );
        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          setExpFormError(data.message || "Gagal mencatat pengeluaran.");
          showToast({ message: data.message || "Gagal mencatat pengeluaran.", type: "error" });
        } else {
          showToast({ message: "Pengeluaran berhasil dicatat.", type: "success" });
          setIsExpModalOpen(false);
          await fetchTripBudgetData(selectedTrip.id);
        }
      }
    } catch (err) {
      console.error("[Submit Expense Error]", err);
      setExpFormError("Terjadi kesalahan koneksi ke server.");
      showToast({ message: "Terjadi kesalahan koneksi.", type: "error" });
    } finally {
      setIsSubmittingExp(false);
    }
  };

  // ── Delete Expense ──
  const handleDeleteExpense = async () => {
    if (!selectedTrip || !expToDelete) return;

    setIsDeletingExp(true);
    setDeleteExpError(null);

    try {
      const res = await fetch(
        `/api/trips/${encodeURIComponent(selectedTrip.id)}/expenses/${encodeURIComponent(expToDelete.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setDeleteExpError(data.message || "Gagal menghapus pengeluaran.");
        showToast({ message: data.message || "Gagal menghapus pengeluaran.", type: "error" });
      } else {
        showToast({ message: "Pengeluaran berhasil dihapus.", type: "success" });
        setExpToDelete(null);
        await fetchTripBudgetData(selectedTrip.id);
      }
    } catch (err) {
      console.error("[Delete Expense Error]", err);
      setDeleteExpError("Terjadi kesalahan koneksi ke server.");
      showToast({ message: "Terjadi kesalahan koneksi.", type: "error" });
    } finally {
      setIsDeletingExp(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* ── TOP HEADER ─────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center border border-orange-100">
              <Wallet size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#1F2937]">
                Budget Management
              </h1>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                Atur anggaran liburanmu dan pantau pengeluaran aktual untuk setiap perjalanan.
              </p>
            </div>
          </div>
        </div>

        {selectedTrip && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenAddCategory}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-gray-50 text-[#374151] text-xs sm:text-sm font-semibold transition-all shadow-2xs"
            >
              <Plus size={16} className="text-[#F97316]" />
              <span>Tambah Kategori</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenAddExpense()}
              disabled={categories.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
              title={categories.length === 0 ? "Tambahkan kategori anggaran terlebih dahulu" : undefined}
            >
              <Plus size={16} />
              <span>Catat Pengeluaran</span>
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
            className="px-4 py-1.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      ) : trips.length === 0 ? (
        /* Empty State: No Trips */
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-4 border border-orange-100">
            <Compass size={28} />
          </div>
          <h3 className="text-base font-bold text-[#1F2937] mb-1.5">
            Belum Ada Perjalanan Tersimpan
          </h3>
          <p className="text-xs sm:text-sm text-[#6B7280] max-w-md mx-auto leading-relaxed mb-6">
            Kamu belum memiliki perjalanan aktif. Buat perjalanan pertamamu terlebih dahulu agar dapat mengatur alokasi anggaran dan mencatat pengeluaran selama liburan.
          </p>
          <Link
            href="/dashboard/create-trip"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs"
          >
            <PlusCircle size={16} />
            <span>Buat Perjalanan Sekarang</span>
          </Link>
        </div>
      ) : (
        /* Trip Selector Controls */
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 max-w-md">
              <label
                htmlFor="budget-trip-select"
                className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wider mb-1.5"
              >
                Pilih Perjalanan Aktif
              </label>
              <div className="relative">
                <select
                  id="budget-trip-select"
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

      {/* ── BUDGET CONTENT FOR SELECTED TRIP ───────────────────────────── */}
      {selectedTrip && (
        <div className="space-y-6">
          {/* ── SUMMARY STAT CARDS ───────────────────────────────────────── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Total Anggaran */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#6B7280]">Total Anggaran</span>
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center border border-orange-100">
                  <Wallet size={18} />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight">
                {isLoadingData ? "..." : formatIDR(summary?.total_budget || 0)}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1.5 flex items-center gap-1">
                <span>{summary?.total_categories || 0} kategori dialokasikan</span>
              </p>
            </div>

            {/* 2. Total Pengeluaran */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#6B7280]">Total Pengeluaran</span>
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                  <Receipt size={18} />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight">
                {isLoadingData ? "..." : formatIDR(summary?.total_spent || 0)}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1.5 flex items-center gap-1">
                <span>{summary?.total_expenses || 0} transaksi tercatat</span>
              </p>
            </div>

            {/* 3. Sisa Anggaran */}
            <div
              className={`rounded-2xl border p-5 shadow-2xs hover:shadow-xs transition-shadow ${
                summary?.is_over_budget
                  ? "bg-red-50/70 border-red-200"
                  : "bg-white border-[#E5E7EB]"
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span
                  className={`text-xs font-semibold ${
                    summary?.is_over_budget ? "text-red-700" : "text-[#6B7280]"
                  }`}
                >
                  Sisa Anggaran
                </span>
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border ${
                    summary?.is_over_budget
                      ? "bg-red-100 text-red-600 border-red-200"
                      : "bg-emerald-50 text-emerald-600 border-emerald-100"
                  }`}
                >
                  {summary?.is_over_budget ? <TrendingDown size={18} /> : <TrendingUp size={18} />}
                </div>
              </div>
              <p
                className={`text-xl sm:text-2xl font-bold tracking-tight ${
                  summary?.is_over_budget ? "text-red-600" : "text-emerald-600"
                }`}
              >
                {isLoadingData ? "..." : formatIDR(summary?.remaining_budget || 0)}
              </p>
              <div className="mt-1.5">
                {summary?.is_over_budget ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600">
                    <AlertTriangle size={12} />
                    <span>Anggaran Terlampaui!</span>
                  </span>
                ) : (
                  <span className="text-[11px] text-emerald-700 font-medium">
                    Sisa dana masih tersedia
                  </span>
                )}
              </div>
            </div>

            {/* 4. Persentase Penggunaan */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#6B7280]">Penggunaan</span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                    summary?.is_over_budget
                      ? "bg-red-100 text-red-700 border-red-200"
                      : (summary?.used_percentage || 0) > 85
                      ? "bg-amber-100 text-amber-800 border-amber-200"
                      : "bg-emerald-50 text-emerald-700 border-emerald-200"
                  }`}
                >
                  {summary?.is_over_budget
                    ? "Over Budget"
                    : (summary?.used_percentage || 0) > 85
                    ? "Mendekati Batas"
                    : "Aman"}
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <p className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight">
                  {isLoadingData ? "..." : `${summary?.used_percentage || 0}%`}
                </p>
              </div>
              {/* Visual Progress Bar */}
              <div className="w-full bg-gray-100 rounded-full h-2 mt-2.5 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    summary?.is_over_budget
                      ? "bg-red-500"
                      : (summary?.used_percentage || 0) > 85
                      ? "bg-amber-500"
                      : "bg-[#F97316]"
                  }`}
                  style={{ width: `${Math.min(summary?.used_percentage || 0, 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* ── SECTION 1: KATEGORI ANGGARAN ─────────────────────────────── */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#1F2937] flex items-center gap-2">
                  <PieChart size={20} className="text-[#F97316]" />
                  <span>Kategori Anggaran</span>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                    {categories.length}
                  </span>
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Alokasi dan batas pengeluaran perjalanan berdasarkan kategori.
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenAddCategory}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#EA580C] text-xs font-semibold border border-orange-200 transition-colors"
              >
                <Plus size={14} />
                <span>Tambah Kategori</span>
              </button>
            </div>

            {isLoadingData ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs animate-pulse space-y-3"
                  >
                    <div className="h-5 bg-gray-200 rounded w-1/3" />
                    <div className="h-4 bg-gray-200 rounded w-1/2" />
                    <div className="h-2 bg-gray-200 rounded w-full" />
                  </div>
                ))}
              </div>
            ) : categories.length === 0 ? (
              /* Empty State Categories */
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center max-w-lg mx-auto shadow-2xs">
                <div className="w-12 h-12 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-3 border border-orange-100">
                  <Tag size={22} />
                </div>
                <h4 className="text-sm font-bold text-[#1F2937] mb-1">
                  Belum Ada Kategori Anggaran
                </h4>
                <p className="text-xs text-[#6B7280] mb-4 max-w-sm mx-auto leading-relaxed">
                  Buat kategori seperti Transportasi, Akomodasi, Kuliner, atau Wisata untuk mengontrol batas pengeluaran trip ini.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddCategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-2xs transition-colors"
                >
                  <Plus size={14} />
                  <span>Tambah Kategori Pertama</span>
                </button>
              </div>
            ) : (
              /* Categories Grid */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(summary?.categories || categories).map((cat) => {
                  const alloc = Number(cat.allocated_amount) || 0;
                  const spent = Number(cat.spent_amount) || 0;
                  const remaining = alloc - spent;
                  const percent = alloc > 0 ? Number(((spent / alloc) * 100).toFixed(1)) : 0;
                  const isOver = spent > alloc;

                  return (
                    <div
                      key={cat.id}
                      className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between space-y-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-bold text-[#1F2937] flex items-center gap-1.5">
                              <Tag size={15} className="text-[#F97316]" />
                              <span>{cat.name}</span>
                            </h3>
                            <span className="text-[11px] text-[#6B7280]">
                              {cat.expense_count || 0} transaksi
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditCategory(cat)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-[#F97316] hover:bg-orange-50 transition-colors"
                              title="Edit Kategori"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCatToDelete(cat);
                                setDeleteCatError(null);
                              }}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                              title="Hapus Kategori"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Amount Numbers */}
                        <div className="mt-3.5 space-y-1">
                          <div className="flex justify-between items-baseline text-xs">
                            <span className="text-[#6B7280]">Terpakai:</span>
                            <span className="font-bold text-[#1F2937]">{formatIDR(spent)}</span>
                          </div>
                          <div className="flex justify-between items-baseline text-xs">
                            <span className="text-[#6B7280]">Alokasi:</span>
                            <span className="font-medium text-gray-700">{formatIDR(alloc)}</span>
                          </div>
                          <div className="flex justify-between items-baseline text-xs pt-1 border-t border-gray-100">
                            <span className="text-[#6B7280]">Sisa:</span>
                            <span
                              className={`font-semibold ${
                                isOver ? "text-red-600" : "text-emerald-600"
                              }`}
                            >
                              {formatIDR(remaining)}
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="mt-3">
                          <div className="flex justify-between text-[10px] text-[#6B7280] mb-1">
                            <span>Penggunaan</span>
                            <span className={`font-bold ${isOver ? "text-red-600" : "text-gray-700"}`}>
                              {percent}%
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                isOver
                                  ? "bg-red-500"
                                  : percent > 85
                                  ? "bg-amber-500"
                                  : "bg-[#F97316]"
                              }`}
                              style={{ width: `${Math.min(percent, 100)}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => handleOpenAddExpense(cat.id)}
                          className="text-[11px] font-semibold text-[#F97316] hover:text-[#EA580C] inline-flex items-center gap-1 transition-colors"
                        >
                          <Plus size={12} />
                          <span>Catat Pengeluaran</span>
                        </button>
                        {isOver && (
                          <span className="text-[10px] font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                            Over Budget
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── SECTION 2: DAFTAR PENGELUARAN (EXPENSES LOG) ─────────────── */}
          <div className="space-y-4 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#1F2937] flex items-center gap-2">
                  <Receipt size={20} className="text-[#F97316]" />
                  <span>Daftar Transaksi Pengeluaran</span>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                    {expenses.length}
                  </span>
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Riwayat transaksi dan bukti pengeluaran aktual perjalanan.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {/* Category Filter Combobox */}
                <div className="relative min-w-[170px]">
                  <select
                    value={selectedCategoryFilter}
                    onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                    className="w-full appearance-none pl-3 pr-8 py-2 bg-white border border-[#E5E7EB] rounded-xl text-xs font-semibold text-[#374151] focus:outline-none focus:border-[#F97316] transition-colors cursor-pointer"
                  >
                    <option value="all">Semua Kategori ({expenses.length})</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={14}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenAddExpense()}
                  disabled={categories.length === 0}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus size={14} />
                  <span>Catat Pengeluaran</span>
                </button>
              </div>
            </div>

            {/* Expenses List Table / Cards */}
            {isLoadingData ? (
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 shadow-2xs animate-pulse text-center">
                <Loader2 size={24} className="animate-spin text-[#F97316] mx-auto mb-2" />
                <p className="text-xs text-[#6B7280]">Memuat daftar transaksi...</p>
              </div>
            ) : filteredExpenses.length === 0 ? (
              /* Empty State Expenses */
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center max-w-lg mx-auto shadow-2xs">
                <div className="w-12 h-12 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-3 border border-orange-100">
                  <Receipt size={22} />
                </div>
                <h4 className="text-sm font-bold text-[#1F2937] mb-1">
                  Belum Ada Transaksi Tercatat
                </h4>
                <p className="text-xs text-[#6B7280] mb-4 max-w-sm mx-auto leading-relaxed">
                  {categories.length === 0
                    ? "Tambahkan kategori anggaran terlebih dahulu sebelum mencatat transaksi pengeluaran."
                    : selectedCategoryFilter !== "all"
                    ? "Tidak ada transaksi pengeluaran pada kategori yang dipilih."
                    : "Mulai catat transaksi pengeluaran seperti tiket, hotel, atau makanan untuk memantau sisa anggaran."}
                </p>
                {categories.length > 0 && selectedCategoryFilter === "all" && (
                  <button
                    type="button"
                    onClick={() => handleOpenAddExpense()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-2xs transition-colors"
                  >
                    <Plus size={14} />
                    <span>Catat Pengeluaran Pertama</span>
                  </button>
                )}
              </div>
            ) : (
              /* Table Layout */
              <div className="bg-white rounded-2xl border border-[#E5E7EB] overflow-hidden shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-gray-50/75 border-b border-[#E5E7EB] text-[#6B7280] font-semibold">
                        <th className="py-3 px-4">Tanggal</th>
                        <th className="py-3 px-4">Deskripsi</th>
                        <th className="py-3 px-4">Kategori</th>
                        <th className="py-3 px-4 text-right">Nominal</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5E7EB]">
                      {filteredExpenses.map((exp) => (
                        <tr
                          key={exp.id}
                          className="hover:bg-orange-50/30 transition-colors group"
                        >
                          <td className="py-3 px-4 whitespace-nowrap text-[#4B5563]">
                            <span className="font-medium text-[#1F2937]">
                              {formatDateShort(exp.expense_date)}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#1F2937]">
                            {exp.description}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-[#EA580C] border border-orange-200">
                              <Tag size={10} />
                              <span>{exp.category_name || "Kategori"}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-bold text-[#1F2937] whitespace-nowrap">
                            {formatIDR(Number(exp.amount))}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleOpenEditExpense(exp)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-[#F97316] hover:bg-orange-50 transition-colors"
                                title="Edit Transaksi"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setExpToDelete(exp);
                                  setDeleteExpError(null);
                                }}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Hapus Transaksi"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── MODAL: TAMBAH / EDIT KATEGORI ─────────────────────────────────── */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-[#1F2937] flex items-center gap-2">
                <Tag size={18} className="text-[#F97316]" />
                <span>{editingCategory ? "Edit Kategori Anggaran" : "Tambah Kategori Anggaran"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsCatModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {catFormError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-500" />
                <span>{catFormError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitCategory} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Nama Kategori <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Contoh: Transportasi, Akomodasi, Kuliner"
                  maxLength={100}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                  required
                />
                {/* Suggestions */}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {CATEGORY_SUGGESTIONS.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => setCatName(sug)}
                      className="text-[10px] px-2 py-0.5 rounded-lg bg-gray-100 hover:bg-orange-50 hover:text-[#EA580C] text-gray-600 font-medium transition-colors"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              </div>

              {/* Allocated Amount */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Alokasi Batas Anggaran (Rp) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={catAllocated}
                    onChange={(e) => setCatAllocated(e.target.value)}
                    placeholder="Contoh: 2500000"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                    required
                  />
                </div>
                {catAllocated && !isNaN(Number(catAllocated)) && Number(catAllocated) >= 0 && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    Pratinjau: <span className="font-bold text-[#1F2937]">{formatIDR(Number(catAllocated))}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsCatModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5563] hover:bg-gray-100 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCat}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-all shadow-2xs disabled:opacity-50"
                >
                  {isSubmittingCat && <Loader2 size={14} className="animate-spin" />}
                  <span>{isSubmittingCat ? "Menyimpan..." : "Simpan Kategori"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: CATAT / EDIT PENGELUARAN ────────────────────────────────── */}
      {isExpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-md p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-[#1F2937] flex items-center gap-2">
                <Receipt size={18} className="text-[#F97316]" />
                <span>{editingExpense ? "Edit Pengeluaran" : "Catat Pengeluaran Baru"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsExpModalOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {expFormError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-500" />
                <span>{expFormError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitExpense} className="space-y-4">
              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Deskripsi Pengeluaran <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder="Contoh: Tiket Pesawat PP Jakarta-Bali"
                  maxLength={255}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                  required
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Kategori Anggaran <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={expCategoryId}
                    onChange={(e) => setExpCategoryId(e.target.value)}
                    className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all cursor-pointer"
                    required
                  >
                    <option value="" disabled>
                      -- Pilih Kategori Anggaran --
                    </option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Alokasi: {formatIDR(c.allocated_amount)})
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={16}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  />
                </div>
              </div>

              {/* Amount */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Nominal Pengeluaran (Rp) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                    Rp
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="Contoh: 350000"
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                    required
                  />
                </div>
                {expAmount && !isNaN(Number(expAmount)) && Number(expAmount) > 0 && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    Pratinjau: <span className="font-bold text-[#1F2937]">{formatIDR(Number(expAmount))}</span>
                  </p>
                )}
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Tanggal Transaksi <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsExpModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5563] hover:bg-gray-100 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingExp}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-all shadow-2xs disabled:opacity-50"
                >
                  {isSubmittingExp && <Loader2 size={14} className="animate-spin" />}
                  <span>{isSubmittingExp ? "Menyimpan..." : "Simpan Pengeluaran"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL KONFIRMASI HAPUS KATEGORI ─────────────────────────────────── */}
      {catToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
              <AlertTriangle size={24} />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-[#1F2937]">Hapus Kategori Anggaran?</h3>
              <p className="text-xs text-[#6B7280] mt-1.5">
                Apakah Anda yakin ingin menghapus kategori{" "}
                <span className="font-bold text-[#1F2937]">"{catToDelete.name}"</span>?
              </p>
              <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg p-2 mt-2.5 border border-amber-200">
                Catatan: Kategori yang masih memiliki transaksi pengeluaran tidak dapat dihapus demi menjaga integritas data.
              </p>
            </div>

            {deleteCatError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-500" />
                <span>{deleteCatError}</span>
              </div>
            )}

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCatToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5563] hover:bg-gray-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteCategory}
                disabled={isDeletingCat}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50"
              >
                {isDeletingCat && <Loader2 size={14} className="animate-spin" />}
                <span>{isDeletingCat ? "Menghapus..." : "Ya, Hapus Kategori"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL KONFIRMASI HAPUS PENGELUARAN ──────────────────────────────── */}
      {expToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
              <Trash2 size={24} />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-[#1F2937]">Hapus Pengeluaran?</h3>
              <p className="text-xs text-[#6B7280] mt-1.5">
                Hapus transaksi{" "}
                <span className="font-bold text-[#1F2937]">"{expToDelete.description}"</span> senilai{" "}
                <span className="font-bold text-[#1F2937]">{formatIDR(Number(expToDelete.amount))}</span>?
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1">
                Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>

            {deleteExpError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0 text-red-500" />
                <span>{deleteExpError}</span>
              </div>
            )}

            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExpToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4B5563] hover:bg-gray-100 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteExpense}
                disabled={isDeletingExp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50"
              >
                {isDeletingExp && <Loader2 size={14} className="animate-spin" />}
                <span>{isDeletingExp ? "Menghapus..." : "Ya, Hapus Transaksi"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
