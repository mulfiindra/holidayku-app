"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  Compass,
  PlusCircle,
  Search,
  Filter,
  Calendar,
  MapPin,
  Clock,
  MoreVertical,
  Edit2,
  Trash2,
  Eye,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  X,
  User,
  Users,
  Copy,
  Check,
  Tag,
  AlertCircle,
  ChevronDown,
  Plus,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import type { Trip } from "@/lib/trips";
import type { TripMember } from "@/lib/members";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";
import { LocationAutocomplete } from "@/components/ui/LocationAutocomplete";

export default function ManageTripsPage() {
  const { showToast } = useToast();
  const { locale } = useLocale();
  const isId = locale === "id";
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "solo" | "group">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "ongoing" | "upcoming" | "past">("all");

  // Modals state
  const [selectedTripForDetail, setSelectedTripForDetail] = useState<Trip | null>(null);
  const [selectedTripForEdit, setSelectedTripForEdit] = useState<Trip | null>(null);
  const [selectedTripForDelete, setSelectedTripForDelete] = useState<Trip | null>(null);

  // Members state inside detail modal
  const [tripMembers, setTripMembers] = useState<TripMember[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);

  // Edit form state
  const [editName, setEditName] = useState("");
  const [editDestination, setEditDestination] = useState("");
  const [editType, setEditType] = useState<"solo" | "group">("solo");
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  // Delete state
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const fetchMembersForTrip = async (tripId: string) => {
    setIsLoadingMembers(true);
    setMemberError(null);
    try {
      const res = await fetch(`/api/trips/${tripId}/members`);
      const data = await res.json();
      if (res.ok && data.status === "success") {
        setTripMembers(data.data || []);
      } else {
        setTripMembers([]);
      }
    } catch (err) {
      console.error("[Fetch Members Error]", err);
    } finally {
      setIsLoadingMembers(false);
    }
  };

  const handleOpenDetail = (trip: Trip) => {
    setSelectedTripForDetail(trip);
    fetchMembersForTrip(trip.id);
  };

  const handleAddMemberToTrip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTripForDetail) return;
    const trimmed = newMemberName.trim();
    if (!trimmed) {
      setMemberError(isId ? "Nama anggota wajib diisi." : "Member name is required.");
      return;
    }
    if (trimmed.length < 2 || trimmed.length > 100) {
      setMemberError(isId ? "Nama anggota harus antara 2 hingga 100 karakter." : "Member name must be between 2 and 100 characters.");
      return;
    }

    setIsAddingMember(true);
    setMemberError(null);
    try {
      const res = await fetch(`/api/trips/${selectedTripForDetail.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        setMemberError(data.message || (isId ? "Gagal menambahkan anggota." : "Failed to add member."));
      } else {
        setNewMemberName("");
        showToast({
          type: "success",
          title: isId ? "Anggota Ditambahkan" : "Member Added",
          message: isId
            ? `${trimmed} berhasil ditambahkan dengan kode: ${data.data?.member_code}`
            : `${trimmed} added successfully with code: ${data.data?.member_code}`,
        });
        fetchMembersForTrip(selectedTripForDetail.id);
      }
    } catch (err) {
      setMemberError(isId ? "Terjadi gangguan koneksi saat menambahkan anggota." : "Connection error while adding member.");
    } finally {
      setIsAddingMember(false);
    }
  };

  const handleToggleMemberStatus = async (memberId: string, currentStatus: "active" | "inactive") => {
    if (!selectedTripForDetail) return;
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    try {
      const res = await fetch(`/api/trips/${selectedTripForDetail.id}/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        showToast({
          type: "info",
          title: isId ? "Status Diperbarui" : "Status Updated",
          message: isId
            ? `Status anggota berhasil diubah menjadi ${newStatus === "active" ? "Aktif" : "Nonaktif"}.`
            : `Member status updated to ${newStatus === "active" ? "Active" : "Inactive"}.`,
        });
        fetchMembersForTrip(selectedTripForDetail.id);
      }
    } catch (err) {
      console.error("[Toggle Member Status Error]", err);
    }
  };

  const handleDeleteMemberFromTrip = async (memberId: string, memberName: string) => {
    if (!selectedTripForDetail) return;
    try {
      const res = await fetch(`/api/trips/${selectedTripForDetail.id}/members/${memberId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.status === "success") {
        showToast({
          type: "success",
          title: isId ? "Anggota Dihapus" : "Member Removed",
          message: isId ? `${memberName} berhasil dihapus dari perjalanan.` : `${memberName} removed from trip.`,
        });
        fetchMembersForTrip(selectedTripForDetail.id);
      } else {
        showToast({
          type: "error",
          title: isId ? "Gagal Menghapus Anggota" : "Failed to Remove Member",
          message: data.message || (isId ? "Tidak dapat menghapus anggota." : "Unable to remove member."),
        });
      }
    } catch (err) {
      console.error("[Delete Member Error]", err);
    }
  };

  const fetchTrips = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const res = await fetch("/api/trips", {
        headers: { "Cache-Control": "no-cache" },
      });
      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        setFetchError(data.message || (isId ? "Gagal memuat daftar perjalanan." : "Failed to load trip list."));
        setTrips([]);
      } else {
        setTrips(data.data || []);
      }
    } catch (err) {
      console.error("[Manage Trips Fetch Error]", err);
      setFetchError(isId ? "Tidak dapat terhubung ke server. Pastikan API berjalan." : "Unable to connect to server. Please ensure the API is running.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, []);

  // Filtered trips
  const filteredTrips = useMemo(() => {
    const todayStr = new Date().toISOString().split("T")[0];

    return trips.filter((trip) => {
      // Search
      const matchesSearch =
        trip.trip_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        trip.destination.toLowerCase().includes(searchQuery.toLowerCase()) ||
        trip.trip_code.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      // Type filter
      if (typeFilter !== "all" && trip.trip_type !== typeFilter) return false;

      // Status filter
      const s = String(trip.start_date).split("T")[0];
      const e = String(trip.end_date).split("T")[0];
      if (statusFilter === "upcoming" && todayStr >= s) return false;
      if (statusFilter === "past" && todayStr <= e) return false;
      if (statusFilter === "ongoing" && !(todayStr >= s && todayStr <= e)) return false;

      return true;
    });
  }, [trips, searchQuery, typeFilter, statusFilter]);

  // Open Edit Modal
  const handleOpenEdit = (trip: Trip) => {
    // If opening a different trip, load that trip's data.
    // If opening the same trip previously closed, preserve any edited drafts!
    if (selectedTripForEdit?.id !== trip.id) {
      setSelectedTripForEdit(trip);
      setEditName(trip.trip_name);
      setEditDestination(trip.destination);
      setEditType(trip.trip_type);
      setEditStartDate(String(trip.start_date).split("T")[0]);
      setEditEndDate(String(trip.end_date).split("T")[0]);
      setEditDescription(trip.description || "");
    }
    setEditError(null);
  };

  // Submit Edit Form
  const handleSubmitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTripForEdit) return;

    if (!editName.trim()) {
      setEditError(isId ? "Nama perjalanan wajib diisi." : "Trip name is required.");
      return;
    }
    if (!editDestination.trim()) {
      setEditError(isId ? "Destinasi utama wajib diisi." : "Main destination is required.");
      return;
    }
    if (!editStartDate || !editEndDate) {
      setEditError(isId ? "Tanggal mulai dan tanggal selesai wajib ditentukan." : "Start date and end date are required.");
      return;
    }
    if (editEndDate < editStartDate) {
      setEditError(isId ? "Tanggal selesai tidak boleh lebih awal dari tanggal mulai." : "End date cannot be earlier than start date.");
      return;
    }

    setIsEditing(true);
    setEditError(null);

    try {
      const res = await fetch(`/api/trips/${selectedTripForEdit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripName: editName.trim(),
          destination: editDestination.trim(),
          tripType: editType,
          startDate: editStartDate,
          endDate: editEndDate,
          description: editDescription.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        const msg = data.message || (isId ? "Gagal memperbarui perjalanan." : "Failed to update trip.");
        setEditError(msg);
        showToast({
          type: "error",
          title: isId ? "Gagal Memperbarui" : "Failed to Update",
          message: msg,
          duration: 4000,
        });
        setIsEditing(false);
        return;
      }

      const updatedTripName = editName.trim();
      setSelectedTripForEdit(null);
      showToast({
        type: "success",
        title: isId ? "Perjalanan Berhasil Diperbarui!" : "Trip Updated Successfully!",
        message: isId
          ? `Rincian perjalanan "${updatedTripName}" berhasil disimpan.`
          : `Trip details for "${updatedTripName}" have been saved.`,
        duration: 4000,
      });
      await fetchTrips();
    } catch (err) {
      console.error("[Edit Trip Error]", err);
      showToast({
        type: "error",
        title: isId ? "Gagal Memperbarui" : "Failed to Update",
        message: isId ? "Terjadi kesalahan jaringan saat menyimpan perubahan." : "Network error while saving changes.",
        duration: 4000,
      });
    } finally {
      setIsEditing(false);
    }
  };

  // Submit Permanent Deletion
  const handleConfirmDelete = async () => {
    if (!selectedTripForDelete) return;

    setIsDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch(`/api/trips/${selectedTripForDelete.id}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok || data.status !== "success") {
        const msg = data.message || (isId ? "Gagal menghapus perjalanan." : "Failed to delete trip.");
        setDeleteError(msg);
        showToast({
          type: "error",
          title: isId ? "Gagal Menghapus" : "Failed to Delete",
          message: msg,
          duration: 4000,
        });
        setIsDeleting(false);
        return;
      }

      const deletedTripName = selectedTripForDelete.trip_name;
      setSelectedTripForDelete(null);
      showToast({
        type: "success",
        title: isId ? "Perjalanan Berhasil Dihapus!" : "Trip Deleted Successfully!",
        message: isId
          ? `Perjalanan "${deletedTripName}" telah dihapus secara permanen.`
          : `Trip "${deletedTripName}" has been permanently deleted.`,
        duration: 4000,
      });
      await fetchTrips();
    } catch (err) {
      console.error("[Delete Trip Error]", err);
      setDeleteError(isId ? "Terjadi kesalahan jaringan." : "Network error occurred.");
      showToast({
        type: "error",
        title: isId ? "Gagal Menghapus" : "Failed to Delete",
        message: isId ? "Terjadi kesalahan jaringan saat menghapus perjalanan." : "Network error while deleting trip.",
        duration: 4000,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyCode = (code: string, label?: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    showToast({
      type: "success",
      title: isId ? "Kode Berhasil Disalin" : "Code Copied",
      message: label
        ? isId
          ? `Kode akses ${label} (${code}) berhasil disalin!`
          : `Access code for ${label} (${code}) copied!`
        : isId
          ? `Trip Code "${code}" telah disalin ke clipboard!`
          : `Trip Code "${code}" copied to clipboard!`,
      duration: 2500,
    });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const formatDateRange = (s: string, e: string) => {
    try {
      const sDate = new Date(s);
      const eDate = new Date(e);
      const dateLocale = isId ? "id-ID" : "en-US";
      const sFormatted = sDate.toLocaleDateString(dateLocale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      const eFormatted = eDate.toLocaleDateString(dateLocale, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
      return `${sFormatted} - ${eFormatted}`;
    } catch {
      return `${s} - ${e}`;
    }
  };

  const getTripStatus = (s: string, e: string) => {
    const todayStr = new Date().toISOString().split("T")[0];
    const sIso = String(s).split("T")[0];
    const eIso = String(e).split("T")[0];

    if (todayStr < sIso) {
      return { key: "upcoming", label: isId ? "Mendatang" : "Upcoming", color: "bg-blue-50 text-blue-700 border-blue-200" };
    }
    if (todayStr > eIso) {
      return { key: "past", label: isId ? "Selesai" : "Completed", color: "bg-gray-100 text-gray-600 border-gray-200" };
    }
    return { key: "ongoing", label: isId ? "Sedang Berlangsung" : "Ongoing", color: "bg-emerald-50 text-emerald-700 border-emerald-200" };
  };

  return (
    <div className="space-y-6">

      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-[#E5E7EB]">
        <div>
          <h2 className="text-xl font-bold text-[#1F2937] flex items-center gap-2.5">
            <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
              <Compass size={20} />
            </span>
            {isId ? "Kelola Perjalanan" : "Manage Trips"}
          </h2>
          <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
            {isId
              ? "Lihat daftar perjalanan aktif, periksa kode perjalanan, dan kelola rincian liburanmu."
              : "View active trips, check trip codes, and manage your holiday details."}
          </p>
        </div>

        <Link
          href="/dashboard/create-trip"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs sm:text-sm transition-all shadow-xs self-start sm:self-center"
        >
          <PlusCircle size={16} />
          <span>{isId ? "Buat Trip Baru" : "Create New Trip"}</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isId
                ? "Cari perjalanan berdasarkan nama, destinasi, atau Trip Code..."
                : "Search trips by name, destination, or Trip Code..."
            }
            className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] placeholder-[#9CA3AF] focus:outline-none focus:border-[#F97316] transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filters Comboboxes */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          {/* Type Filter Combobox */}
          <div className="relative min-w-[145px] sm:min-w-[160px] flex-1 sm:flex-none">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none">
              <User size={15} />
            </div>
            <select
              id="type-filter"
              aria-label={isId ? "Filter berdasarkan jenis perjalanan" : "Filter by trip type"}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as "all" | "solo" | "group")}
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] font-medium appearance-none focus:outline-none focus:border-[#F97316] transition-colors cursor-pointer shadow-2xs hover:border-gray-300"
            >
              <option value="all">{isId ? "Semua Jenis" : "All Types"}</option>
              <option value="solo">Solo Trip</option>
              <option value="group">Group Trip</option>
            </select>
            <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none" />
          </div>

          {/* Status Filter Combobox */}
          <div className="relative min-w-[185px] sm:min-w-[210px] flex-1 sm:flex-none">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none">
              <Calendar size={15} />
            </div>
            <select
              id="status-filter"
              aria-label={isId ? "Filter berdasarkan status perjalanan" : "Filter by trip status"}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as "all" | "ongoing" | "upcoming" | "past")}
              className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] font-medium appearance-none focus:outline-none focus:border-[#F97316] transition-colors cursor-pointer shadow-2xs hover:border-gray-300"
            >
              <option value="all">{isId ? "Semua Status" : "All Statuses"}</option>
              <option value="ongoing">{isId ? "Sedang Berlangsung" : "Ongoing"}</option>
              <option value="upcoming">{isId ? "Mendatang" : "Upcoming"}</option>
              <option value="past">{isId ? "Selesai" : "Completed"}</option>
            </select>
            <ChevronDown size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Content Area */}
      {isLoading ? (
        /* Loading Skeletons */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs animate-pulse space-y-4"
            >
              <div className="flex justify-between items-center">
                <div className="h-5 w-24 bg-gray-200 rounded-md" />
                <div className="h-5 w-16 bg-gray-200 rounded-md" />
              </div>
              <div className="h-6 w-3/4 bg-gray-200 rounded-md" />
              <div className="h-4 w-1/2 bg-gray-200 rounded-md" />
              <div className="h-4 w-full bg-gray-200 rounded-md" />
              <div className="pt-3 border-t border-gray-100 flex justify-between items-center">
                <div className="h-8 w-20 bg-gray-200 rounded-lg" />
                <div className="h-8 w-20 bg-gray-200 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : fetchError ? (
        /* Error State */
        <div className="bg-red-50 rounded-2xl border border-red-200 p-8 text-center max-w-lg mx-auto">
          <AlertCircle size={32} className="text-red-500 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-red-900 mb-1">
            {isId ? "Gagal Memuat Data Perjalanan" : "Failed to Load Trip Data"}
          </h3>
          <p className="text-xs text-red-700 mb-4">{fetchError}</p>
          <button
            onClick={fetchTrips}
            className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors"
          >
            {isId ? "Coba Lagi" : "Try Again"}
          </button>
        </div>
      ) : filteredTrips.length === 0 ? (
        /* Empty State */
        <div className="bg-white rounded-2xl border border-[#E5E7EB] p-8 sm:p-12 text-center max-w-xl mx-auto shadow-2xs">
          <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#F97316] flex items-center justify-center mx-auto mb-4 border border-orange-100">
            <Compass size={28} />
          </div>
          <h3 className="text-base font-bold text-[#1F2937] mb-1.5">
            {trips.length === 0
              ? isId
                ? "Belum Ada Perjalanan Tersimpan"
                : "No Saved Trips Yet"
              : isId
                ? "Tidak Ada Perjalanan yang Cocok"
                : "No Matching Trips Found"}
          </h3>
          <p className="text-xs sm:text-sm text-[#6B7280] max-w-sm mx-auto leading-relaxed mb-6">
            {trips.length === 0
              ? isId
                ? "Kamu belum membuat perjalanan apapun. Mulai dengan membuat perjalanan pertama untuk mengelola jadwal, transportasi, dan anggaranmu."
                : "You haven't created any trips yet. Start by creating your first trip to manage your schedule, transportation, and budget."
              : isId
                ? "Coba sesuaikan kata kunci pencarian atau ubah filter jenis dan status perjalanan."
                : "Try adjusting your search keywords or changing the trip type and status filters."}
          </p>

          {trips.length === 0 ? (
            <Link
              href="/dashboard/create-trip"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold transition-all shadow-xs"
            >
              <PlusCircle size={16} />
              <span>{isId ? "Buat Perjalanan Pertama" : "Create First Trip"}</span>
            </Link>
          ) : (
            <button
              onClick={() => {
                setSearchQuery("");
                setTypeFilter("all");
                setStatusFilter("all");
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold transition-all"
            >
              {isId ? "Reset Filter" : "Reset Filters"}
            </button>
          )}
        </div>
      ) : (
        /* Trips Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTrips.map((trip) => {
            const status = getTripStatus(trip.start_date, trip.end_date);
            return (
              <div
                key={trip.id}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Card Header: Type Badge & Status */}
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                        trip.trip_type === "solo"
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-purple-50 text-purple-800 border-purple-200"
                      }`}
                    >
                      {trip.trip_type === "solo" ? <User size={12} /> : <Users size={12} />}
                      <span>{trip.trip_type === "solo" ? "Solo Trip" : "Group Trip"}</span>
                    </span>

                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${status.color}`}
                    >
                      {status.key === "ongoing" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      )}
                      <span>{status.label}</span>
                    </span>
                  </div>

                  {/* Trip Name & Destination */}
                  <h3 className="text-base font-bold text-[#1F2937] leading-snug line-clamp-1 mb-1">
                    {trip.trip_name}
                  </h3>
                  <p className="text-xs text-[#6B7280] flex items-center gap-1 mb-3">
                    <MapPin size={13} className="text-[#9CA3AF] shrink-0" />
                    <span className="line-clamp-1">{trip.destination}</span>
                  </p>

                  {/* Date range */}
                  <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 flex items-center gap-2 text-xs text-[#4B5563] mb-3">
                    <Calendar size={14} className="text-[#F97316] shrink-0" />
                    <span className="font-medium text-[11px] sm:text-xs">
                      {formatDateRange(trip.start_date, trip.end_date)}
                    </span>
                  </div>

                  {/* Description preview if present */}
                  {trip.description && (
                    <p className="text-xs text-[#6B7280] line-clamp-2 leading-relaxed mb-3">
                      {trip.description}
                    </p>
                  )}
                </div>

                {/* Footer section: Trip Code & Action Buttons */}
                <div className="pt-3 border-t border-[#F3F4F6] mt-2 space-y-3">
                  {/* Trip Code Display */}
                  <div className="flex items-center justify-between bg-white border border-[#E5E7EB] px-2.5 py-1.5 rounded-lg">
                    <div className="flex items-center gap-1.5">
                      <Tag size={12} className="text-[#EA580C]" />
                      <span className="text-[11px] text-[#9A3412] font-medium">Trip Code:</span>
                      <span className="text-xs font-mono font-bold text-[#C2410C]">
                        {trip.trip_code}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(trip.trip_code)}
                      title={isId ? "Salin Trip Code" : "Copy Trip Code"}
                      className="text-[#EA580C] hover:text-[#C2410C] p-1 rounded-md hover:bg-orange-100 transition-colors"
                    >
                      {copiedCode === trip.trip_code ? <Check size={13} /> : <Copy size={13} />}
                    </button>
                  </div>

                  {/* Actions Buttons */}
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenDetail(trip)}
                      className="py-1.5 px-2 rounded-lg bg-gray-50 hover:bg-gray-100 text-[#4B5563] text-xs font-semibold transition-colors flex items-center justify-center gap-1 border border-gray-200 cursor-pointer"
                    >
                      <Eye size={13} />
                      <span>{isId ? "Detail" : "Details"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(trip)}
                      className="py-1.5 px-2 rounded-lg bg-gray-50 hover:bg-gray-100 text-[#4B5563] text-xs font-semibold transition-colors flex items-center justify-center gap-1 border border-gray-200 cursor-pointer"
                    >
                      <Edit2 size={13} />
                      <span>{isId ? "Edit" : "Edit"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedTripForDelete(trip)}
                      className="py-1.5 px-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors flex items-center justify-center gap-1 border border-red-200 cursor-pointer"
                    >
                      <Trash2 size={13} />
                      <span>{isId ? "Hapus" : "Delete"}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Detail Modal ──────────────────────────────────────────────────────── */}
      {selectedTripForDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs animate-in fade-in cursor-pointer"
          onClick={() => setSelectedTripForDetail(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
                  <Compass size={18} />
                </span>
                <h3 className="text-base font-bold text-[#1F2937]">
                  {isId ? "Detail Perjalanan" : "Trip Details"}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTripForDetail(null)}
                className="text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div>
                <span className="text-[#9CA3AF] block mb-0.5">
                  {isId ? "Nama Perjalanan" : "Trip Name"}
                </span>
                <span className="text-sm font-bold text-[#1F2937]">
                  {selectedTripForDetail.trip_name}
                </span>
              </div>

              <div>
                <span className="text-[#9CA3AF] block mb-0.5">
                  {isId ? "Destinasi Utama" : "Main Destination"}
                </span>
                <span className="text-xs font-semibold text-[#1F2937] flex items-center gap-1">
                  <MapPin size={13} className="text-[#F97316]" />
                  {selectedTripForDetail.destination}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100">
                  <span className="text-[#9CA3AF] block mb-0.5 text-[11px]">
                    {isId ? "Jenis Perjalanan" : "Trip Type"}
                  </span>
                  <span className="font-bold text-[#1F2937] uppercase tracking-wide text-xs">
                    {selectedTripForDetail.trip_type === "solo" ? "Solo Trip" : "Group Trip"}
                  </span>
                </div>

                <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-100">
                  <span className="text-[#9A3412] block mb-0.5 text-[11px]">Trip Code</span>
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-[#C2410C] text-xs">
                      {selectedTripForDetail.trip_code}
                    </span>
                    <button
                      onClick={() => handleCopyCode(selectedTripForDetail.trip_code)}
                      className="text-[#EA580C] hover:text-[#C2410C] cursor-pointer"
                      title={isId ? "Salin Trip Code" : "Copy Trip Code"}
                    >
                      {copiedCode === selectedTripForDetail.trip_code ? (
                        <Check size={13} />
                      ) : (
                        <Copy size={13} />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <span className="text-[#9CA3AF] block mb-0.5">
                  {isId ? "Jadwal Perjalanan" : "Trip Schedule"}
                </span>
                <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-100 flex items-center gap-2">
                  <Calendar size={14} className="text-[#F97316]" />
                  <span className="font-medium text-[#1F2937]">
                    {formatDateRange(
                      selectedTripForDetail.start_date,
                      selectedTripForDetail.end_date
                    )}
                  </span>
                </div>
              </div>

              {selectedTripForDetail.description && (
                <div>
                  <span className="text-[#9CA3AF] block mb-0.5">
                    {isId ? "Deskripsi Singkat" : "Short Description"}
                  </span>
                  <p className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-[#4B5563] leading-relaxed">
                    {selectedTripForDetail.description}
                  </p>
                </div>
              )}

              {/* ── Anggota Perjalanan & Kode Akses ──────────────────────── */}
              <div className="pt-3 border-t border-gray-100 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Users size={15} className="text-[#F97316]" />
                    <span className="font-bold text-[#1F2937] text-xs">
                      {isId
                        ? `Anggota Perjalanan & Kode Akses (${tripMembers.length})`
                        : `Trip Members & Access Codes (${tripMembers.length})`}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#6B7280]">
                    {isId
                      ? "Bagikan kode akses unik ke masing-masing anggota"
                      : "Share unique access codes with each member"}
                  </span>
                </div>

                {isLoadingMembers ? (
                  <div className="py-4 flex items-center justify-center gap-2 text-xs text-[#9CA3AF]">
                    <Loader2 size={14} className="animate-spin text-[#F97316]" />
                    <span>{isId ? "Memuat daftar anggota..." : "Loading member list..."}</span>
                  </div>
                ) : tripMembers.length === 0 ? (
                  <div className="p-3 rounded-xl bg-gray-50 border border-gray-100 text-center text-gray-500 text-xs">
                    {isId
                      ? "Belum ada anggota yang terdaftar pada perjalanan ini."
                      : "No members registered for this trip yet."}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {tripMembers.map((member) => (
                      <div
                        key={member.id}
                        className="p-2.5 rounded-xl border border-gray-100 bg-gray-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-full bg-white text-[#E5E7EB] font-bold text-xs flex items-center justify-center shrink-0">
                            {member.name.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-semibold text-[#1F2937] text-xs truncate">
                                {member.name}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                                  member.role === "admin"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-blue-100 text-blue-800"
                                }`}
                              >
                                {member.role === "admin" ? "Admin" : "Member"}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-medium ${
                                  member.status === "active"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-gray-200 text-gray-600"
                                }`}
                              >
                                {member.status === "active"
                                  ? isId
                                    ? "Aktif"
                                    : "Active"
                                  : isId
                                    ? "Nonaktif"
                                    : "Inactive"}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Member code and copy button */}
                        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                          {member.member_code ? (
                            <div className="flex items-center gap-1 bg-white border border-gray-200 px-2 py-1 rounded-lg">
                              <span className="font-mono text-[11px] font-bold text-[#EA580C]">
                                {member.member_code}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyCode(member.member_code, member.name)}
                                title={isId ? `Salin kode akses ${member.name}` : `Copy access code for ${member.name}`}
                                className="text-gray-400 hover:text-[#EA580C] p-0.5 cursor-pointer"
                              >
                                {copiedCode === member.member_code ? (
                                  <Check size={12} className="text-emerald-600" />
                                ) : (
                                  <Copy size={12} />
                                )}
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400 italic">
                              {isId ? "Admin Pembuat" : "Trip Creator"}
                            </span>
                          )}

                          {member.role !== "admin" && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleToggleMemberStatus(member.id, member.status)}
                                className={`text-[10px] px-1.5 py-1 rounded-md border font-medium transition-colors cursor-pointer ${
                                  member.status === "active"
                                    ? "border-gray-200 text-gray-500 hover:bg-gray-100"
                                    : "border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                                }`}
                              >
                                {member.status === "active"
                                  ? isId
                                    ? "Nonaktifkan"
                                    : "Deactivate"
                                  : isId
                                    ? "Aktifkan"
                                    : "Activate"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteMemberFromTrip(member.id, member.name)}
                                className="text-gray-400 hover:text-red-500 p-1 rounded-md transition-colors cursor-pointer"
                                title={isId ? "Hapus anggota" : "Remove member"}
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Inline form to add another member to this trip */}
                <form onSubmit={handleAddMemberToTrip} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    disabled={isAddingMember}
                    value={newMemberName}
                    onChange={(e) => {
                      setNewMemberName(e.target.value);
                      if (memberError) setMemberError(null);
                    }}
                    placeholder={isId ? "Tambah anggota baru (contoh: Siti)..." : "Add new member (e.g., Sarah)..."}
                    className="flex-1 px-3 py-1.5 text-xs bg-white border border-[#E5E7EB] rounded-lg text-[#1F2937] placeholder-[#9CA3AF] focus:border-[#F97316] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isAddingMember}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg transition-colors flex items-center gap-1 disabled:opacity-50 shrink-0 cursor-pointer"
                  >
                    {isAddingMember ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Plus size={13} />
                    )}
                    <span>{isId ? "Tambah" : "Add"}</span>
                  </button>
                </form>
                {memberError && (
                  <p className="text-[11px] text-red-600 flex items-center gap-1">
                    <AlertCircle size={11} />
                    <span>{memberError}</span>
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-[#9CA3AF]">
                <span>{isId ? "Dibuat pada:" : "Created on:"}</span>
                <span>
                  {new Date(selectedTripForDetail.created_at).toLocaleDateString(isId ? "id-ID" : "en-US", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  const trip = selectedTripForDetail;
                  setSelectedTripForDetail(null);
                  setSelectedTripForDelete(trip);
                }}
                className="px-3 py-2 rounded-xl text-red-600 hover:bg-red-50 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 size={13} />
                <span>{isId ? "Hapus Trip" : "Delete Trip"}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTripForDetail(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#374151] font-semibold text-xs transition-colors cursor-pointer"
                >
                  {isId ? "Tutup" : "Close"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const trip = selectedTripForDetail;
                    setSelectedTripForDetail(null);
                    handleOpenEdit(trip);
                  }}
                  className="px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Edit2 size={13} />
                  <span>{isId ? "Edit Trip" : "Edit Trip"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Modal ────────────────────────────────────────────────────────── */}
      {selectedTripForEdit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs animate-in fade-in cursor-pointer"
          onClick={() => !isEditing && setSelectedTripForEdit(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-orange-100 text-[#EA580C]">
                  <Edit2 size={18} />
                </span>
                <h3 className="text-base font-bold text-[#1F2937]">
                  {isId ? "Edit Perjalanan" : "Edit Trip"}
                </h3>
              </div>
              <button
                onClick={() => !isEditing && setSelectedTripForEdit(null)}
                disabled={isEditing}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-red-700">
                <AlertCircle size={14} className="shrink-0" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitEdit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-[#374151] mb-1">
                  {isId ? "Nama Perjalanan" : "Trip Name"} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={isEditing}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#374151] mb-1">
                  {isId ? "Destinasi Utama" : "Main Destination"} <span className="text-red-500">*</span>
                </label>
                <LocationAutocomplete
                  value={editDestination}
                  onChange={setEditDestination}
                  selectField="displayName"
                  disabled={isEditing}
                  required
                  placeholder={isId ? "Contoh: Bali, Indonesia" : "Example: Bali, Indonesia"}
                />
              </div>

              <div>
                <label className="block font-semibold text-[#374151] mb-1">
                  {isId ? "Jenis Perjalanan" : "Trip Type"}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={isEditing}
                    onClick={() => setEditType("solo")}
                    className={`p-2.5 rounded-xl border text-center font-semibold text-xs transition-all ${
                      editType === "solo"
                        ? "border-[#F97316] bg-orange-50 text-[#EA580C]"
                        : "border-gray-200 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    Solo Trip
                  </button>
                  <button
                    type="button"
                    disabled={isEditing}
                    onClick={() => setEditType("group")}
                    className={`p-2.5 rounded-xl border text-center font-semibold text-xs transition-all ${
                      editType === "group"
                        ? "border-[#F97316] bg-orange-50 text-[#EA580C]"
                        : "border-gray-200 text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    Group Trip
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    {isId ? "Tanggal Mulai" : "Start Date"} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    disabled={isEditing}
                    value={editStartDate}
                    onChange={(e) => setEditStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#374151] mb-1">
                    {isId ? "Tanggal Selesai" : "End Date"} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    disabled={isEditing}
                    value={editEndDate}
                    onChange={(e) => setEditEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#374151] mb-1">
                  {isId ? "Deskripsi Singkat (Opsional)" : "Short Description (Optional)"}
                </label>
                <textarea
                  rows={3}
                  disabled={isEditing}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder={isId ? "Catatan tambahan..." : "Additional notes..."}
                  className="w-full px-3.5 py-2 text-xs sm:text-sm bg-white border border-[#E5E7EB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                />
              </div>

              <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isEditing}
                  onClick={() => setSelectedTripForEdit(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs transition-colors"
                >
                  {isId ? "Batal" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={isEditing}
                  className="px-4 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white font-semibold text-xs transition-colors flex items-center gap-1.5 disabled:bg-orange-300"
                >
                  {isEditing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>{isId ? "Menyimpan..." : "Saving..."}</span>
                    </>
                  ) : (
                    <span>{isId ? "Simpan Perubahan" : "Save Changes"}</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Explicit Permanent Delete Confirmation Modal ──────────────────────── */}
      {selectedTripForDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-2xs animate-in fade-in cursor-pointer"
          onClick={() => !isDeleting && setSelectedTripForDelete(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-3 rounded-2xl bg-red-100 text-red-600 shrink-0">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#1F2937]">
                  {isId ? "Hapus Perjalanan Permanen?" : "Delete Trip Permanently?"}
                </h3>
                <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
                  {isId ? "Konfirmasi penghapusan untuk perjalanan:" : "Confirm deletion for trip:"}
                </p>
                <p className="text-xs font-bold text-red-600 mt-0.5">
                  &ldquo;{selectedTripForDelete.trip_name}&rdquo; ({selectedTripForDelete.destination})
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 leading-relaxed space-y-1">
              <p className="font-semibold text-red-900">
                {isId ? "Perhatian: Tindakan ini permanen!" : "Warning: This action is permanent!"}
              </p>
              <p>
                {isId
                  ? "Seluruh data terkait perjalanan ini termasuk itinerary, transportasi, checklist, anggaran, dan catatan akan dihapus secara permanen dari basis data dan tidak dapat dikembalikan."
                  : "All data associated with this trip including itinerary, transportation, checklist, budget, and notes will be permanently deleted from the database and cannot be recovered."}
              </p>
            </div>

            {deleteError && (
              <p className="text-xs text-red-600 flex items-center gap-1">
                <AlertCircle size={14} />
                <span>{deleteError}</span>
              </p>
            )}

            <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setSelectedTripForDelete(null)}
                className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs transition-colors"
              >
                {isId ? "Batal" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-xs disabled:bg-red-300 disabled:cursor-not-allowed"
              >
                {isDeleting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>{isId ? "Menghapus..." : "Deleting..."}</span>
                  </>
                ) : (
                  <>
                    <Trash2 size={14} />
                    <span>{isId ? "Ya, Hapus Permanen" : "Yes, Delete Permanently"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
