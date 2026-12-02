import Link from 'next/link';
import {
  Building2,
  ShoppingCart,
  Stethoscope,
  GraduationCap,
  UtensilsCrossed,
  Briefcase,
  ShieldCheck,
  Cpu,
  Layers,
  ArrowRight,
} from 'lucide-react';

const INDUSTRIES = [
  {
    icon: Building2,
    title: 'Real Estate',
    features: ['Property Listings', 'Buyer & Seller CRM', 'Site Visits', 'Commission Tracking'],
  },
  {
    icon: ShoppingCart,
    title: 'Retail & Wholesale',
    features: ['POS Billing', 'Barcode Mgmt', 'Multi-Warehouse Inventory', 'Low-Stock Alerts'],
  },
  {
    icon: Stethoscope,
    title: 'Healthcare & Clinics',
    features: ['Patient Records', 'Doctor Schedules', 'Prescriptions', 'Compliant Auditing'],
  },
  {
    icon: GraduationCap,
    title: 'Education & Coaching',
    features: ['Batches & Courses', 'Student Admissions', 'Fee Records', 'Parent Communication'],
  },
  {
    icon: UtensilsCrossed,
    title: 'Restaurant & Hospitality',
    features: ['Table & Menu Mgmt', 'Kitchen Display POS', 'Reservations', 'Room Bookings'],
  },
  {
    icon: Briefcase,
    title: 'Digital & Service Agencies',
    features: ['Client Portal', 'Timesheets & Tasks', 'Retainers & Invoices', 'Campaign Pipelines'],
  },
];

export default function HomePage() {
  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-200 bg-white">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-blue-50 border border-blue-200 rounded-full text-xs font-semibold text-blue-700 mb-6">
            <span className="w-2 h-2 rounded-full bg-blue-600" />
            <span>Multi-Tenant • Modular Monolith • Event-Driven</span>
          </div>

          <h1 className="text-5xl sm:text-6xl font-black text-slate-900 tracking-tight leading-tight mb-6">
            One Platform. Every Business.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">
              Configured Your Way.
            </span>
          </h1>

          <p className="text-lg sm:text-xl text-slate-600 max-w-3xl mx-auto mb-10 leading-relaxed">
            BusinessOS replaces fragmented business tools with one unified, configurable SaaS management platform.
            Every business gets tenant-level data isolation, industry templates, customizable schemas, and event-driven automation.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3.5 rounded-xl shadow-lg shadow-blue-500/20 transition"
            >
              <span>Start Free Trial</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold px-8 py-3.5 rounded-xl transition"
            >
              <span>Explore Demo Workspace</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Industries Matrix */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-3">
            Pre-Built Industry Templates
          </h2>
          <p className="text-slate-600 max-w-2xl mx-auto">
            Switch your business industry with zero code changes. Every industry comes with custom workflows, fields, and views out of the box.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {INDUSTRIES.map((ind) => {
            const Icon = ind.icon;
            return (
              <div
                key={ind.title}
                className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition"
              >
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-5">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">{ind.title}</h3>
                <ul className="space-y-2 text-sm text-slate-600 mb-6">
                  {ind.features.map((f) => (
                    <li key={f} className="flex items-center space-x-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/register"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 inline-flex items-center space-x-1"
                >
                  <span>Deploy for {ind.title}</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Core Architectural Pillars */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-900 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-extrabold tracking-tight mb-3">
              Built on Enterprise SaaS Foundations
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              Engineered with strict tenant isolation, asynchronous reliability, and no-code customizability.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 rounded-xl bg-slate-800/60 border border-slate-700">
              <ShieldCheck className="w-8 h-8 text-emerald-400 mb-4" />
              <h4 className="text-lg font-bold mb-2">Strict Tenant Isolation</h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Cryptographically resolved tenant context on every request. Automatic Mongoose query filters prevent accidental cross-tenant data leaks.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-slate-800/60 border border-slate-700">
              <Layers className="w-8 h-8 text-blue-400 mb-4" />
              <h4 className="text-lg font-bold mb-2">No-Code Customization Engine</h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Add custom fields, dynamic forms, and automated state machine workflows without modifying source code or running dangerous eval scripts.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-slate-800/60 border border-slate-700">
              <Cpu className="w-8 h-8 text-purple-400 mb-4" />
              <h4 className="text-lg font-bold mb-2">Transactional Outbox & RabbitMQ</h4>
              <p className="text-sm text-slate-400 leading-relaxed">
                Zero distributed transaction inconsistency. Background workers process PDFs, communications, and webhooks with guaranteed delivery.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
