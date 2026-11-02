"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Wallet,
  Receipt,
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
  Tag,
} from "lucide-react";
import type { Trip } from "@/lib/trips";
import type { BudgetCategory, Expense, BudgetSummary } from "@/lib/budget";
import type { MasterBudgetCategory } from "@/lib/admin-api";
import { useToast } from "@/context/ToastContext";

export default function BudgetPage() {
  const { showToast } = useToast();

  // Trips & Selected Trip state
  const [trips, setTrips] = useState<Trip[]>([]);
  const [selectedTripId, setSelectedTripId] = useState<string>("");
  const [isLoadingTrips, setIsLoadingTrips] = useState(true);
  const [tripsError, setTripsError] = useState<string | null>(null);

  // Master Budget Categories state
  const [masterCategories, setMasterCategories] = useState<MasterBudgetCategory[]>([]);
  const [isLoadingMasterCategories, setIsLoadingMasterCategories] = useState(false);

  // Budget data state
  const [summary, setSummary] = useState<BudgetSummary | null>(null);
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(false);

  // Filter state for expenses log
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("all");

  // ── Category Modal (Add / Edit) ──
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<BudgetCategory | null>(null);
  const [catMasterId, setCatMasterId] = useState<number | null>(null);
  const [catName, setCatName] = useState("");
  const [catAllocated, setCatAllocated] = useState("");
  const [catNotes, setCatNotes] = useState("");
  const [catFormError, setCatFormError] = useState<string | null>(null);
  const [isSubmittingCat, setIsSubmittingCat] = useState(false);

  // ── Trip Budget Notes (Saran Bawaan) ──
  const [budgetNotesInput, setBudgetNotesInput] = useState("");
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isSavingNotes, setIsSavingNotes] = useState(false);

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

  // Fetch active master budget categories
  const fetchMasterCategories = async () => {
    setIsLoadingMasterCategories(true);
    try {
      const res = await fetch("/api/master/budget-categories", {
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        setMasterCategories(data.data || []);
      }
    } catch (err) {
      console.error("[Fetch Master Categories Error]", err);
    } finally {
      setIsLoadingMasterCategories(false);
    }
  };

  useEffect(() => {
    fetchTrips();
    fetchMasterCategories();
  }, []);

  const selectedTrip = useMemo(() => {
    return trips.find((t) => t.id === selectedTripId) || null;
  }, [trips, selectedTripId]);

  // 2. Fetch budget summary, categories, and expenses when selected trip changes
  const fetchTripBudgetData = async (tripId: string) => {
    if (!tripId) return;
    setIsLoadingData(true);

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
        showToast({
          message: sumData.message || catData.message || expData.message || "Gagal memuat data anggaran.",
          type: "error",
        });
      }
    } catch (err) {
      console.error("[Fetch Budget Data Error]", err);
      showToast({ message: "Tidak dapat terhubung ke server backend.", type: "error" });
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

  // Filtered personal expenses based on category filter
  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => {
      return selectedCategoryFilter === "all" || e.budget_category_id === selectedCategoryFilter;
    });
  }, [expenses, selectedCategoryFilter]);

  // ── Open Category Modal ──
  const handleOpenAddCategory = () => {
    if (editingCategory) {
      setEditingCategory(null);
      // Find first master category not already present in categories of this trip
      const usedMasterIds = new Set(categories.map((c) => c.master_budget_category_id).filter(Boolean));
      const available = masterCategories.find((mc) => !usedMasterIds.has(mc.id));
      const initialMaster = available || masterCategories[0] || null;

      setCatMasterId(initialMaster ? initialMaster.id : null);
      setCatName(initialMaster ? initialMaster.name : "");
      setCatAllocated("");
      setCatNotes("");
    } else {
      if (!catMasterId && !catName) {
        const usedMasterIds = new Set(categories.map((c) => c.master_budget_category_id).filter(Boolean));
        const available = masterCategories.find((mc) => !usedMasterIds.has(mc.id));
        const initialMaster = available || masterCategories[0] || null;
        setCatMasterId(initialMaster ? initialMaster.id : null);
        setCatName(initialMaster ? initialMaster.name : "");
      }
    }
    setCatFormError(null);
    setIsCatModalOpen(true);
  };

  const handleOpenEditCategory = (cat: BudgetCategory) => {
    if (editingCategory?.id !== cat.id) {
      setEditingCategory(cat);
      setCatMasterId(cat.master_budget_category_id || null);
      setCatName(cat.category_name || cat.name || "");
      setCatAllocated(String(cat.allocated_amount));
      setCatNotes(cat.notes || "");
    }
    setCatFormError(null);
    setIsCatModalOpen(true);
  };

  // ── Submit Category (Add / Edit) ──
  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTrip) return;

    if (!catMasterId) {
      setCatFormError("Kategori anggaran master wajib dipilih.");
      return;
    }

    const parsedAllocated = Number(catAllocated);
    if (isNaN(parsedAllocated) || parsedAllocated < 0) {
      setCatFormError("Alokasi anggaran harus berupa angka positif atau nol.");
      return;
    }

    setIsSubmittingCat(true);
    setCatFormError(null);

    const payload = {
      master_budget_category_id: catMasterId,
      name: catName.trim() || undefined,
      allocated_amount: parsedAllocated,
      notes: catNotes.trim() || null,
    };

    try {
      if (editingCategory) {
        // Edit mode (PATCH)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/budget-categories/${encodeURIComponent(editingCategory.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );
        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          setCatFormError(data.message || "Gagal memperbarui kategori anggaran.");
          showToast({ message: data.message || "Gagal memperbarui kategori.", type: "error" });
        } else {
          showToast({ message: "Kategori anggaran berhasil diperbarui.", type: "success" });
          setIsCatModalOpen(false);
          setEditingCategory(null);
          setCatMasterId(null);
          setCatName("");
          setCatAllocated("");
          setCatNotes("");
          await fetchTripBudgetData(selectedTrip.id);
        }
      } else {
        // Create mode (POST)
        const res = await fetch(
          `/api/trips/${encodeURIComponent(selectedTrip.id)}/budget-categories`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );
        const data = await res.json();
        if (!res.ok || data.status !== "success") {
          setCatFormError(data.message || "Gagal menambahkan kategori anggaran.");
          showToast({ message: data.message || "Gagal menambahkan kategori.", type: "error" });
        } else {
          showToast({ message: "Kategori anggaran berhasil ditambahkan.", type: "success" });
          setIsCatModalOpen(false);
          setEditingCategory(null);
          setCatMasterId(null);
          setCatName("");
          setCatAllocated("");
          setCatNotes("");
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

  // ── Save Trip Budget Notes (Saran Bawaan) ──
  const handleSaveBudgetNotes = async () => {
    if (!selectedTrip) return;
    setIsSavingNotes(true);
    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(selectedTrip.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget_notes: budgetNotesInput.trim() || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        showToast({ message: "Pesan acuan budget berhasil diperbarui.", type: "success" });
        setIsEditingNotes(false);
        await fetchTripBudgetData(selectedTrip.id);
        await fetchTrips();
      } else {
        showToast({ message: data.message || "Gagal memperbarui catatan.", type: "error" });
      }
    } catch (err) {
      console.error("[Save Budget Notes Error]", err);
      showToast({ message: "Terjadi kesalahan koneksi.", type: "error" });
    } finally {
      setIsSavingNotes(false);
    }
  };

  const totalAllocPerMember = useMemo(() => {
    return categories.reduce((sum, c) => sum + Number(c.allocated_amount || 0), 0);
  }, [categories]);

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
    if (editingExpense) {
      setEditingExpense(null);
      setExpDescription("");
      setExpCategoryId(presetCategoryId || (categories[0]?.id || ""));
      setExpAmount("");

      // Default to today or trip start date
      const today = new Date().toISOString().split("T")[0];
      const tripStartIso = String(selectedTrip.start_date).split("T")[0];
      setExpDate(today >= tripStartIso ? today : tripStartIso);
    } else {
      if (presetCategoryId && expCategoryId !== presetCategoryId) {
        setExpCategoryId(presetCategoryId);
      } else if (!expCategoryId) {
        setExpCategoryId(categories[0]?.id || "");
      }
      if (!expDate) {
        const today = new Date().toISOString().split("T")[0];
        const tripStartIso = String(selectedTrip.start_date).split("T")[0];
        setExpDate(today >= tripStartIso ? today : tripStartIso);
      }
    }

    setExpFormError(null);
    setIsExpModalOpen(true);
  };

  const handleOpenEditExpense = (exp: Expense) => {
    if (editingExpense?.id !== exp.id) {
      setEditingExpense(exp);
      setExpDescription(exp.description);
      setExpCategoryId(exp.budget_category_id);
      setExpAmount(String(exp.amount));
      setExpDate(exp.expense_date ? String(exp.expense_date).split("T")[0] : "");
    }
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
          showToast({ message: "Pengeluaran pribadi berhasil diperbarui.", type: "success" });
          setIsExpModalOpen(false);
          setEditingExpense(null);
          setExpDescription("");
          setExpAmount("");
          setExpDate("");
          setExpCategoryId("");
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
          showToast({ message: "Pengeluaran pribadi berhasil dicatat.", type: "success" });
          setIsExpModalOpen(false);
          setEditingExpense(null);
          setExpDescription("");
          setExpAmount("");
          setExpDate("");
          setExpCategoryId("");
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Estimasi Acuan per Orang */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#6B7280]">Estimasi Acuan per Orang</span>
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center border border-orange-100">
                  <Wallet size={18} />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight">
                {isLoadingData ? "..." : formatIDR(totalAllocPerMember)}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1.5 flex items-center gap-1">
                <span>{categories.length} pos rincian acuan patungan</span>
              </p>
            </div>

            {/* 2. Status Acuan */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#6B7280]">Status Acuan Trip</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Aktif
                </span>
              </div>
              <p className="text-sm font-bold text-[#1F2937] tracking-tight pt-1">
                Pusat Acuan Bersama
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1.5 leading-tight">
                Dapat dicek oleh seluruh anggota perjalanan secara real-time.
              </p>
            </div>
          </div>

          {/* ── PATUNGAN BIAYA (ACUAN RESMI PERJALANAN) ─────────────────── */}
          <div className="bg-white rounded-3xl border border-[#E5E7EB] shadow-xs p-6 sm:p-8 space-y-6">
            {/* Header section matching receipt screenshot */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[11px] font-bold tracking-widest uppercase text-gray-500">
                    PATUNGAN BIAYA
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ✓ Acuan Resmi
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                  Patungan biaya
                </h2>
                <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mt-1">
                  ESTIMASI YANG PERLU DISIAPKAN TIAP ORANG
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenAddCategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Tambah Pos Biaya</span>
                </button>
              </div>
            </div>

            {/* Receipt Items */}
            {isLoadingData ? (
              <div className="py-12 text-center text-xs text-[#9CA3AF]">
                <Loader2 size={24} className="animate-spin text-[#F97316] mx-auto mb-2" />
                <span>Memuat rincian acuan biaya...</span>
              </div>
            ) : categories.length === 0 ? (
              <div className="text-center py-12 max-w-sm mx-auto space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto border border-orange-100">
                  <Wallet size={22} />
                </div>
                <h4 className="text-sm font-bold text-[#1F2937]">Belum Ada Pos Biaya Acuan</h4>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  Tambahkan pos biaya seperti Tiket, Penginapan, Makan, Wisata, atau Oleh-oleh sebagai acuan patungan tiap member.
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddCategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Plus size={14} />
                  <span>Tambah Pos Pertama</span>
                </button>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-4 sm:space-y-5">
                  {categories.map((cat) => (
                    <div key={cat.id} className="group relative space-y-1">
                      <div className="flex items-baseline justify-between text-sm sm:text-base">
                        <span className="font-semibold text-[#1F2937] shrink-0">
                          {cat.name}
                        </span>
                        <div className="flex-1 mx-2 sm:mx-3 border-b-2 border-dotted border-gray-300 relative -top-1" />
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-bold text-[#1F2937] tracking-tight tabular-nums">
                            {formatIDR(Number(cat.allocated_amount || 0))}
                          </span>
                          {/* Admin inline actions */}
                          <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity ml-1">
                            <button
                              type="button"
                              onClick={() => handleOpenEditCategory(cat)}
                              className="p-1 rounded-md text-gray-400 hover:text-[#F97316] hover:bg-orange-50 transition-colors cursor-pointer"
                              title="Edit pos biaya"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCatToDelete(cat);
                                setDeleteCatError(null);
                              }}
                              className="p-1 rounded-md text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Hapus pos biaya"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                      {cat.notes && (
                        <p className="text-xs text-[#6B7280] leading-relaxed pr-12">
                          {cat.notes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Solid Divider */}
                <div className="border-t-2 border-gray-200 pt-5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-lg sm:text-xl font-extrabold text-[#111827]">
                      Total
                    </span>
                    <span className="text-2xl sm:text-3xl font-black text-[#9A3412] tracking-tight tabular-nums">
                      {formatIDR(totalAllocPerMember)}
                    </span>
                  </div>
                </div>

                {/* Footer Note / Pesan Saran */}
                <div className="pt-4 border-t border-dashed border-gray-200">
                  {isEditingNotes ? (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-[#374151]">
                        Catatan / Pesan Saran di Bawah Total
                      </label>
                      <input
                        type="text"
                        value={budgetNotesInput}
                        onChange={(e) => setBudgetNotesInput(e.target.value)}
                        placeholder="Contoh: Bawa Rp1-1,5 jt biar santai, jangan pas-pasan."
                        maxLength={255}
                        className="w-full px-3.5 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-300 rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isSavingNotes}
                          onClick={handleSaveBudgetNotes}
                          className="px-3 py-1.5 rounded-lg bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold disabled:opacity-50 flex items-center gap-1 cursor-pointer"
                        >
                          {isSavingNotes && <Loader2 size={12} className="animate-spin" />}
                          <span>Simpan Pesan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingNotes(false);
                            setBudgetNotesInput(selectedTrip.budget_notes || summary?.budget_notes || "");
                          }}
                          className="px-3 py-1.5 rounded-lg text-gray-500 hover:bg-gray-100 text-xs font-medium cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3 text-xs sm:text-sm text-[#4B5563]">
                      <p className="leading-relaxed">
                        {selectedTrip.budget_notes || summary?.budget_notes || (
                          <span className="italic text-gray-400">
                            Belum ada pesan saran di bawah total (klik edit untuk menambahkan pesan seperti: &ldquo;Bawa Rp1-1,5 jt biar santai, jangan pas-pasan.&rdquo;)
                          </span>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setBudgetNotesInput(selectedTrip.budget_notes || summary?.budget_notes || "");
                          setIsEditingNotes(true);
                        }}
                        className="text-xs font-semibold text-[#F97316] hover:text-[#EA580C] shrink-0 underline cursor-pointer"
                      >
                        Edit Pesan
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── SECTION 2: DAFTAR PENGELUARAN PRIBADI ─────────────── */}
          <div className="space-y-4 pt-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[#1F2937] flex items-center gap-2">
                  <Receipt size={20} className="text-[#F97316]" />
                  <span>Catatan Pengeluaran Pribadi</span>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                    {expenses.length}
                  </span>
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Catatan pengeluaran pribadimu selama perjalanan (dokumentasi mandiri).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {/* Category Filter Combobox */}
                <div className="relative min-w-[160px]">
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
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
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
                    ? "Tidak ada transaksi pengeluaran yang sesuai dengan kategori yang dipilih."
                    : "Mulai catat transaksi pengeluaran pribadimu selama perjalanan seperti tiket, hotel, atau makanan."}
                </p>
                {categories.length > 0 && selectedCategoryFilter === "all" && (
                  <button
                    type="button"
                    onClick={() => handleOpenAddExpense()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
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
                                className="p-1.5 rounded-lg text-gray-400 hover:text-[#F97316] hover:bg-orange-50 transition-colors cursor-pointer"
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
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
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
        <div
          onClick={() => !isSubmittingCat && setIsCatModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-md p-6 space-y-5 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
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
              {/* Master Category Select */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Kategori Anggaran Master <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={catMasterId !== null ? String(catMasterId) : ""}
                    onChange={(e) => {
                      const idNum = Number(e.target.value);
                      setCatMasterId(idNum);
                      const found = masterCategories.find((mc) => mc.id === idNum);
                      if (found) setCatName(found.name);
                    }}
                    required
                    className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all cursor-pointer"
                  >
                    <option value="" disabled>
                      -- Pilih Kategori Anggaran Master --
                    </option>
                    {/* If editing an existing category whose master is inactive, allow displaying it */}
                    {editingCategory &&
                      editingCategory.master_budget_category_id &&
                      !masterCategories.some((mc) => mc.id === editingCategory.master_budget_category_id) && (
                        <option value={String(editingCategory.master_budget_category_id)}>
                          {editingCategory.category_name || editingCategory.name} (Nonaktif)
                        </option>
                      )}
                    {masterCategories.map((mc) => {
                      const isAlreadyUsed = categories.some(
                        (c) =>
                          c.master_budget_category_id === mc.id &&
                          (!editingCategory || c.id !== editingCategory.id)
                      );
                      return (
                        <option key={mc.id} value={String(mc.id)} disabled={isAlreadyUsed}>
                          {mc.name} {isAlreadyUsed ? "(Sudah ada di perjalanan ini)" : ""}
                        </option>
                      );
                    })}
                  </select>
                  <ChevronDown
                    size={16}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                  />
                </div>
                <p className="text-[11px] text-gray-500 mt-1">
                  Pilih dari kategori anggaran standar sistem.
                </p>
              </div>

              {/* Allocated Amount */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Estimasi Acuan per Orang (Rp) <span className="text-red-500">*</span>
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
                    placeholder="Contoh: 160000"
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

              {/* Notes / Description */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  Catatan / Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  value={catNotes}
                  onChange={(e) => setCatNotes(e.target.value)}
                  placeholder="Contoh: Tiket perjalanan pulang pergi, Alokasi makan 2 hari"
                  maxLength={255}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-medium text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                />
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
        <div
          onClick={() => !isSubmittingExp && setIsExpModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-md p-6 space-y-5 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-[#1F2937] flex items-center gap-2">
                <Receipt size={18} className="text-[#F97316]" />
                <span>{editingExpense ? "Edit Pengeluaran Pribadi" : "Catat Pengeluaran Pribadi"}</span>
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
                        {c.name} (Alokasi: {formatIDR(c.allocated_amount)}/org)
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
        <div
          onClick={() => !isDeletingCat && setCatToDelete(null)}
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
              <h3 className="text-base font-bold text-[#1F2937]">Hapus Kategori Anggaran?</h3>
              <p className="text-xs text-[#6B7280] mt-1.5">
                Apakah Anda yakin ingin menghapus kategori{" "}
                <span className="font-bold text-[#1F2937]">&ldquo;{catToDelete.name}&rdquo;</span>?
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
        <div
          onClick={() => !isDeletingExp && setExpToDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150 cursor-pointer"
        >
          <div
            className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xl w-full max-w-sm p-6 space-y-4 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-100">
              <Trash2 size={24} />
            </div>

            <div className="text-center">
              <h3 className="text-base font-bold text-[#1F2937]">Hapus Pengeluaran?</h3>
              <p className="text-xs text-[#6B7280] mt-1.5">
                Hapus transaksi{" "}
                <span className="font-bold text-[#1F2937]">&ldquo;{expToDelete.description}&rdquo;</span> senilai{" "}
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
