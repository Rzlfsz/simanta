"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";

type ApiResult = { success: boolean; message?: string };

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [requested, setRequested] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function requestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result: ApiResult = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Kode masuk gagal dikirim.");
      setRequested(true);
      setMessage(result.message || "Jika email terdaftar, kode masuk akan dikirim.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code }),
      });
      const result: ApiResult = await response.json();
      if (!response.ok || !result.success) throw new Error(result.message || "Kode tidak dapat diverifikasi.");
      router.replace("/");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Terjadi kesalahan. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 text-slate-800">
      <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-9">
        <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600 text-white"><ShieldCheck size={25} /></div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Command Center</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Masuk ke akun</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">Kami akan mengirim kode sekali pakai ke email yang terdaftar.</p>

        {!requested ? (
          <form onSubmit={requestCode} className="mt-7 space-y-4">
            <label className="block text-sm font-medium text-slate-700">Email akun<input autoComplete="email" required type="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="nama@contoh.com" /></label>
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{busy ? "Mengirim kode..." : "Kirim kode masuk"}</button>
          </form>
        ) : (
          <form onSubmit={verifyCode} className="mt-7 space-y-4">
            <p role="status" className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700">{message} Periksa kotak masuk email kamu.</p>
            <label className="block text-sm font-medium text-slate-700">Kode 6 digit<input autoComplete="one-time-code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-3 text-center text-xl tracking-[0.4em] outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" placeholder="000000" /></label>
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <button disabled={busy} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{busy ? "Memeriksa..." : "Verifikasi dan masuk"}</button>
            <button type="button" onClick={() => { setRequested(false); setCode(""); setError(""); setMessage(""); }} className="w-full rounded-xl px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50">Gunakan email lain</button>
          </form>
        )}
        <p className="mt-6 text-center text-xs text-slate-400">Kelurahan Sukamiskin · akses pengguna terdaftar</p>
      </section>
    </main>
  );
}
