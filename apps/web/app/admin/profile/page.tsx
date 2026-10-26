/* eslint-disable @next/next/no-img-element */
"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Calendar,
  Lock,
  Camera,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Eye,
  EyeOff,
  ShieldCheck,
  Save,
  Clock,
  KeyRound,
  RefreshCw,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role?: string;
  avatarUrl: string | null;
  createdAt?: string;
  created_at?: string;
  updatedAt?: string;
  updated_at?: string;
}

export default function AdminProfilePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile data state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Name State
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  // Avatar Upload State
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [deletingAvatar, setDeletingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Load Profile on Mount
  const loadProfile = async () => {
    setLoadingProfile(true);
    setProfileError(null);
    try {
      const res = await fetch("/api/users/me", { cache: "no-store" });
      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        setProfileError(data.message || "Gagal memuat informasi profil.");
        return;
      }

      setProfile(data.user);
      setNameInput(data.user.name || "");
    } catch (err) {
      console.error("[Profile Fetch Error]", err);
      setProfileError("Gagal terhubung ke server untuk memuat profil.");
    } finally {
      setLoadingProfile(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  // Format Date
  const formatRegistrationDate = (dateString?: string) => {
    if (!dateString) return "-";
    try {
      const date = new Date(dateString);
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
    } catch {
      return dateString;
    }
  };

  // ── Save Name Handler ──────────────────────────────────────────────────────
  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);

    const trimmed = nameInput.trim();
    if (!trimmed) {
      setNameError("Nama lengkap tidak boleh kosong.");
      return;
    }

    if (trimmed.length < 2 || trimmed.length > 100) {
      setNameError("Nama lengkap harus memiliki panjang 2 hingga 100 karakter.");
      return;
    }

    setSavingName(true);

    try {
      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setNameError(data.message || "Gagal menyimpan perubahan nama.");
        return;
      }

      setProfile((prev) => (prev ? { ...prev, name: trimmed } : null));
      showToast({
        type: "success",
        title: "Nama Diperbarui",
        message: "Nama lengkap akun admin berhasil disimpan.",
      });
      router.refresh();
    } catch (err) {
      console.error("[Save Name Error]", err);
      setNameError("Gagal terhubung ke server saat memperbarui nama.");
    } finally {
      setSavingName(false);
    }
  };

  // ── Avatar Handlers ────────────────────────────────────────────────────────
  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAvatarError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 2 MB)
    const MAX_SIZE = 2 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setAvatarError("Ukuran file terlalu besar. Maksimum ukuran foto adalah 2 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Validate type
    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      setAvatarError("Format file tidak didukung. Harap pilih gambar JPEG, PNG, atau WebP.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setSelectedAvatarFile(file);
    const objectUrl = URL.createObjectURL(file);
    setAvatarPreviewUrl(objectUrl);
  };

  const handleCancelAvatarPreview = () => {
    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setAvatarError(null);
  };

  const handleSaveAvatar = async () => {
    if (!selectedAvatarFile) return;

    setUploadingAvatar(true);
    setAvatarError(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedAvatarFile);

      const res = await fetch("/api/users/me/avatar", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setAvatarError(data.message || "Gagal mengunggah foto profil.");
        return;
      }

      setProfile((prev) => (prev ? { ...prev, avatarUrl: data.avatarUrl } : null));
      handleCancelAvatarPreview();
      showToast({
        type: "success",
        title: "Foto Profil Diperbarui",
        message: "Foto profil Anda berhasil diunggah.",
      });
      router.refresh();
    } catch (err) {
      console.error("[Upload Avatar Error]", err);
      setAvatarError("Gagal terhubung ke server saat mengunggah foto.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAvatar = async () => {
    if (!window.confirm("Hapus foto profil dan kembali ke avatar inisial?")) {
      return;
    }

    setDeletingAvatar(true);
    setAvatarError(null);

    try {
      const res = await fetch("/api/users/me/avatar", {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setAvatarError(data.message || "Gagal menghapus foto profil.");
        return;
      }

      setProfile((prev) => (prev ? { ...prev, avatarUrl: null } : null));
      handleCancelAvatarPreview();
      showToast({
        type: "success",
        title: "Foto Profil Dihapus",
        message: "Foto profil berhasil dihapus.",
      });
      router.refresh();
    } catch (err) {
      console.error("[Delete Avatar Error]", err);
      setAvatarError("Gagal terhubung ke server saat menghapus foto.");
    } finally {
      setDeletingAvatar(false);
    }
  };

  // ── Password Change Handler ────────────────────────────────────────────────
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Semua kolom kata sandi wajib diisi.");
      return;
    }

    if (newPassword.length < 8) {
      setPasswordError("Kata sandi baru minimal 8 karakter.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setSavingPassword(true);

    try {
      const res = await fetch("/api/users/me/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setPasswordError(data.message || "Gagal mengubah kata sandi.");
        return;
      }

      // Success
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast({
        type: "success",
        title: "Kata Sandi Berhasil Diubah",
        message: "Kata sandi akun Administrator Anda telah berhasil diperbarui.",
      });
    } catch (err) {
      console.error("[Change Password Error]", err);
      setPasswordError("Gagal terhubung ke server saat mengubah kata sandi.");
    } finally {
      setSavingPassword(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-500">
        <Loader2 className="w-8 h-8 animate-spin text-[#0D7A5F] mb-3" />
        <p className="text-sm font-medium">Memuat informasi profil akun...</p>
      </div>
    );
  }

  if (profileError && !profile) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center max-w-lg mx-auto mt-12">
        <AlertCircle className="w-10 h-10 text-rose-500 mx-auto mb-3" />
        <h3 className="text-base font-bold text-rose-900 mb-1">Gagal Memuat Profil</h3>
        <p className="text-sm text-rose-700 mb-4">{profileError}</p>
        <button
          onClick={loadProfile}
          className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl text-sm font-semibold hover:bg-rose-700 transition"
        >
          <RefreshCw className="w-4 h-4" /> Coba Lagi
        </button>
      </div>
    );
  }

  const activeAvatar = avatarPreviewUrl || profile?.avatarUrl;

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <User className="w-6 h-6 text-[#0D7A5F]" />
            Profil Saya
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Kelola identitas, foto profil, dan kata sandi akun Administrator Aplikasi.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-50 text-purple-700 border border-purple-200 shadow-sm">
            <ShieldCheck className="w-4 h-4" />
            Admin Aplikasi
          </span>
        </div>
      </div>

      {/* Grid: 2 Columns on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Avatar & Account Meta (1 col) */}
        <div className="space-y-6">
          {/* Avatar Card */}
          <div className="bg-white rounded-3xl p-6 border border-[#EFEAE2] shadow-sm text-center">
            <div className="relative inline-block mx-auto mb-4">
              <div className="w-24 h-24 rounded-full bg-[#0D7A5F]/10 text-[#0D7A5F] font-extrabold text-3xl flex items-center justify-center border-2 border-[#0D7A5F]/20 overflow-hidden shadow-inner">
                {activeAvatar ? (
                  <img
                    src={activeAvatar}
                    alt={profile?.name || "Avatar"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  profile?.name?.charAt(0).toUpperCase() || "A"
                )}
              </div>

              {/* Camera icon button to trigger file input */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute bottom-0 right-0 p-2 rounded-full bg-[#0D7A5F] text-white hover:bg-[#0A5C47] shadow-md transition"
                title="Pilih foto baru"
              >
                <Camera className="w-4 h-4" />
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarFileSelect}
                className="hidden"
              />
            </div>

            <h3 className="font-bold text-base text-slate-900">{profile?.name}</h3>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{profile?.email}</p>

            {/* Avatar Error */}
            {avatarError && (
              <p className="text-xs text-rose-600 bg-rose-50 p-2 rounded-xl border border-rose-200 mt-3">
                {avatarError}
              </p>
            )}

            {/* Avatar Preview Actions */}
            {selectedAvatarFile && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelAvatarPreview}
                  disabled={uploadingAvatar}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleSaveAvatar}
                  disabled={uploadingAvatar}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0D7A5F] text-white rounded-xl text-xs font-semibold hover:bg-[#0A5C47] transition disabled:opacity-50"
                >
                  {uploadingAvatar && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan Foto
                </button>
              </div>
            )}

            {/* Delete Avatar Option */}
            {!selectedAvatarFile && profile?.avatarUrl && (
              <button
                type="button"
                onClick={handleDeleteAvatar}
                disabled={deletingAvatar}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Foto
              </button>
            )}
          </div>

          {/* Account Metadata Card */}
          <div className="bg-white rounded-3xl p-6 border border-[#EFEAE2] shadow-sm space-y-4">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Informasi Akun
            </h4>

            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400">Email Utama (Login)</p>
                  <p className="font-semibold text-slate-800 font-mono">{profile?.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400">Hak Akses Sistem</p>
                  <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 mt-0.5">
                    Administrator Aplikasi
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-slate-400">Terdaftar Sejak</p>
                  <p className="font-semibold text-slate-800">
                    {formatRegistrationDate(profile?.createdAt || profile?.created_at)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Name & Password Form (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section: Ubah Nama Lengkap */}
          <div className="bg-white rounded-3xl p-6 md:p-7 border border-[#EFEAE2] shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Nama Lengkap</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Nama yang akan ditampilkan pada dashboard dan riwayat log aktivitas.
              </p>
            </div>

            {nameError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{nameError}</span>
              </div>
            )}

            <form onSubmit={handleSaveName} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nama Lengkap Administrator <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Nama lengkap..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingName || nameInput.trim() === profile?.name}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#0D7A5F] text-white rounded-xl text-xs md:text-sm font-semibold hover:bg-[#0A5C47] transition disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                >
                  {savingName ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  Simpan Nama
                </button>
              </div>
            </form>
          </div>

          {/* Section: Ubah Kata Sandi */}
          <div className="bg-white rounded-3xl p-6 md:p-7 border border-[#EFEAE2] shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
              <KeyRound className="w-5 h-5 text-[#0D7A5F]" />
              <div>
                <h3 className="text-base font-bold text-slate-900">Ubah Kata Sandi</h3>
                <p className="text-xs text-slate-500">
                  Perbarui kata sandi akun untuk menjaga keamanan akses dashboard admin.
                </p>
              </div>
            </div>

            {passwordError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              {/* Current Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Kata Sandi Saat Ini <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPassword ? "text" : "password"}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Masukkan kata sandi saat ini"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showCurrentPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Kata Sandi Baru <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showNewPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Konfirmasi Kata Sandi Baru <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-xs md:text-sm font-semibold hover:bg-slate-800 transition disabled:opacity-40 shadow-sm"
                >
                  {savingPassword ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  Perbarui Kata Sandi
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
