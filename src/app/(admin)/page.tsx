
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  Camera,
  CheckCircle2,
  Clock3,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import PetaWilayahLazy from "@/components/peta/PetaWilayahLazy";
import type { MapData } from "@/components/peta/types";

// ==========================================
// TIPE DATA API
// ==========================================

type DashboardResponse = {
  success: boolean;
  stats: {
    totalWarga: number;
    totalRw: number;
    totalCctv: number;
    laporanMasuk: number;
  };
  reports: {
    id: string;
    title: string;
    category: string;
    status: string;
    createdAt: string;
    rw: {
      number: string;
    } | null;
  }[];
  activities: {
    id: string;
    action: string;
    entityType: string | null;
    createdAt: string;
  }[];
};

// ==========================================
// NAVIGASI
// ==========================================

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Data RW", icon: Building2 },
  { name: "Data Warga", icon: Users },
  { name: "Monitoring CCTV", icon: Camera },
  { name: "Peta Wilayah", icon: MapPinned },
  { name: "Laporan Warga", icon: ClipboardList },
  { name: "Log Aktivitas", icon: Activity },
];

// ==========================================
// KONFIGURASI STATUS LAPORAN
// ==========================================

const reportStatus: Record<
  string,
  { label: string; color: string }
> = {
  PENDING: {
    label: "Menunggu",
    color: "bg-amber-50 text-amber-700",
  },
  VERIFIED: {
    label: "Terverifikasi",
    color: "bg-blue-50 text-blue-700",
  },
  IN_PROGRESS: {
    label: "Diproses",
    color: "bg-blue-50 text-blue-700",
  },
  RESOLVED: {
    label: "Selesai",
    color: "bg-emerald-50 text-emerald-700",
  },
  REJECTED: {
    label: "Ditolak",
    color: "bg-red-50 text-red-700",
  },
};

// ==========================================
// DASHBOARD
// ==========================================

