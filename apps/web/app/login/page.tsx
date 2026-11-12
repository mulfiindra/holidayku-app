"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  MapPin,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  AlertCircle,
  Loader2,
  CheckCircle2,
  Copy,
  Check,
  Compass,
  ShieldCheck,
} from "lucide-react";
import { useLocale } from "@/context/LocaleContext";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { locale, dict } = useLocale();
  const strings = dict.auth;

  const isRegistered = searchParams.get("registered") === "true";
  const prefilledEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [showRegisteredNotice, setShowRegisteredNotice] = useState(isRegistered);
  const [copiedType, setCopiedType] = useState<"trip" | "admin" | null>(null);

  // Ensure query string from browser history is cleanly removed
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.search) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const handleUseAccount = (type: "trip" | "admin") => {
    const cred =
      type === "trip"
        ? { email: "admin@holidayku.dev", password: "admin123456" }
        : { email: "appadmin@holidayku.dev", password: "Admin@12345" };

    setEmail(cred.email);
    setPassword(cred.password);
    setErrorMessage(null);
    setShowRegisteredNotice(false);

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(`${cred.email} / ${cred.password}`).catch(() => {});
    }

    setCopiedType(type);
    setTimeout(() => {
      setCopiedType((prev) => (prev === type ? null : prev));
    }, 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setShowRegisteredNotice(false);

    // Validation
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage(strings.errorEmpty);
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setErrorMessage(strings.errorEmailInvalid);
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      const data = await res.json();

      if (!res.ok || data.status !== "success") {
        setErrorMessage(
          data.message ||
            (locale === "id"
              ? "Email atau kata sandi salah."
              : "Invalid email or password.")
        );
        setLoading(false);
        return;
      }

      // Success
      setSuccess(true);

      // Deterministic full-page redirect based on role
      const targetUrl = data.user?.role === "app_admin" ? "/admin" : "/dashboard";
      window.location.replace(targetUrl);
    } catch (err) {
      console.error("[Login Error]", err);
      setErrorMessage(
        locale === "id"
          ? "Gagal terhubung ke server. Periksa koneksi internet atau status backend."
          : "Failed to connect to the server. Please check your connection or backend status."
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

      {/* Main Login Card */}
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
            <p className="text-xs sm:text-sm text-[#6B7280] dark:text-gray-400 mt-1">{strings.subtitle}</p>
          </div>

          {/* Feedback: Registered Success Notice */}
          {showRegisteredNotice && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs sm:text-sm rounded-xl"
            >
              <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
              <div>
                <span className="font-semibold block">{strings.registeredTitle}</span>
                <span className="text-emerald-700 dark:text-emerald-300">{strings.registeredSubtitle}</span>
              </div>
            </div>
          )}

          {/* Feedback: Error Message */}
          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 p-3.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs sm:text-sm rounded-xl"
            >
              <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-500 dark:text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Feedback: Success Indicator */}
          {success && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2.5 p-3.5 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 text-green-700 dark:text-green-300 text-xs sm:text-sm rounded-xl"
            >
              <CheckCircle2 size={18} className="shrink-0 text-green-500 dark:text-green-400" />
              <span>{locale === "id" ? "Login berhasil! Mengalihkan ke dashboard..." : "Login successful! Redirecting..."}</span>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email Field */}
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
              >
                {strings.emailLabel}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF] dark:text-gray-500">
                  <Mail size={16} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={strings.emailPlaceholder}
                  disabled={loading || success}
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white dark:bg-gray-800 border border-[#D1D5DB] dark:border-gray-700 rounded-xl text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 transition-all focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20 disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-[#374151] dark:text-gray-300 mb-1.5"
              >
                {strings.passwordLabel}
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#9CA3AF] dark:text-gray-500">
                  <Lock size={16} />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={strings.passwordPlaceholder}
                  disabled={loading || success}
                  className="w-full pl-10 pr-11 py-2.5 text-sm bg-white dark:bg-gray-800 border border-[#D1D5DB] dark:border-gray-700 rounded-xl text-[#1F2937] dark:text-white placeholder-[#9CA3AF] dark:placeholder-gray-500 transition-all focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20 disabled:bg-gray-50 dark:disabled:bg-gray-800/50 disabled:cursor-not-allowed"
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
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading || success}
              className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.99] transition-all shadow-xs focus:outline-none focus:ring-2 focus:ring-[#F97316] focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading || success ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>{success ? (locale === "id" ? "Mengalihkan..." : "Redirecting...") : strings.loggingIn}</span>
                </>
              ) : (
                <span>{strings.loginButton}</span>
              )}
            </button>
          </form>

          {/* Link to Register */}
          <div className="mt-4 text-center">
            <p className="text-xs text-[#6B7280] dark:text-gray-400">
              {strings.noAccount}{" "}
              <Link
                href="/register"
                className="font-semibold text-[#F97316] hover:text-[#EA580C] hover:underline transition-colors"
              >
                {strings.registerLink}
              </Link>
            </p>
          </div>

          {/* Dev Demo Accounts Box */}
          <div className="mt-5 pt-4 border-t border-[#E5E7EB] dark:border-gray-800">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-[#4B5563] dark:text-gray-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
                {strings.demoNotice}
              </span>
              {copiedType && (
                <span className="text-[11px] text-[#059669] dark:text-emerald-400 font-medium flex items-center gap-1 bg-[#ECFDF5] dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-[#A7F3D0] dark:border-emerald-800">
                  <Check size={11} className="stroke-[3]" />
                  {strings.demoApplied}
                </span>
              )}
            </div>

            <div className="space-y-2">
              {/* Akun 1: Admin Trip */}
              <div className="bg-[#FFF7ED] dark:bg-orange-950/30 border border-[#FFEDD5] dark:border-orange-900/40 hover:border-[#FED7AA] dark:hover:border-orange-800/60 rounded-xl p-2.5 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Compass size={13} className="text-[#EA580C] dark:text-orange-400 shrink-0" />
                      <span className="font-semibold text-[#9A3412] dark:text-orange-300 text-xs">{strings.tripAccountTitle}</span>
                      <span className="text-[10px] bg-white/80 dark:bg-gray-800 border border-[#FDBA74]/50 dark:border-orange-800 text-[#C2410C] dark:text-orange-300 px-1.5 py-0.2 rounded font-medium">
                        {strings.tripAccountRole}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#7C2D12] dark:text-orange-200/90 truncate select-all flex items-center gap-1">
                      <span>admin@holidayku.dev</span>
                      <span className="text-[#FDBA74] dark:text-orange-500">•</span>
                      <span>admin123456</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUseAccount("trip")}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer ${
                      copiedType === "trip"
                        ? "bg-[#ECFDF5] dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border-[#A7F3D0] dark:border-emerald-700"
                        : "bg-white dark:bg-gray-800 text-[#EA580C] dark:text-orange-400 border-[#FDBA74] dark:border-gray-700 hover:bg-[#FFF7ED] dark:hover:bg-gray-700 active:scale-95 shadow-2xs"
                    }`}
                    title={locale === "id" ? "Gunakan & salin akun Admin Trip" : "Use & copy Trip Admin account"}
                  >
                    {copiedType === "trip" ? (
                      <>
                        <Check size={12} className="stroke-[2.5]" />
                        <span>{strings.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>{strings.useDemo}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Akun 2: Admin Aplikasi */}
              <div className="bg-[#F0FDF4] dark:bg-emerald-950/30 border border-[#DCFCE7] dark:border-emerald-900/40 hover:border-[#BBF7D0] dark:hover:border-emerald-800/60 rounded-xl p-2.5 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1">
                      <ShieldCheck size={13} className="text-[#0D7A5F] dark:text-emerald-400 shrink-0" />
                      <span className="font-semibold text-[#065F46] dark:text-emerald-300 text-xs">{strings.appAdminAccountTitle}</span>
                      <span className="text-[10px] bg-white/80 dark:bg-gray-800 border border-[#86EFAC]/50 dark:border-emerald-800 text-[#0D7A5F] dark:text-emerald-300 px-1.5 py-0.2 rounded font-medium">
                        {strings.appAdminAccountRole}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-[#14532D] dark:text-emerald-200/90 truncate select-all flex items-center gap-1">
                      <span>appadmin@holidayku.dev</span>
                      <span className="text-[#86EFAC] dark:text-emerald-500">•</span>
                      <span>Admin@12345</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleUseAccount("admin")}
                    className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer ${
                      copiedType === "admin"
                        ? "bg-[#ECFDF5] dark:bg-emerald-950/50 text-[#059669] dark:text-emerald-300 border-[#A7F3D0] dark:border-emerald-700"
                        : "bg-white dark:bg-gray-800 text-[#0D7A5F] dark:text-emerald-400 border-[#86EFAC] dark:border-gray-700 hover:bg-[#F0FDF4] dark:hover:bg-gray-700 active:scale-95 shadow-2xs"
                    }`}
                    title={locale === "id" ? "Gunakan & salin akun Admin Aplikasi" : "Use & copy App Admin account"}
                  >
                    {copiedType === "admin" ? (
                      <>
                        <Check size={12} className="stroke-[2.5]" />
                        <span>{strings.copied}</span>
                      </>
                    ) : (
                      <>
                        <Copy size={12} />
                        <span>{strings.useDemo}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFFBF8] dark:bg-gray-950 flex items-center justify-center">
          <Loader2 className="animate-spin text-[#F97316]" size={32} />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
