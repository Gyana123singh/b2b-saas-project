import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center bg-[#F8FAFF] pt-24">
      <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#2255EE] mb-3">
        404 • Route Not Found
      </p>
      <h1 className="text-4xl sm:text-5xl font-extrabold text-brand-navy mb-4">
        This page could not be found.
      </h1>
      <p className="text-sm sm:text-base text-slate-600 max-w-md mb-8">
        Return to the BarinaTech homepage or explore our Services, About, Blog, and BusinessOS
        platform suites.
      </p>
      <Link
        href="/"
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-brand px-6 py-3 text-sm font-semibold text-white shadow-md hover:brightness-110 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Home</span>
      </Link>
    </div>
  );
}
