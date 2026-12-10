"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera, MapPinned, TriangleAlert } from "lucide-react";
import PetaWilayahLazy from "@/components/peta/PetaWilayahLazy";
import {
  cameraStatusStyle,
  reportStatusStyle,
  type MapData,
} from "@/components/peta/types";

type ApiResult = { success: boolean; message?: string; data?: MapData };

export default function PetaWilayahPage() {
  const [data, setData] = useState<MapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCameras, setShowCameras] = useState(true);
  const [showReports, setShowReports] = useState(true);

  useEffect(() => {
    async function loadMapData() {
      try {
        const response = await fetch("/api/peta", { cache: "no-store" });
        const result: ApiResult = await response.json();
        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.message || "Data peta gagal dimuat.");
        }
        setData(result.data);
        setError("");
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Terjadi kesalahan saat memuat data peta."
        );
      } finally {
        setLoading(false);
      }
    }
    void loadMapData();
  }, []);

  const cameras = data?.cameras ?? [];
  const reports = data?.reports ?? [];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-8">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
            >
              <ArrowLeft size={16} /> Kembali ke dashboard
            </Link>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              Peta Wilayah
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Lokasi CCTV dan laporan warga{" "}
              {data?.kelurahan ? data.kelurahan : "kelurahan"}.
            </p>
          </div>
          <div className="hidden h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:flex">
            <MapPinned />
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
          {error && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}
          {loading ? (
            <div className="flex h-[70vh] min-h-96 items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-500">
              Memuat data peta dari database...
            </div>
          ) : (
            <div className="h-[70vh] min-h-96">
              <PetaWilayahLazy
                data={data ?? { kelurahan: null, cameras: [], reports: [] }}
                showCameras={showCameras}
                showReports={showReports}
                className="h-full"
              />
            </div>
          )}
        </section>

        <aside className="space-y-6">
          {/* FILTER LAPISAN */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Tampilkan</h2>
            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-slate-700">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={showCameras}
                    onChange={(event) => setShowCameras(event.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  <Camera size={16} className="text-slate-500" /> CCTV
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {cameras.length}
                </span>
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-slate-700">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={showReports}
                    onChange={(event) => setShowReports(event.target.checked)}
                    className="h-4 w-4 accent-blue-600"
                  />
                  <TriangleAlert size={16} className="text-slate-500" />{" "}
                  Laporan warga
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {reports.length}
                </span>
              </label>
            </div>
            <p className="mt-4 border-t border-slate-100 pt-3 text-xs leading-5 text-slate-500">
              Ganti tema peta lewat tombol <strong>Normal</strong> /{" "}
              <strong>Earth</strong> di pojok kanan atas peta. Hanya laporan
              yang memiliki koordinat yang tampil di peta.
            </p>
          </section>

          {/* KETERANGAN */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Keterangan</h2>

            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
              CCTV (lingkaran)
            </p>
            <ul className="mt-2 space-y-2">
              {Object.values(cameraStatusStyle).map((status) => (
                <li
                  key={status.label}
                  className="flex items-center gap-2 text-sm text-slate-600"
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full border-2 border-white shadow"
                    style={{ background: status.color }}
                  />
                  {status.label}
                </li>
              ))}
            </ul>

            <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Laporan (kotak)
            </p>
            <ul className="mt-2 space-y-2">
              {Object.values(reportStatusStyle).map((status) => (
                <li
                  key={status.label}
                  className="flex items-center gap-2 text-sm text-slate-600"
                >
                  <span
                    className="h-3.5 w-3.5 rounded border-2 border-white shadow"
                    style={{ background: status.color }}
                  />
                  {status.label}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </main>
  );
}