export default function DashboardPage() {
  const router = useRouter();
  const [activeMenu, setActiveMenu] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [dashboardData, setDashboardData] =
    useState<DashboardResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const [mapData, setMapData] = useState<MapData | null>(null);
  const [mapLoading, setMapLoading] = useState(true);

  // ========================================
  // AMBIL DATA PETA
  // ========================================

  useEffect(() => {
    async function fetchMapData() {
      try {
        const response = await fetch("/api/peta", { cache: "no-store" });
        const result: { success: boolean; data?: MapData } =
          await response.json();
        if (response.ok && result.success && result.data) {
          setMapData(result.data);
        }
      } catch {
        // Peta mini menampilkan status "tidak tersedia"
      } finally {
        setMapLoading(false);
      }
    }

    fetchMapData();
  }, []);

  // ========================================
  // AMBIL DATA DARI API
  // ========================================

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const response = await fetch("/api/dashboard");

        if (!response.ok) {
          throw new Error("Gagal mengambil data dashboard");
        }

        const result: DashboardResponse = await response.json();

        if (!result.success) {
          throw new Error("Data dashboard tidak tersedia");
        }

        setDashboardData(result);
        setApiError("");
      } catch (error) {
        setApiError(
          error instanceof Error
            ? error.message
            : "Terjadi kesalahan pada server"
        );
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  // ========================================
  // DATA STATISTIK
  // ========================================

  const stats = [
    {
      title: "Total Warga",
      value: dashboardData?.stats.totalWarga ?? 0,
      detail: "Data seluruh kelurahan",
      icon: Users,
      color: "bg-blue-50 text-blue-600",
    },
    {
      title: "Total RW",
      value: dashboardData?.stats.totalRw ?? 0,
      detail: "Wilayah terdaftar",
      icon: Building2,
      color: "bg-violet-50 text-violet-600",
    },
    {
      title: "Perangkat CCTV",
      value: dashboardData?.stats.totalCctv ?? 0,
      detail: "Data lokasi terdaftar",
      icon: Camera,
      color: "bg-emerald-50 text-emerald-600",
    },
    {
      title: "Laporan Masuk",
      value: dashboardData?.stats.laporanMasuk ?? 0,
      detail: "Menunggu peninjauan",
      icon: ClipboardList,
      color: "bg-amber-50 text-amber-600",
    },
  ];

  // ========================================
  // DATA LAPORAN TERBARU
  // ========================================

  const reports = dashboardData?.reports ?? [];

  // ========================================
  // DATA AKTIVITAS TERBARU
  // ========================================

  const activities = dashboardData?.activities ?? [];

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (date: string) => {
    return new Date(date).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">

      {/* OVERLAY MOBILE */}
      {sidebarOpen && (
        <button
          aria-label="Tutup menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-20 items-center justify-between border-b border-slate-100 px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ShieldCheck size={23} />
            </div>

            <div>
              <h1 className="text-sm font-bold text-slate-900">
                COMMAND CENTER
              </h1>
              <p className="text-xs text-slate-500">
                Kelurahan Sukamiskin
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="text-slate-500 lg:hidden"
            aria-label="Tutup sidebar"
          >
            <X size={21} />
          </button>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">
            Menu Utama
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = activeMenu === item.name;

              const pageLinks: Record<string, string> = {
                "Data RW": "/rw",
                "Data Warga": "/warga",
                "Peta Wilayah": "/peta",
              };

              if (pageLinks[item.name]) {
                return (
                  <a
                    key={item.name}
                    href={pageLinks[item.name]}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                      active
                        ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <Icon size={19} />
                    {item.name}
                  </a>
                );
              }

              return (
                <button
                  key={item.name}
                  onClick={() => {
                    setActiveMenu(item.name);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                    active
                      ? "bg-blue-600 text-white shadow-md shadow-blue-600/20"
                      : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon size={19} />
                  {item.name}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto p-4">
          <div className="rounded-2xl bg-slate-900 p-4 text-white">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-lg bg-white/10">
              <ShieldCheck size={19} />
            </div>

            <p className="text-sm font-semibold">
              Pusat Kendali Wilayah
            </p>

            <p className="mt-1 text-xs leading-5 text-slate-400">
              Sistem informasi dan monitoring Kelurahan Sukamiskin.
            </p>

            <p className="mt-4 border-t border-white/10 pt-3 text-[10px] text-slate-400">
              COMMAND CENTER · V1.0
            </p>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-h-screen lg:ml-64">

        {/* HEADER */}
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Buka menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="text-xs text-slate-400">
                Halaman / Overview
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                {activeMenu}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 md:flex">
              <Search size={17} className="text-slate-400" />
              <input
                type="text"
                placeholder="Cari sesuatu..."
                className="w-36 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
            </div>

            <button
              aria-label="Notifikasi"
              className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100"
            >
              <Bell size={20} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-red-500" />
            </button>

            <div className="hidden h-9 w-px bg-slate-200 sm:block" />

            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                A
              </div>

              <div className="hidden text-left sm:block">
                <p className="text-sm font-semibold text-slate-800">
                  Administrator
                </p>
                <p className="text-xs text-slate-400">Admin</p>
              </div>

            </div>
            <button onClick={() => void logout()} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100" aria-label="Keluar">
              <LogOut size={17} /><span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </header>

        {/* DASHBOARD BODY */}
        <div className="mx-auto max-w-[1600px] space-y-7 p-4 sm:p-8">

          {/* WELCOME */}
          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-medium text-blue-600">
                {new Date().toLocaleDateString("id-ID", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>

              <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Selamat datang, Administrator!
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Berikut ringkasan informasi Kelurahan Sukamiskin hari ini.
              </p>
            </div>

            <div className="flex items-center gap-2 self-start rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 sm:self-auto">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Sistem aktif
            </div>
          </section>

          {/* LOADING */}
          {loading && (
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-700">
              Sedang mengambil data dari database...
            </div>
          )}

          {/* ERROR */}
          {apiError && (
            <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={19} />
              {apiError}
            </div>
          )}

          {/* STATISTICS */}
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">
                        {stat.title}
                      </p>

                      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
                        {loading
                          ? "..."
                          : stat.value.toLocaleString("id-ID")}
                      </p>
                    </div>

                    <div className={`rounded-xl p-3 ${stat.color}`}>
                      <Icon size={21} />
                    </div>
                  </div>

                  <p className="mt-4 text-xs text-slate-400">
                    {stat.detail}
                  </p>
                </div>
              );
            })}
          </section>

          {/* MAP AND SYSTEM STATUS */}
          <section className="grid gap-6 xl:grid-cols-3">

            {/* MAP */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Peta Wilayah
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Area pemantauan Kelurahan Sukamiskin
                  </p>
                </div>

                <Link
                  href="/peta"
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Lihat peta <ArrowUpRight size={15} />
                </Link>
              </div>

              <div className="mt-5 h-72">
                {mapLoading ? (
                  <div className="flex h-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
                    Memuat peta...
                  </div>
                ) : mapData ? (
                  <PetaWilayahLazy data={mapData} className="h-full" />
                ) : (
                  <div className="flex h-full items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
                    Data peta tidak tersedia
                  </div>
                )}
              </div>
            </div>

            {/* SYSTEM STATUS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Status Sistem
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Ringkasan layanan
                  </p>
                </div>

                <Activity size={19} className="text-slate-400" />
              </div>

              <div className="mt-5 space-y-4">
                {[
                  {
                    label: "Aplikasi",
                    status: "Aktif",
                    active: true,
                  },
                  {
                    label: "Database",
                    status: loading
                      ? "Memeriksa..."
                      : dashboardData
                        ? "Terhubung"
                        : "Tidak tersedia",
                    active: !!dashboardData,
                  },
                  {
                    label: "Peta CCTV",
                    status: mapLoading
                      ? "Memeriksa..."
                      : mapData
                        ? "Aktif"
                        : "Tidak tersedia",
                    active: !!mapData,
                  },
                  {
                    label: "Layanan OTP",
                    status: "Belum dikonfigurasi",
                    active: false,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"
                  >
                    <span className="text-sm text-slate-600">
                      {item.label}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        item.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-2 rounded-xl bg-blue-50 p-3">
                <div className="flex items-center gap-2 text-blue-700">
                  <AlertCircle size={16} />
                  <p className="text-xs font-semibold">
                    Informasi pengembangan
                  </p>
                </div>

                <p className="mt-1 text-xs leading-5 text-blue-700/80">
                  Beberapa layanan belum diintegrasikan dan akan
                  diaktifkan pada tahap berikutnya.
                </p>
              </div>
            </div>
          </section>

          {/* REPORTS AND ACTIVITIES */}
          <section className="grid gap-6 xl:grid-cols-3">

            {/* REPORT TABLE */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Laporan Terbaru
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Data laporan warga dari database
                  </p>
                </div>

                <button className="flex items-center gap-1 text-xs font-semibold text-blue-600">
                  Lihat semua <ArrowRight size={15} />
                </button>
              </div>

              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="pb-3 font-semibold">Laporan</th>
                      <th className="pb-3 font-semibold">Tanggal</th>
                      <th className="pb-3 font-semibold">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {loading ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="py-8 text-center text-sm text-slate-400"
                        >
                          Memuat laporan...
                        </td>
                      </tr>
                    ) : reports.length > 0 ? (
                      reports.map((report) => {
                        const status =
                          reportStatus[report.status] ?? {
                            label: report.status,
                            color: "bg-slate-100 text-slate-600",
                          };

                        return (
                          <tr
                            key={report.id}
                            className="border-b border-slate-50 last:border-0"
                          >
                            <td className="py-4 pr-3">
                              <p className="text-sm font-semibold text-slate-800">
                                {report.title}
                              </p>

                              <p className="mt-1 text-xs text-slate-400">
                                {report.rw
                                  ? `RW ${report.rw.number}`
                                  : "Wilayah belum ditentukan"}
                                {" · "}
                                {report.category}
                              </p>
                            </td>

                            <td className="py-4 pr-3 text-xs text-slate-500">
                              {formatDate(report.createdAt)}
                            </td>

                            <td className="py-4">
                              <span
                                className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[10px] font-semibold ${status.color}`}
                              >
                                {status.label}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={3}
                          className="py-8 text-center text-sm text-slate-400"
                        >
                          Belum ada laporan warga.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ACTIVITY */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Aktivitas Terbaru
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Aktivitas pada sistem
                  </p>
                </div>

                <Clock3 size={18} className="text-slate-400" />
              </div>

              <div className="mt-5 space-y-5">
                {loading ? (
                  <p className="py-8 text-center text-sm text-slate-400">
                    Memuat aktivitas...
                  </p>
                ) : activities.length > 0 ? (
                  activities.map((activity) => (
                    <div
                      key={activity.id}
                      className="flex gap-3"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                        <Activity size={17} />
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800">
                          {activity.action}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {activity.entityType ?? "Aktivitas sistem"}
                        </p>

                        <p className="mt-2 text-[10px] text-slate-400">
                          {formatDateTime(activity.createdAt)}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-slate-400">
                    Belum ada aktivitas sistem.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* FOOTER */}
          <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 py-5 text-xs text-slate-400 sm:flex-row">
            <p>
              © {new Date().getFullYear()} Command Center Kelurahan Sukamiskin
            </p>

            <p className="flex items-center gap-1">
              <CheckCircle2
                size={13}
                className="text-emerald-500"
              />
              Sistem informasi wilayah
            </p>
          </footer>
        </div>
      </main>
    </div>
  );
}
