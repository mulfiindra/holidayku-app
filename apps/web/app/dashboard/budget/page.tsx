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
import { useLocale } from "@/context/LocaleContext";

export default function BudgetPage() {
  const { showToast } = useToast();
  const { locale } = useLocale();
  const isId = locale === "id";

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
          message:
            sumData.message ||
            catData.message ||
            expData.message ||
            (isId ? "Gagal memuat data anggaran." : "Failed to load budget data."),
          type: "error",
        });
      }
    } catch (err) {
      console.error("[Fetch Budget Data Error]", err);
      showToast({
        message: isId ? "Tidak dapat terhubung ke server backend." : "Unable to connect to the backend server.",
        type: "error",
      });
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
      setCatFormError(isId ? "Kategori anggaran master wajib dipilih." : "Master budget category is required.");
      return;
    }

    const parsedAllocated = Number(catAllocated);
    if (isNaN(parsedAllocated) || parsedAllocated < 0) {
      setCatFormError(
        isId
          ? "Alokasi anggaran harus berupa angka positif atau nol."
          : "Budget allocation must be zero or a positive number."
      );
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
          setCatFormError(data.message || (isId ? "Gagal memperbarui kategori anggaran." : "Failed to update budget category."));
          showToast({
            message: data.message || (isId ? "Gagal memperbarui kategori." : "Failed to update category."),
            type: "error",
          });
        } else {
          showToast({
            message: isId ? "Kategori anggaran berhasil diperbarui." : "Budget category updated successfully.",
            type: "success",
          });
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
          setCatFormError(data.message || (isId ? "Gagal menambahkan kategori anggaran." : "Failed to add budget category."));
          showToast({
            message: data.message || (isId ? "Gagal menambahkan kategori." : "Failed to add category."),
            type: "error",
          });
        } else {
          showToast({
            message: isId ? "Kategori anggaran berhasil ditambahkan." : "Budget category added successfully.",
            type: "success",
          });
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
      setCatFormError(isId ? "Terjadi kesalahan koneksi ke server." : "Server connection error.");
      showToast({ message: isId ? "Terjadi kesalahan koneksi." : "Connection error.", type: "error" });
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
        showToast({
          message: isId ? "Pesan acuan budget berhasil diperbarui." : "Budget reference note updated successfully.",
          type: "success",
        });
        setIsEditingNotes(false);
        await fetchTripBudgetData(selectedTrip.id);
        await fetchTrips();
      } else {
        showToast({
          message: data.message || (isId ? "Gagal memperbarui catatan." : "Failed to update notes."),
          type: "error",
        });
      }
    } catch (err) {
      console.error("[Save Budget Notes Error]", err);
      showToast({ message: isId ? "Terjadi kesalahan koneksi." : "Connection error.", type: "error" });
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
        setDeleteCatError(data.message || (isId ? "Gagal menghapus kategori anggaran." : "Failed to delete budget category."));
        showToast({
          message: data.message || (isId ? "Gagal menghapus kategori." : "Failed to delete category."),
          type: "error",
        });
      } else {
        showToast({
          message: isId ? "Kategori anggaran berhasil dihapus." : "Budget category deleted successfully.",
          type: "success",
        });
        setCatToDelete(null);
        await fetchTripBudgetData(selectedTrip.id);
      }
    } catch (err) {
      console.error("[Delete Category Error]", err);
      setDeleteCatError(isId ? "Terjadi kesalahan koneksi ke server." : "Server connection error.");
      showToast({ message: isId ? "Terjadi kesalahan koneksi." : "Connection error.", type: "error" });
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
      setExpFormError(isId ? "Deskripsi pengeluaran wajib diisi." : "Expense description is required.");
      return;
    }

    if (!expCategoryId) {
      setExpFormError(isId ? "Kategori anggaran wajib dipilih." : "Budget category is required.");
      return;
    }

    const parsedAmount = Number(expAmount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setExpFormError(
        isId
          ? "Nominal pengeluaran harus berupa angka lebih besar dari 0."
          : "Expense amount must be a number greater than 0."
      );
      return;
    }

    if (!expDate) {
      setExpFormError(isId ? "Tanggal transaksi wajib diisi." : "Transaction date is required.");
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
          const msg = data.message || (isId ? "Gagal memperbarui pengeluaran." : "Failed to update expense.");
          setExpFormError(msg);
          showToast({ message: msg, type: "error" });
        } else {
          showToast({
            message: isId ? "Pengeluaran pribadi berhasil diperbarui." : "Personal expense updated successfully.",
            type: "success",
          });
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
          const msg = data.message || (isId ? "Gagal mencatat pengeluaran." : "Failed to record expense.");
          setExpFormError(msg);
          showToast({ message: msg, type: "error" });
        } else {
          showToast({
            message: isId ? "Pengeluaran pribadi berhasil dicatat." : "Personal expense recorded successfully.",
            type: "success",
          });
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
      setExpFormError(isId ? "Terjadi kesalahan koneksi ke server." : "Server connection error.");
      showToast({ message: isId ? "Terjadi kesalahan koneksi." : "Connection error.", type: "error" });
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
        const msg = data.message || (isId ? "Gagal menghapus pengeluaran." : "Failed to delete expense.");
        setDeleteExpError(msg);
        showToast({ message: msg, type: "error" });
      } else {
        showToast({
          message: isId ? "Pengeluaran berhasil dihapus." : "Expense deleted successfully.",
          type: "success",
        });
        setExpToDelete(null);
        await fetchTripBudgetData(selectedTrip.id);
      }
    } catch (err) {
      console.error("[Delete Expense Error]", err);
      setDeleteExpError(isId ? "Terjadi kesalahan koneksi ke server." : "Server connection error.");
      showToast({ message: isId ? "Terjadi kesalahan koneksi." : "Connection error.", type: "error" });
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
                {isId ? "Manajemen Anggaran" : "Budget Management"}
              </h1>
              <p className="text-xs sm:text-sm text-[#6B7280]">
                {isId
                  ? "Atur anggaran liburanmu dan pantau pengeluaran aktual untuk setiap perjalanan."
                  : "Manage your holiday budget and track actual expenses for each trip."}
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
              <span>{isId ? "Tambah Kategori" : "Add Category"}</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenAddExpense()}
              disabled={categories.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
              title={
                categories.length === 0
                  ? isId
                    ? "Tambahkan kategori anggaran terlebih dahulu"
                    : "Please add a budget category first"
                  : undefined
              }
            >
              <Plus size={16} />
              <span>{isId ? "Catat Pengeluaran" : "Record Expense"}</span>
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
              ? "Kamu belum memiliki perjalanan aktif. Buat perjalanan pertamamu terlebih dahulu agar dapat mengatur alokasi anggaran dan mencatat pengeluaran selama liburan."
              : "You don't have any active trips yet. Create your first trip to set up budget allocations and track expenses during your holiday."}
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
                htmlFor="budget-trip-select"
                className="block text-[11px] font-bold text-[#6B7280] uppercase tracking-wider mb-1.5"
              >
                {isId ? "Pilih Perjalanan Aktif" : "Select Active Trip"}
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
                <span className="text-xs font-semibold text-[#6B7280]">
                  {isId ? "Estimasi Acuan per Orang" : "Estimated Reference per Person"}
                </span>
                <div className="w-9 h-9 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center border border-orange-100">
                  <Wallet size={18} />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-bold text-[#1F2937] tracking-tight">
                {isLoadingData ? "..." : formatIDR(totalAllocPerMember)}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1.5 flex items-center gap-1">
                <span>
                  {isId
                    ? `${categories.length} pos rincian acuan patungan`
                    : `${categories.length} shared budget reference ${categories.length === 1 ? "item" : "items"}`}
                </span>
              </p>
            </div>

            {/* 2. Status Acuan */}
            <div className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-shadow">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold text-[#6B7280]">
                  {isId ? "Status Acuan Trip" : "Trip Reference Status"}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {isId ? "Aktif" : "Active"}
                </span>
              </div>
              <p className="text-sm font-bold text-[#1F2937] tracking-tight pt-1">
                {isId ? "Pusat Acuan Bersama" : "Shared Reference Center"}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1.5 leading-tight">
                {isId
                  ? "Dapat dicek oleh seluruh anggota perjalanan secara real-time."
                  : "Accessible in real-time by all trip members."}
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
                    {isId ? "PATUNGAN BIAYA" : "COST SHARING"}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {isId ? "✓ Acuan Resmi" : "✓ Official Reference"}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#111827] tracking-tight">
                  {isId ? "Patungan biaya" : "Cost sharing"}
                </h2>
                <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280] mt-1">
                  {isId ? "ESTIMASI YANG PERLU DISIAPKAN TIAP ORANG" : "ESTIMATED AMOUNT EACH PERSON SHOULD PREPARE"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenAddCategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  <Plus size={15} />
                  <span>{isId ? "Tambah Pos Biaya" : "Add Budget Item"}</span>
                </button>
              </div>
            </div>

            {/* Receipt Items */}
            {isLoadingData ? (
              <div className="py-12 text-center text-xs text-[#9CA3AF]">
                <Loader2 size={24} className="animate-spin text-[#F97316] mx-auto mb-2" />
                <span>{isId ? "Memuat rincian acuan biaya..." : "Loading cost reference details..."}</span>
              </div>
            ) : categories.length === 0 ? (
              <div className="text-center py-12 max-w-sm mx-auto space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto border border-orange-100">
                  <Wallet size={22} />
                </div>
                <h4 className="text-sm font-bold text-[#1F2937]">
                  {isId ? "Belum Ada Pos Biaya Acuan" : "No Reference Cost Items Yet"}
                </h4>
                <p className="text-xs text-[#6B7280] leading-relaxed">
                  {isId
                    ? "Tambahkan pos biaya seperti Tiket, Penginapan, Makan, Wisata, atau Oleh-oleh sebagai acuan patungan tiap member."
                    : "Add cost items such as Tickets, Accommodation, Meals, Tours, or Souvenirs as a cost-sharing reference for each member."}
                </p>
                <button
                  type="button"
                  onClick={handleOpenAddCategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Plus size={14} />
                  <span>{isId ? "Tambah Pos Pertama" : "Add First Item"}</span>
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
                              title={isId ? "Edit pos biaya" : "Edit cost item"}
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
                              title={isId ? "Hapus pos biaya" : "Delete cost item"}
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
                        {isId ? "Catatan / Pesan Saran di Bawah Total" : "Note / Suggestion Below Total"}
                      </label>
                      <input
                        type="text"
                        value={budgetNotesInput}
                        onChange={(e) => setBudgetNotesInput(e.target.value)}
                        placeholder={
                          isId
                            ? "Contoh: Bawa Rp1-1,5 jt biar santai, jangan pas-pasan."
                            : "Example: Bring Rp 1–1.5M extra so you're comfortable."
                        }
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
                          <span>{isId ? "Simpan Pesan" : "Save Note"}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsEditingNotes(false);
                            setBudgetNotesInput(selectedTrip.budget_notes || summary?.budget_notes || "");
                          }}
                          className="px-3 py-1.5 rounded-lg text-gray-500 hover:bg-gray-100 text-xs font-medium cursor-pointer"
                        >
                          {isId ? "Batal" : "Cancel"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3 text-xs sm:text-sm text-[#4B5563]">
                      <p className="leading-relaxed">
                        {selectedTrip.budget_notes || summary?.budget_notes || (
                          <span className="italic text-gray-400">
                            {isId
                              ? 'Belum ada pesan saran di bawah total (klik edit untuk menambahkan pesan seperti: "Bawa Rp1-1,5 jt biar santai, jangan pas-pasan.")'
                              : 'No note added below total yet (click edit to add a message such as: "Bring Rp 1–1.5M extra for comfort.")'}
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
                        {isId ? "Edit Pesan" : "Edit Note"}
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
                  <span>{isId ? "Catatan Pengeluaran Pribadi" : "Personal Expense Log"}</span>
                  <span className="text-xs font-semibold px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                    {expenses.length}
                  </span>
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {isId
                    ? "Catatan pengeluaran pribadimu selama perjalanan (dokumentasi mandiri)."
                    : "Your personal expense log during the trip (personal tracking)."}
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
                    <option value="all">
                      {isId ? "Semua Kategori" : "All Categories"} ({expenses.length})
                    </option>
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
                  <span>{isId ? "Catat Pengeluaran" : "Record Expense"}</span>
                </button>
              </div>
            </div>

            {/* Expenses List Table / Cards */}
            {isLoadingData ? (
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 shadow-2xs animate-pulse text-center">
                <Loader2 size={24} className="animate-spin text-[#F97316] mx-auto mb-2" />
                <p className="text-xs text-[#6B7280]">
                  {isId ? "Memuat daftar transaksi..." : "Loading transaction list..."}
                </p>
              </div>
            ) : filteredExpenses.length === 0 ? (
              /* Empty State Expenses */
              <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 text-center max-w-lg mx-auto shadow-2xs">
                <div className="w-12 h-12 rounded-xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-3 border border-orange-100">
                  <Receipt size={22} />
                </div>
                <h4 className="text-sm font-bold text-[#1F2937] mb-1">
                  {isId ? "Belum Ada Transaksi Tercatat" : "No Transactions Recorded Yet"}
                </h4>
                <p className="text-xs text-[#6B7280] mb-4 max-w-sm mx-auto leading-relaxed">
                  {categories.length === 0
                    ? isId
                      ? "Tambahkan kategori anggaran terlebih dahulu sebelum mencatat transaksi pengeluaran."
                      : "Please add a budget category first before recording expense transactions."
                    : selectedCategoryFilter !== "all"
                      ? isId
                        ? "Tidak ada transaksi pengeluaran yang sesuai dengan kategori yang dipilih."
                        : "No expense transactions match the selected category."
                      : isId
                        ? "Mulai catat transaksi pengeluaran pribadimu selama perjalanan seperti tiket, hotel, atau makanan."
                        : "Start recording your personal trip expenses such as tickets, hotels, or meals."}
                </p>
                {categories.length > 0 && selectedCategoryFilter === "all" && (
                  <button
                    type="button"
                    onClick={() => handleOpenAddExpense()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>{isId ? "Catat Pengeluaran Pertama" : "Record First Expense"}</span>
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
                        <th className="py-3 px-4">{isId ? "Tanggal" : "Date"}</th>
                        <th className="py-3 px-4">{isId ? "Deskripsi" : "Description"}</th>
                        <th className="py-3 px-4">{isId ? "Kategori" : "Category"}</th>
                        <th className="py-3 px-4 text-right">{isId ? "Nominal" : "Amount"}</th>
                        <th className="py-3 px-4 text-right">{isId ? "Aksi" : "Actions"}</th>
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
                              <span>{exp.category_name || (isId ? "Kategori" : "Category")}</span>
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
                                title={isId ? "Edit Transaksi" : "Edit Transaction"}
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
                                title={isId ? "Hapus Transaksi" : "Delete Transaction"}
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
                <span>
                  {editingCategory
                    ? isId
                      ? "Edit Kategori Anggaran"
                      : "Edit Budget Category"
                    : isId
                      ? "Tambah Kategori Anggaran"
                      : "Add Budget Category"}
                </span>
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
                  {isId ? "Kategori Anggaran Master" : "Master Budget Category"} <span className="text-red-500">*</span>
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
                      {isId ? "-- Pilih Kategori Anggaran Master --" : "-- Select Master Budget Category --"}
                    </option>
                    {/* If editing an existing category whose master is inactive, allow displaying it */}
                    {editingCategory &&
                      editingCategory.master_budget_category_id &&
                      !masterCategories.some((mc) => mc.id === editingCategory.master_budget_category_id) && (
                        <option value={String(editingCategory.master_budget_category_id)}>
                          {editingCategory.category_name || editingCategory.name} ({isId ? "Nonaktif" : "Inactive"})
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
                          {mc.name}{" "}
                          {isAlreadyUsed
                            ? isId
                              ? "(Sudah ada di perjalanan ini)"
                              : "(Already added to this trip)"
                            : ""}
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
                  {isId ? "Pilih dari kategori anggaran standar sistem." : "Select from standard system budget categories."}
                </p>
              </div>

              {/* Allocated Amount */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Estimasi Acuan per Orang (Rp)" : "Estimated Reference per Person (Rp)"}{" "}
                  <span className="text-red-500">*</span>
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
                    placeholder={isId ? "Contoh: 160000" : "Example: 160000"}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                    required
                  />
                </div>
                {catAllocated && !isNaN(Number(catAllocated)) && Number(catAllocated) >= 0 && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    {isId ? "Pratinjau:" : "Preview:"}{" "}
                    <span className="font-bold text-[#1F2937]">{formatIDR(Number(catAllocated))}</span>
                  </p>
                )}
              </div>

              {/* Notes / Description */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Catatan / Keterangan (Opsional)" : "Notes / Description (Optional)"}
                </label>
                <input
                  type="text"
                  value={catNotes}
                  onChange={(e) => setCatNotes(e.target.value)}
                  placeholder={
                    isId
                      ? "Contoh: Tiket perjalanan pulang pergi, Alokasi makan 2 hari"
                      : "Example: Round-trip tickets, 2-day meal allowance"
                  }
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
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCat}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-all shadow-2xs disabled:opacity-50"
                >
                  {isSubmittingCat && <Loader2 size={14} className="animate-spin" />}
                  <span>
                    {isSubmittingCat
                      ? isId
                        ? "Menyimpan..."
                        : "Saving..."
                      : isId
                        ? "Simpan Kategori"
                        : "Save Category"}
                  </span>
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
                <span>
                  {editingExpense
                    ? isId
                      ? "Edit Pengeluaran Pribadi"
                      : "Edit Personal Expense"
                    : isId
                      ? "Catat Pengeluaran Pribadi"
                      : "Record Personal Expense"}
                </span>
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
                  {isId ? "Deskripsi Pengeluaran" : "Expense Description"} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder={isId ? "Contoh: Tiket Pesawat PP Jakarta-Bali" : "Example: Round-trip Flight Jakarta-Bali"}
                  maxLength={255}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                  required
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Kategori Anggaran" : "Budget Category"} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={expCategoryId}
                    onChange={(e) => setExpCategoryId(e.target.value)}
                    className="w-full appearance-none pl-3.5 pr-10 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all cursor-pointer"
                    required
                  >
                    <option value="" disabled>
                      {isId ? "-- Pilih Kategori Anggaran --" : "-- Select Budget Category --"}
                    </option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({isId ? "Alokasi" : "Allocation"}: {formatIDR(c.allocated_amount)}/{isId ? "org" : "person"})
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
                  {isId ? "Nominal Pengeluaran (Rp)" : "Expense Amount (Rp)"} <span className="text-red-500">*</span>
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
                    placeholder={isId ? "Contoh: 350000" : "Example: 350000"}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-gray-50 border border-[#E5E7EB] rounded-xl text-xs sm:text-sm font-semibold text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:bg-white transition-all"
                    required
                  />
                </div>
                {expAmount && !isNaN(Number(expAmount)) && Number(expAmount) > 0 && (
                  <p className="text-[11px] text-gray-500 mt-1">
                    {isId ? "Pratinjau:" : "Preview:"}{" "}
                    <span className="font-bold text-[#1F2937]">{formatIDR(Number(expAmount))}</span>
                  </p>
                )}
              </div>

              {/* Date */}
              <div>
                <label className="block text-xs font-bold text-[#374151] mb-1.5">
                  {isId ? "Tanggal Transaksi" : "Transaction Date"} <span className="text-red-500">*</span>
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
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingExp}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs font-semibold transition-all shadow-2xs disabled:opacity-50"
                >
                  {isSubmittingExp && <Loader2 size={14} className="animate-spin" />}
                  <span>
                    {isSubmittingExp
                      ? isId
                        ? "Menyimpan..."
                        : "Saving..."
                      : isId
                        ? "Simpan Pengeluaran"
                        : "Save Expense"}
                  </span>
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
              <h3 className="text-base font-bold text-[#1F2937]">
                {isId ? "Hapus Kategori Anggaran?" : "Delete Budget Category?"}
              </h3>
              <p className="text-xs text-[#6B7280] mt-1.5">
                {isId ? "Apakah Anda yakin ingin menghapus kategori " : "Are you sure you want to delete category "}
                <span className="font-bold text-[#1F2937]">&ldquo;{catToDelete.name}&rdquo;</span>?
              </p>
              <p className="text-[11px] text-amber-700 bg-amber-50 rounded-lg p-2 mt-2.5 border border-amber-200">
                {isId
                  ? "Catatan: Kategori yang masih memiliki transaksi pengeluaran tidak dapat dihapus demi menjaga integritas data."
                  : "Note: Categories that still have recorded expense transactions cannot be deleted to preserve data integrity."}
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
                {isId ? "Batal" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleDeleteCategory}
                disabled={isDeletingCat}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50"
              >
                {isDeletingCat && <Loader2 size={14} className="animate-spin" />}
                <span>
                  {isDeletingCat
                    ? isId
                      ? "Menghapus..."
                      : "Deleting..."
                    : isId
                      ? "Ya, Hapus Kategori"
                      : "Yes, Delete Category"}
                </span>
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
              <h3 className="text-base font-bold text-[#1F2937]">
                {isId ? "Hapus Pengeluaran?" : "Delete Expense?"}
              </h3>
              <p className="text-xs text-[#6B7280] mt-1.5">
                {isId ? "Hapus transaksi " : "Delete transaction "}
                <span className="font-bold text-[#1F2937]">&ldquo;{expToDelete.description}&rdquo;</span>{" "}
                {isId ? "senilai " : "worth "}
                <span className="font-bold text-[#1F2937]">{formatIDR(Number(expToDelete.amount))}</span>?
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1">
                {isId ? "Tindakan ini tidak dapat dibatalkan." : "This action cannot be undone."}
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
                {isId ? "Batal" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleDeleteExpense}
                disabled={isDeletingExp}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-2xs transition-colors disabled:opacity-50"
              >
                {isDeletingExp && <Loader2 size={14} className="animate-spin" />}
                <span>
                  {isDeletingExp
                    ? isId
                      ? "Menghapus..."
                      : "Deleting..."
                    : isId
                      ? "Ya, Hapus Transaksi"
                      : "Yes, Delete Transaction"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
