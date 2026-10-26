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
} from "lucide-react";
import type { AppSetting } from "@/lib/admin-api";
import { useToast } from "@/context/ToastContext";

export default function AdminSettingsPage() {
  const { showToast } = useToast();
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
          title: "Pengaturan Disimpan",
          message: "Pengaturan aplikasi berhasil diperbarui.",
        });
        if (Array.isArray(json.data)) {
          setSettings(json.data);
        }
      } else {
        showToast({
          type: "error",
          title: "Gagal Menyimpan",
          message: json.message || "Gagal menyimpan pengaturan aplikasi.",
        });
      }
    } catch (err) {
      console.error("[Save Settings Error]", err);
      showToast({
        type: "error",
        title: "Kesalahan",
        message: "Gagal terhubung ke server backend API.",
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
          <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Settings className="w-6 h-6 text-[#0D7A5F]" />
            Pengaturan Aplikasi
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Konfigurasi batas parameter umum dan nama tampilan global aplikasi Holidayku.
          </p>
        </div>
        <button
          onClick={fetchSettings}
          disabled={loading}
          className="p-2 rounded-xl bg-white border border-[#EFEAE2] text-slate-600 hover:text-slate-900 hover:bg-slate-50 shadow-sm transition"
          title="Refresh Data"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Security Guidance Callout */}
      <div className="bg-slate-900 text-slate-100 rounded-2xl p-5 border border-slate-800 flex items-start gap-3.5 shadow-sm">
        <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <p className="font-bold text-sm text-white">Kebijakan Keamanan Kredensial & Secrets</p>
          <p className="text-slate-300 leading-relaxed">
            Kredensial database, JWT session secret, kunci enkripsi, dan API keys <strong>wajib disimpan dalam Environment Variables (.env)</strong> dan tidak diperkenankan diedit melalui antarmuka web untuk mencegah kebocoran data sensitif.
          </p>
        </div>
      </div>

      {/* Settings Form */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-[#EFEAE2] shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#0D7A5F] mb-2" />
            Memuat pengaturan aplikasi...
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            <div className="space-y-4">
              {/* App Name */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nama Aplikasi (App Name)
                </label>
                <input
                  type="text"
                  required
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Holidayku"
                  className="w-full max-w-md px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Nama brand aplikasi yang ditampilkan pada judul dan header.
                </p>
              </div>

              {/* Max Members Per Trip */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Maksimal Anggota per Trip
                </label>
                <input
                  type="number"
                  min="1"
                  max="500"
                  required
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(e.target.value)}
                  className="w-full max-w-xs px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Batas maksimal jumlah partisipan/anggota dalam satu perjalanan (default: 50).
                </p>
              </div>

              {/* Max Personal Checklists */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Maksimal Checklist Pribadi per Member
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  required
                  value={maxChecklists}
                  onChange={(e) => setMaxChecklists(e.target.value)}
                  className="w-full max-w-xs px-3.5 py-2 text-sm rounded-xl border border-[#EFEAE2] bg-[#FAF8F5] focus:outline-none focus:border-[#0D7A5F] focus:bg-white transition"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Batas checklist personal yang dapat dibuat oleh masing-masing member (default: 5).
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0D7A5F] text-white rounded-xl text-sm font-semibold hover:bg-[#0A5C47] shadow-sm transition disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Simpan Perubahan
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
