"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, Plus, Trash2, Users, X } from "lucide-react";

type RwOption = { id: string; number: string; name: string | null };
type Warga = { id: string; name: string; email: string; createdAt: string; rw: RwOption | null };
type WargaResult = { success: boolean; message?: string; data?: Warga[]; pagination?: { page: number; totalPages: number; total: number } };
type RwResult = { success: boolean; data?: RwOption[] };

export default function DataWargaPage() {
  const [rows, setRows] = useState<Warga[]>([]);
  const [rws, setRws] = useState<RwOption[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [rwId, setRwId] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState<Warga | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [formRwId, setFormRwId] = useState("");

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (search) params.set("q", search);
      if (rwId) params.set("rwId", rwId);
      const response = await fetch(`/api/warga?${params}`, { cache: "no-store" });
      const result: WargaResult = await response.json();
      if (!response.ok || !result.success || !result.data || !result.pagination) {
        throw new Error(result.message || "Data warga gagal dimuat.");
      }
      setRows(result.data);
      setTotal(result.pagination.total);
      setTotalPages(Math.max(1, result.pagination.totalPages));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat memuat data.");
    } finally {
      setLoading(false);
    }
  }, [page, rwId, search]);

  useEffect(() => {
    async function loadInitialData() {
      try {
        const [rwResponse, wargaResponse] = await Promise.all([
          fetch("/api/rw", { cache: "no-store" }),
          fetch("/api/warga?page=1", { cache: "no-store" }),
        ]);
        const [rwResult, wargaResult]: [RwResult, WargaResult] = await Promise.all([
          rwResponse.json(), wargaResponse.json(),
        ]);
        if (!rwResponse.ok || !rwResult.success || !rwResult.data) throw new Error("Daftar RW gagal dimuat.");
        if (!wargaResponse.ok || !wargaResult.success || !wargaResult.data || !wargaResult.pagination) {
          throw new Error(wargaResult.message || "Data warga gagal dimuat.");
        }
        setRws(rwResult.data);
        setRows(wargaResult.data);
        setTotal(wargaResult.pagination.total);
        setTotalPages(Math.max(1, wargaResult.pagination.totalPages));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat memuat data.");
      } finally {
        setLoading(false);
      }
    }
    void loadInitialData();
  }, []);

  useEffect(() => {
    if (page === 1 && !search && !rwId) return;
    let cancelled = false;
    async function loadFilteredRows() {
      const params = new URLSearchParams({ page: String(page) });
      if (search) params.set("q", search);
      if (rwId) params.set("rwId", rwId);
      try {
        const response = await fetch(`/api/warga?${params}`, { cache: "no-store" });
        const result: WargaResult = await response.json();
        if (!response.ok || !result.success || !result.data || !result.pagination) {
          throw new Error(result.message || "Data warga gagal dimuat.");
        }
        if (!cancelled) {
          setRows(result.data);
          setTotal(result.pagination.total);
          setTotalPages(Math.max(1, result.pagination.totalPages));
          setError("");
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat memuat data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadFilteredRows();
    return () => { cancelled = true; };
  }, [page, rwId, search]);

  function resetForm() {
    setEditing(null);
    setName("");
    setEmail("");
    setFormRwId("");
  }

  function startEdit(row: Warga) {
    setEditing(row);
    setName(row.name);
    setEmail(row.email);
    setFormRwId(row.rw?.id ?? "");
    setError("");
    setNotice("");
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(editing ? `/api/warga/${editing.id}` : "/api/warga", {
        method: editing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), rwId: formRwId || null }),
      });
      const result: { success: boolean; message?: string } = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Data warga gagal disimpan.");
      setNotice(result.message || "Data warga berhasil disimpan.");
      resetForm();
      setPage(1);
      if (page === 1) await loadRows();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteWarga(row: Warga) {
    if (!window.confirm(`Hapus data ${row.name}? Jika memiliki laporan, data tidak dapat dihapus.`)) return;
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/warga/${row.id}`, { method: "DELETE" });
      const result: { success: boolean; message?: string } = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Data warga gagal dihapus.");
      setNotice(result.message || "Data warga berhasil dihapus.");
      if (editing?.id === row.id) resetForm();
      await loadRows();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan saat menghapus.");
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-8">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"><ArrowLeft size={16} /> Kembali ke dashboard</Link>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">Data Warga</h1>
            <p className="mt-1 text-sm text-slate-500">Kelola akun warga dan wilayah RW-nya.</p>
          </div>
          <div className="hidden h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 sm:flex"><Users /></div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div><h2 className="font-bold text-slate-900">Daftar warga</h2><p className="mt-1 text-sm text-slate-500">{total.toLocaleString("id-ID")} warga terdaftar</p></div>
            <button onClick={() => { resetForm(); setError(""); setNotice(""); }} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Plus size={17} /> Tambah warga</button>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); setPage(1); setSearch(searchInput.trim()); }} className="mb-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_190px_auto]">
            <input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Cari nama atau email..." className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            <select value={rwId} onChange={(event) => { setPage(1); setRwId(event.target.value); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500"><option value="">Semua RW</option>{rws.map((rw) => <option key={rw.id} value={rw.id}>RW {rw.number}</option>)}</select>
            <button className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Cari</button>
          </form>
          {error && <div role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          {notice && <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}
          {loading ? <div className="rounded-xl bg-slate-50 p-10 text-center text-sm text-slate-500">Memuat data warga...</div> : rows.length === 0 ? <div className="rounded-xl bg-slate-50 p-10 text-center text-sm text-slate-500">Tidak ada data warga yang cocok.</div> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left">
                <thead><tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400"><th className="pb-3 font-semibold">Nama</th><th className="pb-3 font-semibold">Email</th><th className="pb-3 font-semibold">Wilayah</th><th className="pb-3 font-semibold">Terdaftar</th><th className="pb-3 text-right font-semibold">Aksi</th></tr></thead>
                <tbody>{rows.map((row) => <tr key={row.id} className="border-b border-slate-50 last:border-0"><td className="py-4 pr-3 font-semibold text-slate-800">{row.name}</td><td className="py-4 pr-3 text-sm text-slate-600">{row.email}</td><td className="py-4 pr-3 text-sm text-slate-600">{row.rw ? `RW ${row.rw.number}` : "Belum ditentukan"}</td><td className="py-4 pr-3 text-sm text-slate-500">{new Date(row.createdAt).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}</td><td className="py-4 text-right"><div className="flex justify-end gap-2"><button aria-label={`Edit ${row.name}`} onClick={() => startEdit(row)} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"><Pencil size={16} /></button><button aria-label={`Hapus ${row.name}`} onClick={() => void deleteWarga(row)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button></div></td></tr>)}</tbody>
              </table>
            </div>
          )}
          <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-sm text-slate-500"><span>Halaman {page} dari {totalPages}</span><div className="flex gap-2"><button disabled={page <= 1 || loading} onClick={() => setPage((current) => current - 1)} aria-label="Halaman sebelumnya" className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronLeft size={17} /></button><button disabled={page >= totalPages || loading} onClick={() => setPage((current) => current + 1)} aria-label="Halaman berikutnya" className="rounded-lg border border-slate-200 p-2 disabled:opacity-40"><ChevronRight size={17} /></button></div></div>
        </section>

        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><h2 className="font-bold text-slate-900">{editing ? "Edit warga" : "Tambah warga"}</h2><p className="mt-1 text-sm text-slate-500">Email digunakan sebagai identitas akun.</p></div>{editing && <button aria-label="Batal edit" onClick={resetForm} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={17} /></button>}</div>
          <form onSubmit={submitForm} className="space-y-4">
            <label className="block text-sm font-medium text-slate-700">Nama lengkap<input required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="block text-sm font-medium text-slate-700">Email<input required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>
            <label className="block text-sm font-medium text-slate-700">RW<select value={formRwId} onChange={(event) => setFormRwId(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none"><option value="">Belum ditentukan</option>{rws.map((rw) => <option key={rw.id} value={rw.id}>RW {rw.number}</option>)}</select></label>
            <button disabled={saving} className="w-full rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">{saving ? "Menyimpan..." : editing ? "Simpan perubahan" : "Tambah warga"}</button>
          </form>
          <p className="mt-4 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">Warga yang sudah memiliki laporan tidak dapat dihapus agar riwayat laporan tetap utuh.</p>
        </aside>
      </div>
    </main>
  );
}
