"use client";

import { useEffect, useState } from "react";
import {
  Settings,
  ShieldCheck,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Info,
  Lock,
  Palette,
  Globe,
} from "lucide-react";
import type { AppSetting } from "@/lib/admin-api";
import { useToast } from "@/context/ToastContext";
import { useLocale } from "@/context/LocaleContext";
import { useTheme } from "@/context/ThemeContext";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const { locale, dict } = useLocale();
  const [settings, setSettings] = useState<AppSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form field state values
  const [appName, setAppName] = useState("Holidayku");
  const [maxMembers, setMaxMembers] = useState("50");
  const [maxChecklists, setMaxChecklists] = useState("5");

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings", { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.status === "success" && Array.isArray(json.data)) {
        setSettings(json.data);
        for (const s of json.data) {
          if (s.key === "app_name") setAppName(s.value);
          if (s.key === "max_members_per_trip") setMaxMembers(s.value);
          if (s.key === "max_personal_checklists") setMaxChecklists(s.value);
        }
      }
    } catch (err) {
      console.error("[Fetch Settings Error]", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: {
            app_name: appName.trim(),
            max_members_per_trip: maxMembers.trim(),
            max_personal_checklists: maxChecklists.trim(),
          },
        }),
      });

      const json = await res.json();
      if (res.ok && json.status === "success") {
        showToast({
          type: "success",
          title: dict.admin.settingsSaved,
          message: dict.admin.settingsSavedMsg,
        });
        if (Array.isArray(json.data)) {
          setSettings(json.data);
        }
      } else {
        showToast({
          type: "error",
          title: locale === "en" ? "Failed to Save" : "Gagal Menyimpan",
          message: json.message || (locale === "en" ? "Failed to save application settings." : "Gagal menyimpan pengaturan aplikasi."),
        });
      }
    } catch (err) {
      console.error("[Save Settings Error]", err);
      showToast({
        type: "error",
        title: locale === "en" ? "Error" : "Kesalahan",
        message: locale === "en" ? "Failed to connect to API server." : "Gagal terhubung ke server backend API.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-[#0D7A5F] dark:text-emerald-400" />
            {dict.admin.appSettingsTitle}
          </h1>
          <p className="text-sm text-slate-500 dark:text-gray-400 mt-1">
            {dict.admin.appSettingsSubtitle}
          </p>
        </div>
        <button
          onClick={fetchSettings}
          disabled={loading}
          className="p-2 rounded-xl bg-white dark:bg-gray-800 border border-[#EFEAE2] dark:border-gray-700 text-slate-600 dark:text-gray-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-gray-700 shadow-sm transition cursor-pointer"
          title={dict.admin.refresh}
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Security Guidance Callout */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 border border-slate-800 flex items-start gap-3.5 shadow-sm">
        <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-bold text-sm text-slate-100">{dict.admin.securityNoticeTitle}</p>
          <p className="text-slate-300 leading-relaxed">
            {dict.admin.securityNoticeDesc}
          </p>
        </div>
      </div>

      {/* Settings Form */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 md:p-8 border border-[#EFEAE2] dark:border-gray-800 shadow-sm transition-colors">
        {loading ? (
          <div className="py-12 text-center text-slate-400 dark:text-gray-500">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0D7A5F] dark:text-emerald-400 mb-2" />
            {dict.admin.loadingSettings}
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            <div className="space-y-4">
              {/* App Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1.5">
                  {dict.admin.appNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Holidayku"
                  className="w-full max-w-md px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] dark:border-gray-700 bg-[#FAF8F5] dark:bg-gray-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#0D7A5F] focus:bg-white dark:focus:bg-gray-800 transition"
                />
                <p className="text-[11px] text-slate-400 dark:text-gray-500 mt-1">
                  {dict.admin.appNameHelp}
                </p>
              </div>

              {/* Max Members Per Trip */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1.5">
                  {dict.admin.maxMembersLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  max="500"
                  required
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(e.target.value)}
                  className="w-full max-w-xs px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] dark:border-gray-700 bg-[#FAF8F5] dark:bg-gray-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#0D7A5F] focus:bg-white dark:focus:bg-gray-800 transition"
                />
                <p className="text-[11px] text-slate-400 dark:text-gray-500 mt-1">
                  {dict.admin.maxMembersHelp}
                </p>
              </div>

              {/* Max Personal Checklists */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-gray-300 mb-1.5">
                  {dict.admin.maxChecklistsLabel}
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  required
                  value={maxChecklists}
                  onChange={(e) => setMaxChecklists(e.target.value)}
                  className="w-full max-w-xs px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] dark:border-gray-700 bg-[#FAF8F5] dark:bg-gray-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#0D7A5F] focus:bg-white dark:focus:bg-gray-800 transition"
                />
                <p className="text-[11px] text-slate-400 dark:text-gray-500 mt-1">
                  {dict.admin.maxChecklistsHelp}
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-gray-800 flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0D7A5F] text-white rounded-xl text-sm font-semibold hover:bg-[#0A5C47] shadow-sm transition disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {dict.admin.saveSettings}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Global Preferences Card */}
      <div className="bg-white dark:bg-gray-900 rounded-3xl p-6 md:p-8 border border-[#EFEAE2] dark:border-gray-800 shadow-sm transition-colors">
        <div className="mb-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Palette size={18} className="text-[#0D7A5F] dark:text-emerald-400" />
            {dict.admin.appearanceLangHeading}
          </h2>
          <p className="text-xs text-slate-500 dark:text-gray-400 mt-1">
            {dict.admin.appearanceLangDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-gray-800/60 border border-[#EFEAE2] dark:border-gray-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
                <Palette size={15} className="text-slate-400" />
                {dict.common.theme}
              </span>
              <ThemeSwitcher />
            </div>
            <p className="text-xs text-slate-500 dark:text-gray-400">
              {locale === "id"
                ? "Dukungan tema Terang, Gelap, dan Sistem otomatis."
                : "Support for Light, Dark, and automatic System themes."}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#FAF8F5] dark:bg-gray-800/60 border border-[#EFEAE2] dark:border-gray-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-gray-300 flex items-center gap-1.5">
                <Globe size={15} className="text-slate-400" />
                {dict.common.language}
              </span>
              <LanguageSwitcher />
            </div>
            <p className="text-xs text-slate-500 dark:text-gray-400">
              {locale === "id"
                ? "Pilihan Bahasa Indonesia (ID) dan English (EN)."
                : "Language options: Bahasa Indonesia (ID) and English (EN)."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
