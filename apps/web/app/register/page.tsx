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
import { useLocale } from "@/context/LocaleContext";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

interface FieldErrors {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

function RegisterForm() {
  const router = useRouter();
  const { locale, dict } = useLocale();
  const strings = dict.auth;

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
    <div className="min-h-screen bg-[#FFFBF8] dark:bg-gray-950 flex flex-col justify-between px-4 py-8 transition-colors duration-200">
      {/* Top Header */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#6B7280] dark:text-gray-400 hover:text-[#F97316] dark:hover:text-[#F97316] transition-colors"
        >
          <ArrowLeft size={16} />
          {strings.back}
        </Link>

        {/* Global Controls */}
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeSwitcher />
        </div>
      </div>

      {/* Main Register Card */}
      <div className="max-w-md w-full mx-auto my-auto py-6">
        <div className="bg-white dark:bg-gray-900 rounded-2xl border border-[#E5E7EB] dark:border-gray-800 shadow-sm p-6 sm:p-8 transition-colors">
          {/* Logo & Heading */}
          <div className="text-center mb-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-bold text-2xl text-[#1F2937] dark:text-white mb-3"
            >
              <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#F97316] text-white shadow-xs">
                <MapPin size={18} />
              </span>
              <span>
                Holiday<span className="text-[#F97316]">ku</span>
              </span>
            </Link>
            <h1 className="text-xl font-bold text-[#1F2937] dark:text-white">{strings.title}</h1>
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-gray-400 mt-1">
              {strings.subtitle}
            </p>
          </div>

          {/* Feedback: General Error Banner */}
          {generalError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs sm:text-sm rounded-xl"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500 dark:text-red-400" />
              <span>{generalError}</span>
            </div>
          )}

          {/* Feedback: Success Indicator */}
          {success && (
            <div
              role="status"
              className="mb-5 flex flex-col gap-1 p-3.5 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-300 text-xs sm:text-sm rounded-xl"
            >
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 size={18} className="shrink-0 text-green-600 dark:text-green-400" />
                <span>{strings.successMsg}</span>
              </div>
              <p className="text-[11px] text-green-700 dark:text-green-400 pl-6.5">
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
                className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
              >
                {strings.nameLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF] dark:text-gray-500">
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
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-gray-800 border rounded-xl text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 transition-all focus:outline-none focus:ring-2 disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed ${
                    fieldErrors.name
                      ? "border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500/20"
                      : "border-[#D1D5DB] dark:border-gray-700 focus:border-[#F97316] focus:ring-[#F97316]/20"
                  }`}
                />
              </div>
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.name}</p>
              )}
            </div>

            {/* 2. Email Field */}
            <div>
              <label
                htmlFor="register-email"
                className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
              >
                {strings.emailLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF] dark:text-gray-500">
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
                  className={`w-full pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-gray-800 border rounded-xl text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 transition-all focus:outline-none focus:ring-2 disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed ${
                    fieldErrors.email
                      ? "border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500/20"
                      : "border-[#D1D5DB] dark:border-gray-700 focus:border-[#F97316] focus:ring-[#F97316]/20"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.email}</p>
              )}
            </div>

            {/* 3. Password Field */}
            <div>
              <label
                htmlFor="register-password"
                className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
              >
                {strings.passwordLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF] dark:text-gray-500">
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
                  className={`w-full pl-10 pr-11 py-2.5 text-sm bg-white dark:bg-gray-800 border rounded-xl text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 transition-all focus:outline-none focus:ring-2 disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed ${
                    fieldErrors.password
                      ? "border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500/20"
                      : "border-[#D1D5DB] dark:border-gray-700 focus:border-[#F97316] focus:ring-[#F97316]/20"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? strings.hidePassword : strings.showPassword}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] dark:text-gray-400 hover:text-[#4B5563] dark:hover:text-gray-200 transition-colors focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">{fieldErrors.password}</p>
              )}
            </div>

            {/* 4. Confirm Password Field */}
            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
              >
                {strings.confirmPasswordLabel} <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF] dark:text-gray-500">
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
                  className={`w-full pl-10 pr-11 py-2.5 text-sm bg-white dark:bg-gray-800 border rounded-xl text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 transition-all focus:outline-none focus:ring-2 disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed ${
                    fieldErrors.confirmPassword
                      ? "border-red-300 dark:border-red-800 focus:border-red-500 focus:ring-red-500/20"
                      : "border-[#D1D5DB] dark:border-gray-700 focus:border-[#F97316] focus:ring-[#F97316]/20"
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
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#9CA3AF] dark:text-gray-400 hover:text-[#4B5563] dark:hover:text-gray-200 transition-colors focus:outline-none cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600 dark:text-red-400">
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
          <div className="mt-6 pt-5 border-t border-[#E5E7EB] dark:border-gray-800 text-center">
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-gray-400">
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
        <p className="text-center text-xs text-[#9CA3AF] dark:text-gray-500 mt-6">
          © {new Date().getFullYear()} Holidayku. All rights reserved.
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
        <div className="min-h-screen bg-[#FFFBF8] dark:bg-gray-950 flex items-center justify-center">
          <Loader2 className="animate-spin text-[#F97316]" size={32} />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
