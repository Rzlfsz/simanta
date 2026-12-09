"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Building2, Camera, ClipboardList, Pencil, Plus, Trash2, Users, X } from "lucide-react";

type RwRecord = {
  id: string;
  number: string;
  name: string | null;
  kelurahan: { name: string };
  _count: { users: number; cameras: number; reports: number };
};

type ApiResult = { success: boolean; message?: string; data?: RwRecord[] | RwRecord };

export default function DataRwPage() {
  const [rows, setRows] = useState<RwRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<RwRecord | null>(null);
  const [number, setNumber] = useState("");
  const [name, setName] = useState("");

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/rw", { cache: "no-store" });
      const result: ApiResult = await response.json();
      if (!response.ok || !result.success || !Array.isArray(result.data)) {
        throw new Error(result.message || "Data RW gagal dimuat.");
      }
      setRows(result.data);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat memuat data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function loadInitialRows() {
      try {
        const response = await fetch("/api/rw", { cache: "no-store" });
        const result: ApiResult = await response.json();
        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(result.message || "Data RW gagal dimuat.");
        }
        setRows(result.data);
        setError("");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat memuat data.");
      } finally {
        setLoading(false);
      }
    }
    void loadInitialRows();
  }, []);

  function startEdit(row: RwRecord) {
    setEditing(row);
    setNumber(row.number);
    setName(row.name ?? "");
    setNotice("");
  }

  function resetForm() {
    setEditing(null);
    setNumber("");
    setName("");
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedNumber = number.trim();
    if (!/^\d{1,3}$/.test(trimmedNumber)) {
      setError("Nomor RW harus terdiri dari 1 sampai 3 digit angka.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(editing ? `/api/rw/${editing.id}` : "/api/rw", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: trimmedNumber, name: name.trim() }),
      });
      const result: ApiResult = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Data RW gagal disimpan.");
      setNotice(result.message || "Data RW berhasil disimpan.");
      resetForm();
      await loadRows();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteRow(row: RwRecord) {
    if (!window.confirm(`Hapus RW ${row.number}? Tindakan ini tidak dapat dibatalkan.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/rw/${row.id}`, { method: "DELETE" });
      const result: ApiResult = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Data RW gagal dihapus.");
      setNotice(result.message || "Data RW berhasil dihapus.");
      if (editing?.id === row.id) resetForm();
      await loadRows();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat menghapus.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-8">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"><ArrowLeft size={16} /> Kembali ke dashboard</Link>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">Data RW</h1>
            <p className="mt-1 text-sm text-slate-500">Kelola wilayah RW Kelurahan Sukamiskin.</p>
          </div>
          <div className="hidden h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:flex"><Building2 /></div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div><h2 className="font-bold text-slate-900">Daftar wilayah</h2><p className="mt-1 text-sm text-slate-500">{rows.length} RW terdaftar</p></div>
            <button onClick={() => { resetForm(); setNotice(""); setError(""); }} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Plus size={17} /> Tambah RW</button>
          </div>
          {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
          {loading ? <div className="rounded-xl bg-slate-50 p-10 text-center text-sm text-slate-500">Memuat data RW dari database...</div> : rows.length === 0 ? <div className="rounded-xl bg-slate-50 p-10 text-center text-sm text-slate-500">Belum ada data RW. Tambahkan RW pertama melalui formulir.</div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="pb-3 font-semibold">Wilayah</th><th className="pb-3 font-semibold">Warga</th><th className="pb-3 font-semibold">CCTV</th><th className="pb-3 font-semibold">Laporan</th><th className="pb-3 text-right font-semibold">Aksi</th></tr></thead>
                <tbody>{rows.map((row) => <tr key={row.id} className="border-b border-slate-50 last:border-0">
                  <td className="py-4 pr-3"><p className="font-semibold text-slate-800">RW {row.number}</p><p className="mt-1 text-xs text-slate-500">{row.name || row.kelurahan.name}</p></td>
                  <td className="py-4 text-sm text-slate-600">{row._count.users}</td><td className="py-4 text-sm text-slate-600">{row._count.cameras}</td><td className="py-4 text-sm text-slate-600">{row._count.reports}</td>
                  <td className="py-4 text-right"><div className="flex justify-end gap-2"><button aria-label={`Edit RW ${row.number}`} onClick={() => startEdit(row)} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"><Pencil size={16} /></button><button aria-label={`Hapus RW ${row.number}`} onClick={() => void deleteRow(row)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button></div></td>
                </tr>)}</tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-slate-900">{editing ? `Edit RW ${editing.number}` : "Tambah RW"}</h2><p className="mt-1 text-sm text-slate-500">Perubahan tersimpan ke database.</p></div>{editing && <button aria-label="Batal edit" onClick={resetForm} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={17} /></button>}</div>
          <form onSubmit={submitForm} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">Nomor RW<span className="text-red-500"> *</span><input required inputMode="numeric" pattern="[0-9]{1,3}" maxLength={3} value={number} onChange={(event) => setNumber(event.target.value)} placeholder="Contoh: 04" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /><span className="mt-1 block text-xs font-normal text-slate-400">Masukkan 1 sampai 3 digit.</span></label>
            <label className="block text-sm font-medium text-slate-700">Nama / keterangan<input maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Opsional" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <button disabled={saving} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">{saving ? "Menyimpan..." : editing ? "Simpan perubahan" : "Tambah RW"}</button>
          </form>
          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center text-xs text-slate-500"><span className="flex flex-col items-center gap-1"><Users size={15} />Warga</span><span className="flex flex-col items-center gap-1"><Camera size={15} />CCTV</span><span className="flex flex-col items-center gap-1"><ClipboardList size={15} />Laporan</span></div>
        </aside>
      </div>
    </main>
  );
}
