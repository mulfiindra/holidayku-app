"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";

type Locale = "id" | "en";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const t = {
  id: {
    back: "Kembali ke Beranda",
    title: "Daftar Akun Holidayku",
    subtitle: "Mulai rencanakan dan kelola liburan impianmu sekarang.",
    nameLabel: "Nama Lengkap",
    namePlaceholder: "Misal: Budi Pratama",
    emailLabel: "Alamat Email",
    emailPlaceholder: "nama@example.com",
    passwordLabel: "Kata Sandi",
    passwordPlaceholder: "Minimal 8 karakter",
    confirmPasswordLabel: "Konfirmasi Kata Sandi",
    confirmPasswordPlaceholder: "Ulangi kata sandi",
    showPassword: "Lihat kata sandi",
    hidePassword: "Tutup kata sandi",
    registerButton: "Daftar Sekarang",
    registering: "Mendaftarkan akun...",
    hasAccount: "Sudah punya akun?",
    loginLink: "Masuk",
    errorRequired: "Field ini wajib diisi.",
    errorNameLength: "Nama lengkap harus memiliki panjang 2 hingga 100 karakter.",
    errorEmailInvalid: "Format alamat email tidak valid.",
    errorPasswordLength: "Kata sandi minimal 8 karakter.",
    errorPasswordMismatch: "Konfirmasi kata sandi tidak cocok.",
    successMsg: "Registrasi berhasil! Silakan login dengan akun yang telah dibuat.",
    redirecting: "Mengalihkan ke halaman login...",
  },
  en: {
    back: "Back to Home",
    title: "Create a Holidayku Account",
    subtitle: "Start planning and organizing your dream holidays today.",
    nameLabel: "Full Name",
    namePlaceholder: "e.g. John Doe",
    emailLabel: "Email Address",
    emailPlaceholder: "name@example.com",
    passwordLabel: "Password",
    passwordPlaceholder: "Minimum 8 characters",
    confirmPasswordLabel: "Confirm Password",
    confirmPasswordPlaceholder: "Re-enter your password",
    showPassword: "Show password",
    hidePassword: "Hide password",
    registerButton: "Create Account",
    registering: "Creating account...",
    hasAccount: "Already have an account?",
    loginLink: "Sign In",
    errorRequired: "This field is required.",
    errorNameLength: "Full name must be between 2 and 100 characters.",
    errorEmailInvalid: "Please enter a valid email address.",
    errorPasswordLength: "Password must be at least 8 characters long.",
    errorPasswordMismatch: "Passwords do not match.",
    successMsg: "Registration successful! Please sign in with your new account.",
    redirecting: "Redirecting to sign in page...",
  },
};

