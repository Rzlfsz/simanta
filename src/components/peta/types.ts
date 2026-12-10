export type CameraStatus = "UNKNOWN" | "ONLINE" | "OFFLINE";

export type ReportStatus =
  | "PENDING"
  | "VERIFIED"
  | "IN_PROGRESS"
  | "RESOLVED"
  | "REJECTED";

export type MapCamera = {
  id: string;
  name: string;
  description: string | null;
  latitude: number;
  longitude: number;
  status: CameraStatus;
  rw: { number: string } | null;
};

export type MapReport = {
  id: string;
  title: string;
  category: string;
  status: ReportStatus;
  latitude: number;
  longitude: number;
  createdAt: string;
  rw: { number: string } | null;
};

export type MapData = {
  kelurahan: string | null;
  cameras: MapCamera[];
  reports: MapReport[];
};

export type MapTheme = "normal" | "earth";

export const cameraStatusStyle: Record<
  CameraStatus,
  { label: string; color: string }
> = {
  ONLINE: { label: "Online", color: "#10b981" },
  OFFLINE: { label: "Offline", color: "#ef4444" },
  UNKNOWN: { label: "Belum diketahui", color: "#64748b" },
};

export const reportStatusStyle: Record<
  ReportStatus,
  { label: string; color: string }
> = {
  PENDING: { label: "Menunggu", color: "#f59e0b" },
  VERIFIED: { label: "Terverifikasi", color: "#3b82f6" },
  IN_PROGRESS: { label: "Diproses", color: "#6366f1" },
  RESOLVED: { label: "Selesai", color: "#10b981" },
  REJECTED: { label: "Ditolak", color: "#ef4444" },
};
