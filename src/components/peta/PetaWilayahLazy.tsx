"use client";

import dynamic from "next/dynamic";

// Leaflet membaca `window` saat di-import, jadi peta dimuat hanya di browser
const PetaWilayahLazy = dynamic(() => import("./PetaWilayah"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
      Memuat peta...
    </div>
  ),
});

export default PetaWilayahLazy;
