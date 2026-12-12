import React from 'react';
import { Reveal } from './MotionPrimitives';

type BadgeTone = 'brand' | 'sky' | 'violet' | 'emerald' | 'navy';

const TONE_MAP: Record<BadgeTone, string> = {
  brand: 'bg-blue-50 text-[#2255EE] border-blue-200/80',
  sky: 'bg-sky-50 text-[#0077E6] border-sky-200/80',
  violet: 'bg-violet-50 text-[#6D28D9] border-violet-200/80',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  navy: 'bg-white/10 text-sky-300 border-sky-400/25',
};

export function Badge({
  children,
  tone = 'brand',
  pulse = false,
  className = '',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide ${TONE_MAP[tone]} ${className}`}
    >
      {pulse && (
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0088FF] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#6D28D9]" />
        </span>
      )}
      {children}
    </span>
  );
}

export function GlassCard({
  children,
  className = '',
  hoverGlow = true,
  variant = 'light',
}: {
  children: React.ReactNode;
  className?: string;
  hoverGlow?: boolean;
  variant?: 'light' | 'dark';
}) {
  const baseClass =
    variant === 'dark' ? 'surface-glass text-white' : 'surface-light-card text-brand-navy';
  const hoverClass = hoverGlow
    ? variant === 'dark'
      ? 'hover:border-[#0088FF]/45 hover:shadow-[0_0_42px_-12px_rgba(34,85,238,0.45)] hover:-translate-y-0.5'
      : 'hover:border-[#2255EE]/35 hover:shadow-[0_24px_55px_-20px_rgba(34,85,238,0.22)] hover:-translate-y-0.5'
    : '';

  return (
    <div
      className={`relative rounded-2xl p-6 transition-all duration-300 ${baseClass} ${hoverClass} ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  highlight,
  description,
  align = 'center',
  tone = 'brand',
  theme = 'light',
}: {
  eyebrow: string;
  title: string;
  highlight?: string;
  description: string;
  align?: 'center' | 'left';
  tone?: BadgeTone;
  theme?: 'light' | 'dark';
}) {
  const isCenter = align === 'center';
  const isDark = theme === 'dark';

  return (
    <Reveal className={`max-w-3xl ${isCenter ? 'mx-auto text-center' : 'text-left'} mb-14`}>
      <div className={`mb-4 flex ${isCenter ? 'justify-center' : 'justify-start'}`}>
        <Badge tone={isDark ? 'navy' : tone}>{eyebrow}</Badge>
      </div>
      <h2
        className={`text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-[-0.03em] leading-[1.1] mb-4 ${
          isDark ? 'text-white' : 'text-brand-navy'
        }`}
      >
        {title}{' '}
        {highlight && <span className="text-gradient-brand">{highlight}</span>}
      </h2>
      <p className={`text-base sm:text-lg leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
        {description}
      </p>
    </Reveal>
  );
}
