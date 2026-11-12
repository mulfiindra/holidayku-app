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
  Edit2,
  X,
  Save,
  Globe,
  Palette,
  Sun,
  Moon,
  Monitor,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";
import { useTheme } from "@/context/ThemeContext";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { locale, setLocale, dict } = useLocale();
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Profile data state
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Edit Name State
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);

  // Avatar Upload State
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [deletingAvatar, setDeletingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Fetch Profile on Mount
  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const res = await fetch("/api/users/me", { cache: "no-store" });
        const data = await res.json();
        if (ignore) return;

        if (!res.ok || data.status !== "success") {
          if (res.status === 401) {
            router.replace("/login");
            return;
          }
          setProfileError(data.message || "Gagal memuat informasi profil.");
          setLoadingProfile(false);
          return;
        }

        setProfile(data.user);
        setNameInput(data.user.name || "");
      } catch (err) {
        if (!ignore) {
          console.error("[Profile Fetch Error]", err);
          setProfileError("Gagal terhubung ke server untuk memuat profil.");
        }
      } finally {
        if (!ignore) {
          setLoadingProfile(false);
        }
      }
    }

    load();

    return () => {
      ignore = true;
    };
  }, [router]);

  const reloadProfile = async () => {
    try {
      setLoadingProfile(true);
      setProfileError(null);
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
      console.error("[Profile Reload Error]", err);
      setProfileError("Gagal terhubung ke server untuk memuat profil.");
    } finally {
      setLoadingProfile(false);
    }
  };

  // ── Format Registration Date ───────────────────────────────────────────────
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

  // ── Edit Name Handlers ─────────────────────────────────────────────────────
  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setNameError(null);
    setNameSuccess(null);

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
      setIsEditingName(false);
      setNameSuccess("Nama lengkap berhasil diperbarui!");
      showToast({
        type: "success",
        title: "Profil Diperbarui",
        message: "Nama lengkap Anda berhasil disimpan.",
        duration: 4000,
      });
      router.refresh();
      setTimeout(() => setNameSuccess(null), 4000);
    } catch (err) {
      console.error("[Save Name Error]", err);
      setNameError("Gagal terhubung ke server saat memperbarui nama.");
      showToast({
        type: "error",
        title: "Gagal Menyimpan Nama",
        message: "Gagal terhubung ke server saat memperbarui nama.",
        duration: 4000,
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleCancelEditName = () => {
    setIsEditingName(false);
    setNameInput(profile?.name || "");
    setNameError(null);
  };

  // ── Avatar Handlers ────────────────────────────────────────────────────────
  const handleAvatarFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAvatarError(null);
    setAvatarSuccess(null);

    const file = e.target.files?.[0];
    if (!file) return;

    // Validate size (max 2 MB)
    const MAX_SIZE = 2 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setAvatarError("Ukuran file terlalu besar. Maksimum ukuran foto adalah 2 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Validate extension / type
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
    setAvatarSuccess(null);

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
      setAvatarSuccess("Foto profil berhasil diperbarui!");
      showToast({
        type: "success",
        title: "Foto Profil Diperbarui",
        message: "Foto profil Anda berhasil diunggah dan diperbarui.",
        duration: 4000,
      });
      router.refresh();
      setTimeout(() => setAvatarSuccess(null), 4000);
    } catch (err) {
      console.error("[Upload Avatar Error]", err);
      setAvatarError("Gagal terhubung ke server saat mengunggah foto.");
      showToast({
        type: "error",
        title: "Gagal Mengunggah Foto",
        message: "Gagal terhubung ke server saat mengunggah foto.",
        duration: 4000,
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAvatar = async () => {
    if (!window.confirm("Apakah Anda yakin ingin menghapus foto profil dan kembali ke avatar bawaan?")) {
      return;
    }

    setDeletingAvatar(true);
    setAvatarError(null);
    setAvatarSuccess(null);

    try {
      const res = await fetch("/api/users/me/avatar", {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setAvatarError(data.message || "Gagal menghapus foto profil.");
        showToast({
          type: "error",
          title: "Gagal Menghapus Foto",
          message: data.message || "Gagal menghapus foto profil.",
          duration: 4000,
        });
        return;
      }

      setProfile((prev) => (prev ? { ...prev, avatarUrl: null } : null));
      handleCancelAvatarPreview();
      setAvatarSuccess("Foto profil berhasil dihapus.");
      showToast({
        type: "success",
        title: "Foto Profil Dihapus",
        message: "Foto profil berhasil dihapus dan kembali ke avatar inisial.",
        duration: 4000,
      });
      router.refresh();
      setTimeout(() => setAvatarSuccess(null), 4000);
    } catch (err) {
      console.error("[Delete Avatar Error]", err);
      setAvatarError("Gagal terhubung ke server saat menghapus foto.");
      showToast({
        type: "error",
        title: "Gagal Menghapus Foto",
        message: "Gagal terhubung ke server saat menghapus foto.",
        duration: 4000,
      });
    } finally {
      setDeletingAvatar(false);
    }
  };

  // ── Password Change Handlers ───────────────────────────────────────────────
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError("Semua field kata sandi wajib diisi.");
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

      // Success: clear password inputs
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSuccess("Kata sandi berhasil diubah! Sesi akun Anda tetap aman.");
      showToast({
        type: "success",
        title: "Kata Sandi Berhasil Diubah",
        message: "Kata sandi akun Anda berhasil diperbarui dan sesi saat ini tetap aman.",
        duration: 4500,
      });
      setTimeout(() => setPasswordSuccess(null), 5000);
    } catch (err) {
      console.error("[Change Password Error]", err);
      setPasswordError("Gagal terhubung ke server saat mengubah kata sandi.");
      showToast({
        type: "error",
        title: "Gagal Mengubah Sandi",
        message: "Gagal terhubung ke server saat mengubah kata sandi.",
        duration: 4000,
      });
    } finally {
      setSavingPassword(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <Loader2 className="animate-spin text-[#F97316] mb-3" size={36} />
        <p className="text-sm text-[#6B7280]">Memuat informasi profil akun...</p>
      </div>
    );
  }

  if (profileError && !profile) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-6 rounded-2xl flex items-start gap-3">
        <AlertCircle size={22} className="shrink-0 text-red-500 mt-0.5" />
        <div>
          <h3 className="text-sm font-semibold">Gagal Memuat Profil</h3>
          <p className="text-xs mt-1">{profileError}</p>
          <button
            onClick={reloadProfile}
            className="mt-3 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-medium transition-colors"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  const activeAvatar = avatarPreviewUrl || profile?.avatarUrl;

  return (
    <div className="space-y-6 max-w-4xl">
      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-[#1F2937]">Profil & Pengaturan Akun</h2>
        <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
          Kelola informasi identitas pribadi, foto profil, dan keamanan akun liburanmu.
        </p>
      </div>

      {/* Global Success / Error Feedback */}
      {nameSuccess && (
        <div className="flex items-center gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm rounded-xl">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          <span>{nameSuccess}</span>
        </div>
      )}
      {avatarSuccess && (
        <div className="flex items-center gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm rounded-xl">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          <span>{avatarSuccess}</span>
        </div>
      )}
      {passwordSuccess && (
        <div className="flex items-center gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm rounded-xl">
          <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
          <span>{passwordSuccess}</span>
        </div>
      )}

      {/* ── SECTION 1: ACCOUNT OVERVIEW & PHOTO ──────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xs p-6 sm:p-8">
        <h3 className="text-base font-bold text-[#1F2937] mb-6 flex items-center gap-2">
          <User size={18} className="text-[#F97316]" />
          Informasi Akun
        </h3>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6 pb-6 border-b border-[#F3F4F6]">
          {/* Avatar Display & Upload Controls */}
          <div className="relative group shrink-0">
            {activeAvatar ? (
              <img
                src={activeAvatar}
                alt={profile?.name || "Foto Profil"}
                className="w-24 h-24 rounded-full object-cover border-2 border-[#FDBA74] shadow-xs"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-[#FFEDD5] text-[#C2410C] font-bold text-3xl flex items-center justify-center border-2 border-[#FDBA74] shadow-xs">
                {profile?.name ? profile.name.charAt(0).toUpperCase() : "U"}
              </div>
            )}

            {/* Hidden native file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarFileSelect}
              className="hidden"
              id="avatar-upload"
            />
          </div>

          {/* Avatar Actions */}
          <div className="flex-1 space-y-2">
            <h4 className="text-sm font-semibold text-[#1F2937]">Foto Profil</h4>
            <p className="text-xs text-[#6B7280]">
              Format didukung: JPG, PNG, atau WebP. Ukuran file maksimal 2 MB.
            </p>

            {avatarError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg flex items-center gap-2">
                <AlertCircle size={14} className="shrink-0 text-red-500" />
                <span>{avatarError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {/* If previewing an uncommitted photo */}
              {avatarPreviewUrl ? (
                <>
                  <button
                    type="button"
                    onClick={handleSaveAvatar}
                    disabled={uploadingAvatar}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {uploadingAvatar ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Save size={13} />
                        <span>Simpan Foto</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelAvatarPreview}
                    disabled={uploadingAvatar}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[#4B5563] bg-[#F3F4F6] hover:bg-[#E5E7EB] transition-colors cursor-pointer"
                  >
                    <X size={13} />
                    <span>Batal</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#EA580C] bg-[#FFF7ED] border border-[#FDBA74] hover:bg-[#FFEDD5] transition-colors cursor-pointer"
                  >
                    <Camera size={14} />
                    <span>{profile?.avatarUrl ? "Ganti Foto" : "Unggah Foto"}</span>
                  </button>

                  {profile?.avatarUrl && (
                    <button
                      type="button"
                      onClick={handleDeleteAvatar}
                      disabled={deletingAvatar}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 bg-white border border-red-200 hover:bg-red-50 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {deletingAvatar ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          <span>Menghapus...</span>
                        </>
                      ) : (
                        <>
                          <Trash2 size={13} />
                          <span>Hapus Foto</span>
                        </>
                      )}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {/* ── User Details Grid ─────────────────────────────────────────── */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* 1. Full Name (Editable) */}
          <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#F3F4F6] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B7280] flex items-center gap-1.5">
                <User size={14} className="text-[#9CA3AF]" />
                Nama Lengkap
              </span>
              {!isEditingName && (
                <button
                  type="button"
                  onClick={() => setIsEditingName(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#F97316] hover:text-[#EA580C] transition-colors cursor-pointer"
                >
                  <Edit2 size={12} />
                  <span>Ubah</span>
                </button>
              )}
            </div>

            {isEditingName ? (
              <form onSubmit={handleSaveName} className="space-y-2 pt-1">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Masukkan nama lengkap"
                  disabled={savingName}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D1D5DB] rounded-lg text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20 disabled:bg-gray-100"
                />
                {nameError && <p className="text-xs text-red-600">{nameError}</p>}
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingName}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {savingName ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Save size={13} />
                        <span>Simpan</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEditName}
                    disabled={savingName}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium text-[#4B5563] bg-white border border-[#D1D5DB] hover:bg-[#F3F4F6] transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-sm font-semibold text-[#1F2937] pt-0.5">
                {profile?.name || "-"}
              </p>
            )}
          </div>

          {/* 2. Email Address (Read-only) */}
          <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#F3F4F6] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B7280] flex items-center gap-1.5">
                <Mail size={14} className="text-[#9CA3AF]" />
                Alamat Email
              </span>
              <span className="text-[10px] font-semibold tracking-wide uppercase px-2 py-0.5 rounded-md bg-gray-200 text-gray-700">
                Read-only
              </span>
            </div>
            <p className="text-sm font-semibold text-[#1F2937] pt-0.5">{profile?.email || "-"}</p>
            <p className="text-[11px] text-[#9CA3AF]">
              Email terdaftar digunakan sebagai identitas login utama.
            </p>
          </div>

          {/* 3. Registration Date (Read-only) */}
          <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#F3F4F6] space-y-2">
            <span className="text-xs font-semibold text-[#6B7280] flex items-center gap-1.5">
              <Calendar size={14} className="text-[#9CA3AF]" />
              Tanggal Bergabung
            </span>
            <p className="text-sm font-semibold text-[#1F2937] pt-0.5">
              {formatRegistrationDate(profile?.createdAt)}
            </p>
            <p className="text-[11px] text-[#9CA3AF]">Akun aktif terdaftar di Holidayku</p>
          </div>

          {/* 4. Account Security Status */}
          <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#F3F4F6] space-y-2">
            <span className="text-xs font-semibold text-[#6B7280] flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-emerald-600" />
              Keamanan Akun
            </span>
            <div className="flex items-center gap-2 pt-0.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Terautentikasi & Aman
              </span>
            </div>
            <p className="text-[11px] text-[#9CA3AF]">Kata sandi terenkripsi dengan aman</p>
          </div>
        </div>
      </div>

      {/* ── SECTION 2: CHANGE PASSWORD ───────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xs p-6 sm:p-8">
        <div className="mb-6">
          <h3 className="text-base font-bold text-[#1F2937] flex items-center gap-2">
            <Lock size={18} className="text-[#F97316]" />
            Ubah Kata Sandi
          </h3>
          <p className="text-xs text-[#6B7280] mt-1">
            Gunakan kombinasi minimal 8 karakter untuk menjaga keamanan akun Anda.
          </p>
        </div>

        {passwordError && (
          <div className="mb-5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-xl flex items-start gap-2.5">
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500" />
            <span>{passwordError}</span>
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
          {/* Current Password */}
          <div>
            <label
              htmlFor="current-password"
              className="block text-xs font-semibold text-[#374151] mb-1.5"
            >
              Kata Sandi Saat Ini <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                <Lock size={16} />
              </div>
              <input
                id="current-password"
                type={showCurrentPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Masukkan kata sandi saat ini"
                disabled={savingPassword}
                className="w-full pl-10 pr-11 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20 disabled:bg-gray-100"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                aria-label={showCurrentPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] hover:text-[#4B5563] transition-colors focus:outline-none cursor-pointer"
              >
                {showCurrentPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* New Password */}
          <div>
            <label
              htmlFor="new-password"
              className="block text-xs font-semibold text-[#374151] mb-1.5"
            >
              Kata Sandi Baru <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                <Lock size={16} />
              </div>
              <input
                id="new-password"
                type={showNewPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                disabled={savingPassword}
                className="w-full pl-10 pr-11 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20 disabled:bg-gray-100"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                aria-label={showNewPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] hover:text-[#4B5563] transition-colors focus:outline-none cursor-pointer"
              >
                {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm New Password */}
          <div>
            <label
              htmlFor="confirm-new-password"
              className="block text-xs font-semibold text-[#374151] mb-1.5"
            >
              Konfirmasi Kata Sandi Baru <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                <Lock size={16} />
              </div>
              <input
                id="confirm-new-password"
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulangi kata sandi baru"
                disabled={savingPassword}
                className="w-full pl-10 pr-11 py-2.5 text-sm bg-white border border-[#D1D5DB] rounded-xl text-[#1F2937] focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20 disabled:bg-gray-100"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] hover:text-[#4B5563] transition-colors focus:outline-none cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.99] transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-[#F97316] focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
          >
            {savingPassword ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                <span>Menyimpan Perubahan...</span>
              </>
            ) : (
              <span>Ubah Kata Sandi</span>
            )}
          </button>
        </form>
      </div>

      {/* ── SECTION 3: DISPLAY & LANGUAGE PREFERENCES ────────────────────── */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#E5E7EB] dark:border-gray-800 shadow-xs p-6 sm:p-8 transition-colors">
        <div className="mb-6">
          <h3 className="text-base font-bold text-[#1F2937] dark:text-white flex items-center gap-2">
            <Palette size={18} className="text-[#F97316]" />
            {locale === "id" ? "Preferensi Tampilan & Bahasa" : "Display & Language Preferences"}
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-gray-400 mt-1">
            {locale === "id"
              ? "Sesuaikan mode tema gelap/terang dan bahasa utama antarmuka aplikasi."
              : "Customize dark/light theme mode and primary interface language."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Theme Preference */}
          <div className="p-4 rounded-xl bg-[#F9FAFB] dark:bg-gray-800/60 border border-[#F3F4F6] dark:border-gray-700/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B7280] dark:text-gray-300 flex items-center gap-1.5">
                <Palette size={14} className="text-[#9CA3AF]" />
                {dict.common.theme}
              </span>
              <ThemeSwitcher />
            </div>
            <p className="text-xs text-[#6B7280] dark:text-gray-400">
              {locale === "id"
                ? "Pilih antara mode Terang, Gelap, atau Otomatis mengikuti preferensi sistem operasi."
                : "Choose between Light, Dark, or System mode matching your operating system."}
            </p>
          </div>

          {/* Language Preference */}
          <div className="p-4 rounded-xl bg-[#F9FAFB] dark:bg-gray-800/60 border border-[#F3F4F6] dark:border-gray-700/60 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#6B7280] dark:text-gray-300 flex items-center gap-1.5">
                <Globe size={14} className="text-[#9CA3AF]" />
                {dict.common.language}
              </span>
              <LanguageSwitcher />
            </div>
            <p className="text-xs text-[#6B7280] dark:text-gray-400">
              {locale === "id"
                ? "Beralih antara Bahasa Indonesia dan English secara instan."
                : "Switch instantly between Bahasa Indonesia and English."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