function RegisterForm() {
  const router = useRouter();

  const [locale, setLocale] = useState<Locale>("id");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const strings = t[locale];

  // Clean any search query in URL on mount
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const validate = (): boolean => {
    const errors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    // 1. Full name validation
    if (!trimmedName) {
      errors.name = strings.errorRequired;
    } else if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.name = strings.errorNameLength;
    }

    // 2. Email validation
    if (!trimmedEmail) {
      errors.email = strings.errorRequired;
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(trimmedEmail)) {
        errors.email = strings.errorEmailInvalid;
      }
    }

    // 3. Password validation (do not trim password)
    if (!password) {
      errors.password = strings.errorRequired;
    } else if (password.length < 8) {
      errors.password = strings.errorPasswordLength;
    }

    // 4. Confirm password validation
    if (!confirmPassword) {
      errors.confirmPassword = strings.errorRequired;
    } else if (password !== confirmPassword) {
      errors.confirmPassword = strings.errorPasswordMismatch;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validate()) {
      return;
    }

    setLoading(true);

    try {
      const trimmedName = name.trim();
      const trimmedEmail = email.trim();

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setGeneralError(
          data.message ||
            (locale === "id"
              ? "Gagal melakukan registrasi. Silakan coba kembali."
              : "Registration failed. Please try again.")
        );
        setLoading(false);
        return;
      }

      // Registration successful! Do NOT auto-login.
      setSuccess(true);
      setLoading(false);

      // Redirect user to login page with registered flag and email prefill
      setTimeout(() => {
        router.replace(
          `/login?registered=true&email=${encodeURIComponent(trimmedEmail)}`
        );
      }, 1200);
    } catch (err) {
      console.error("[Register Page Error]", err);
      setGeneralError(
        locale === "id"
          ? "Gagal terhubung ke server. Periksa koneksi internet atau coba beberapa saat lagi."
          : "Failed to connect to the server. Please check your connection and try again."
      );
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFBF8] flex flex-col justify-between px-4 py-8">
      {/* Top Header */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6B7280] hover:text-[#F97316] transition-colors"
        >
          <ArrowLeft size={16} />
          {strings.back}
        </Link>

        {/* Language selector */}
        <div className="flex items-center gap-1 text-xs font-medium bg-white px-2.5 py-1 rounded-full border border-[#E5E7EB] shadow-xs">
          <button
            type="button"
            onClick={() => setLocale("id")}
            className={`px-1.5 py-0.5 rounded transition-colors ${
              locale === "id"
                ? "text-[#F97316] font-bold"
                : "text-[#6B7280] hover:text-[#1F2937]"
            }`}
          >
            ID
          </button>
          <span className="text-[#E5E7EB]">|</span>
          <button
            type="button"
            onClick={() => setLocale("en")}
            className={`px-1.5 py-0.5 rounded transition-colors ${
              locale === "en"
                ? "text-[#F97316] font-bold"
                : "text-[#6B7280] hover:text-[#1F2937]"
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Main Register Card */}
      <div className="max-w-md w-full mx-auto my-auto">
        <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-sm p-6 sm:p-8">
          {/* Logo & Heading */}
          <div className="text-center mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-bold text-2xl text-[#1F2937] mb-3"
            >
              <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#F97316] text-white shadow-xs">
                <MapPin size={18} />
              </span>
              <span>
                Holiday<span className="text-[#F97316]">ku</span>
              </span>
            </Link>
            <h1 className="text-xl font-bold text-[#1F2937]">{strings.title}</h1>
            <p className="text-xs sm:text-sm text-[#6B7280] mt-1">
              {strings.subtitle}
            </p>
          </div>

          {/* Feedback: General Error Banner */}
          {generalError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm rounded-xl"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500" />
              <span>{generalError}</span>
            </div>
          )}

          {/* Feedback: Success Indicator */}
          {success && (
            <div
              role="status"
              className="mb-5 flex flex-col gap-1 p-3.5 bg-green-50 border border-green-200 text-green-800 text-xs sm:text-sm rounded-xl"
            >
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 size={18} className="shrink-0 text-green-600" />
                <span>{strings.successMsg}</span>
              </div>
              <p className="text-[11px] text-green-700 pl-6.5">
                {strings.redirecting}
              </p>
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* 1. Full Name Field */}
            <div>
              <label
                htmlFor="register-name"
                className="block text-xs font-semibold text-[#374151] mb-1.5"
              >
                {strings.nameLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                  <User size={16} />
                </div>
                <input
                  id="register-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (fieldErrors.name) {
                      setFieldErrors((prev) => ({ ...prev, name: undefined }));
                    }
                  }}
                  placeholder={strings.namePlaceholder}
                  disabled={loading || success}
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border rounded-xl text-[#1F2937] placeholder-[#9CA3AF] transition-all focus:outline-none focus:ring-2 disabled:bg-gray-50 disabled:cursor-not-allowed ${
                    fieldErrors.name
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "border-[#D1D5DB] focus:border-[#F97316] focus:ring-[#F97316]/20"
                  }`}
                />
              </div>
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.name}</p>
              )}
            </div>

            {/* 2. Email Field */}
            <div>
              <label
                htmlFor="register-email"
                className="block text-xs font-semibold text-[#374151] mb-1.5"
              >
                {strings.emailLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                  <Mail size={16} />
                </div>
                <input
                  id="register-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder={strings.emailPlaceholder}
                  disabled={loading || success}
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border rounded-xl text-[#1F2937] placeholder-[#9CA3AF] transition-all focus:outline-none focus:ring-2 disabled:bg-gray-50 disabled:cursor-not-allowed ${
                    fieldErrors.email
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "border-[#D1D5DB] focus:border-[#F97316] focus:ring-[#F97316]/20"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            {/* 3. Password Field */}
            <div>
              <label
                htmlFor="register-password"
                className="block text-xs font-semibold text-[#374151] mb-1.5"
              >
                {strings.passwordLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                  <Lock size={16} />
                </div>
                <input
                  id="register-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  placeholder={strings.passwordPlaceholder}
                  disabled={loading || success}
                  className={`w-full pl-10 pr-11 py-2.5 text-sm bg-white border rounded-xl text-[#1F2937] placeholder-[#9CA3AF] transition-all focus:outline-none focus:ring-2 disabled:bg-gray-50 disabled:cursor-not-allowed ${
                    fieldErrors.password
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "border-[#D1D5DB] focus:border-[#F97316] focus:ring-[#F97316]/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? strings.hidePassword : strings.showPassword}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] hover:text-[#4B5563] transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            {/* 4. Confirm Password Field */}
            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-xs font-semibold text-[#374151] mb-1.5"
              >
                {strings.confirmPasswordLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF]">
                  <Lock size={16} />
                </div>
                <input
                  id="register-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        confirmPassword: undefined,
                      }));
                    }
                  }}
                  placeholder={strings.confirmPasswordPlaceholder}
                  disabled={loading || success}
                  className={`w-full pl-10 pr-11 py-2.5 text-sm bg-white border rounded-xl text-[#1F2937] placeholder-[#9CA3AF] transition-all focus:outline-none focus:ring-2 disabled:bg-gray-50 disabled:cursor-not-allowed ${
                    fieldErrors.confirmPassword
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "border-[#D1D5DB] focus:border-[#F97316] focus:ring-[#F97316]/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword
                      ? strings.hidePassword
                      : strings.showPassword
                  }
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] hover:text-[#4B5563] transition-colors focus:outline-none"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || success}
              className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.99] transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-[#F97316] focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>{strings.registering}</span>
                </>
              ) : (
                <span>{strings.registerButton}</span>
              )}
            </button>
          </form>

          {/* Link to Login */}
          <div className="mt-6 pt-5 border-t border-[#E5E7EB] text-center">
            <p className="text-xs sm:text-sm text-[#6B7280]">
              {strings.hasAccount}{" "}
              <Link
                href="/login"
                className="font-semibold text-[#F97316] hover:text-[#EA580C] transition-colors"
              >
                {strings.loginLink}
              </Link>
            </p>
          </div>
        </div>

        {/* Footer info */}
        <p className="text-center text-xs text-[#9CA3AF] mt-6">
          © 2026 Holidayku. All rights reserved.
        </p>
      </div>

      <div className="h-4" />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFFBF8] flex items-center justify-center">
          <Loader2 className="animate-spin text-[#F97316]" size={32} />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
