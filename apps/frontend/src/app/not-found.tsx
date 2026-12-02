import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-3xl p-8 shadow-sm space-y-4">
        <div className="text-4xl font-black text-slate-900">404</div>
        <h1 className="text-lg font-bold text-slate-900">Page not found</h1>
        <p className="text-xs text-slate-500">
          The page you requested does not exist or has moved.
        </p>
        <div className="pt-2 flex items-center justify-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
          >
            Go to Common Login
          </Link>
          <Link
            href="/"
            className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );
}
