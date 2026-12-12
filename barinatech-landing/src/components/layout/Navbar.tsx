'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, Menu, X, ArrowUpRight } from 'lucide-react';
import { COMPANY_INFO } from '@/data/platform-data';
import { useSmoothScroll } from './SmoothScrollProvider';

const NAV_LINKS = [
  { label: 'Home', href: '/' },
  { label: 'Services', href: '/services' },
  { label: 'About', href: '/about' },
  { label: 'Blog', href: '/blog' },
  { label: 'BusinessOS', href: '/industries' },
  { label: 'Contact', href: '/contact' },
];

export function Navbar() {
  const pathname = usePathname();
  const { scrollTo } = useSmoothScroll();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isRouteActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-xl border-b border-slate-200/90 py-2.5 shadow-[0_12px_36px_-18px_rgba(6,19,43,0.18)]'
          : 'bg-white/85 backdrop-blur-md border-b border-slate-200/60 py-3'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Official BarinaTech Logo */}
        <Link href="/" className="flex items-center shrink-0">
          <div className="relative h-12 w-40 sm:w-44">
            <Image
              src={COMPANY_INFO.logoPath}
              alt="BarinaTech — Software, SaaS & Digital Solutions"
              fill
              priority
              sizes="176px"
              className="object-contain object-left"
            />
          </div>
        </Link>

        {/* Desktop Pill Navigation */}
        <nav className="hidden lg:flex items-center gap-1 rounded-full border border-slate-200/90 bg-slate-50/90 p-1">
          {NAV_LINKS.map((item) => {
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`relative px-4 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                  active ? 'text-white' : 'text-slate-700 hover:text-brand-navy'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="navbar-active-pill"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-brand shadow-sm"
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-3">
          <a
            href={COMPANY_INFO.phoneHref}
            className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-brand-navy hover:text-[#2255EE] transition-colors px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <Phone className="w-3.5 h-3.5 text-[#0088FF]" />
            <span>{COMPANY_INFO.phoneDisplay}</span>
          </a>
          <Link
            href="/contact"
            onClick={(e) => {
              if (pathname === '/') {
                const el = document.querySelector('#contact');
                if (el) {
                  e.preventDefault();
                  scrollTo('#contact');
                }
              }
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:brightness-110 transition"
          >
            <span>Start a Project</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Navigation"
          className="lg:hidden p-2.5 rounded-xl border border-slate-200 bg-white text-brand-navy hover:bg-slate-50"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="lg:hidden overflow-hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl"
          >
            <div className="px-4 py-5 space-y-1.5">
              {NAV_LINKS.map((item) => {
                const active = isRouteActive(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`block px-4 py-3 rounded-xl text-sm font-semibold ${
                      active
                        ? 'bg-gradient-brand text-white'
                        : 'text-brand-navy hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="pt-3 mt-2 border-t border-slate-200 flex flex-col gap-2.5">
                <a
                  href={COMPANY_INFO.phoneHref}
                  className="flex items-center justify-center gap-2 py-3 rounded-xl border border-slate-200 text-sm font-mono font-semibold text-brand-navy"
                >
                  <Phone className="w-4 h-4 text-[#0088FF]" />
                  <span>{COMPANY_INFO.phoneDisplay}</span>
                </a>
                <Link
                  href="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-brand text-sm font-semibold text-white"
                >
                  <span>Start a Project</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
