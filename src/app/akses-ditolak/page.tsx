export default function AccessDeniedPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-center">
      <section className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-semibold text-red-600">Akses dibatasi</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Halaman ini untuk administrator</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">Akun kamu berhasil dikenali, tetapi belum memiliki akses ke panel admin.</p>
        <form action="/api/auth/logout" method="post" className="mt-6">
          <button className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">Keluar dari akun ini</button>
        </form>
      </section>
    </main>
  );
}
