"use client";

// Komponen ini hanya dirender di browser (dimuat lewat PetaWilayahLazy
// dengan ssr: false), karena Leaflet membaca `window` saat di-import.

import { useEffect, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { Earth, LocateFixed, Map as MapIcon } from "lucide-react";
import {
  cameraStatusStyle,
  reportStatusStyle,
  type MapCamera,
  type MapData,
  type MapReport,
  type MapTheme,
} from "./types";

// Perkiraan pusat Kelurahan Sukamiskin, dipakai saat belum ada titik data
const DEFAULT_CENTER: L.LatLngTuple = [-6.9135, 107.666];
const DEFAULT_ZOOM = 15;
const THEME_STORAGE_KEY = "simanta-peta-tema";

// ==========================================
// TEMA PETA
// ==========================================

const ESRI_ATTRIBUTION =
  'Tiles &copy; <a href="https://www.esri.com">Esri</a> &mdash; Esri, Maxar, Earthstar Geographics, GIS User Community';

const themeLayers: Record<
  MapTheme,
  { url: string; attribution: string; maxNativeZoom: number }[]
> = {
  // Peta jalan biasa dari OpenStreetMap
  normal: [
    {
      url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxNativeZoom: 19,
    },
  ],
  // Citra satelit Esri + lapisan nama tempat dan jalan di atasnya
  earth: [
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      attribution: ESRI_ATTRIBUTION,
      maxNativeZoom: 18,
    },
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
      attribution: "",
      maxNativeZoom: 18,
    },
    {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
      attribution: "",
      maxNativeZoom: 18,
    },
  ],
};

const themeOptions: { value: MapTheme; label: string; icon: typeof Earth }[] = [
  { value: "normal", label: "Normal", icon: MapIcon },
  { value: "earth", label: "Earth", icon: Earth },
];

function readSavedTheme(): MapTheme {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "earth" ? "earth" : "normal";
  } catch {
    return "normal";
  }
}

// ==========================================
// IKON MARKER
// ==========================================

const CAMERA_SVG =
  '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>';
const REPORT_SVG =
  '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>';

const iconCache = new Map<string, L.DivIcon>();

function markerIcon(kind: "camera" | "report", color: string) {
  const cacheKey = `${kind}:${color}`;
  const cached = iconCache.get(cacheKey);
  if (cached) return cached;

  // CCTV berbentuk lingkaran, laporan berbentuk kotak membulat
  const radius = kind === "camera" ? "50%" : "8px";
  const icon = L.divIcon({
    className: "",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:${radius};background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.35)"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${
      kind === "camera" ? CAMERA_SVG : REPORT_SVG
    }</svg></div>`,
  });

  iconCache.set(cacheKey, icon);
  return icon;
}

// ==========================================
// ATUR TAMPILAN AGAR SEMUA TITIK TERLIHAT
// ==========================================

function FitToPoints({
  points,
  resetSignal,
}: {
  points: L.LatLngTuple[];
  resetSignal: number;
}) {
  const map = useMap();
  const pointsKey = points.map((p) => p.join(",")).join("|");

  useEffect(() => {
    if (points.length === 0) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
    } else if (points.length === 1) {
      map.setView(points[0], 17);
    } else {
      map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 17 });
    }
    // pointsKey mewakili isi `points`, jadi tidak ikut di-reset tiap render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, pointsKey, resetSignal]);

  return null;
}

// ==========================================
// KOMPONEN PETA
// ==========================================

type PetaWilayahProps = {
  data: MapData;
  showCameras?: boolean;
  showReports?: boolean;
  className?: string;
};

export default function PetaWilayah({
  data,
  showCameras = true,
  showReports = true,
  className = "h-96",
}: PetaWilayahProps) {
  const [theme, setTheme] = useState<MapTheme>(readSavedTheme);
  const [resetSignal, setResetSignal] = useState(0);

  const cameras: MapCamera[] = showCameras ? data.cameras : [];
  const reports: MapReport[] = showReports ? data.reports : [];

  const points: L.LatLngTuple[] = [
    ...cameras.map((c): L.LatLngTuple => [c.latitude, c.longitude]),
    ...reports.map((r): L.LatLngTuple => [r.latitude, r.longitude]),
  ];

  function changeTheme(next: MapTheme) {
    setTheme(next);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // localStorage bisa diblokir browser; tema tetap berganti untuk sesi ini
    }
  }

  return (
    // `isolate` menahan z-index Leaflet agar tidak menutupi header/sidebar
    <div
      className={`relative isolate overflow-hidden rounded-xl border border-slate-200 ${className}`}
    >
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        maxZoom={19}
        scrollWheelZoom
        className="h-full w-full"
      >
        {themeLayers[theme].map((layer) => (
          <TileLayer
            key={`${theme}:${layer.url}`}
            url={layer.url}
            attribution={layer.attribution}
            maxNativeZoom={layer.maxNativeZoom}
            maxZoom={19}
          />
        ))}

        <FitToPoints points={points} resetSignal={resetSignal} />

        {cameras.map((camera) => {
          const status = cameraStatusStyle[camera.status];
          return (
            <Marker
              key={`camera-${camera.id}`}
              position={[camera.latitude, camera.longitude]}
              icon={markerIcon("camera", status.color)}
              title={camera.name}
            >
              <Popup>
                <div className="min-w-44">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    CCTV
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {camera.name}
                  </p>
                  {camera.description && (
                    <p className="mt-1 text-xs text-slate-500">
                      {camera.description}
                    </p>
                  )}
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: status.color }}
                    />
                    {status.label}
                    {camera.rw && <> &middot; RW {camera.rw.number}</>}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {reports.map((report) => {
          const status = reportStatusStyle[report.status];
          return (
            <Marker
              key={`report-${report.id}`}
              position={[report.latitude, report.longitude]}
              icon={markerIcon("report", status.color)}
              title={report.title}
            >
              <Popup>
                <div className="min-w-44">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Laporan &middot; {report.category}
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {report.title}
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ background: status.color }}
                    />
                    {status.label}
                    {report.rw && <> &middot; RW {report.rw.number}</>}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(report.createdAt).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* PILIHAN TEMA */}
      <div
        role="radiogroup"
        aria-label="Tema peta"
        className="absolute right-3 top-3 z-1000 flex rounded-xl border border-slate-200 bg-white/95 p-1 shadow-md backdrop-blur"
      >
        {themeOptions.map((option) => {
          const Icon = option.icon;
          const active = theme === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => changeTheme(option.value)}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon size={14} />
              {option.label}
            </button>
          );
        })}
      </div>

      {/* KEMBALIKAN TAMPILAN */}
      <button
        type="button"
        onClick={() => setResetSignal((n) => n + 1)}
        aria-label="Tampilkan semua titik"
        title="Tampilkan semua titik"
        className="absolute bottom-8 right-3 z-1000 rounded-xl border border-slate-200 bg-white/95 p-2 text-slate-600 shadow-md hover:bg-slate-100"
      >
        <LocateFixed size={17} />
      </button>
    </div>
  );
}
