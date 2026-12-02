import React from 'react';

export const DEFAULT_AUTH_PANEL_GRADIENT =
  'linear-gradient(145deg, #1E3A8A 0%, #2563EB 52%, #4338CA 100%)';

interface AuthLeftPanelProps {
  backgroundStyle?: string;
  children: React.ReactNode;
}

/**
 * Shared left-side showcase panel for public authentication pages (/login, /register).
 */
export function AuthLeftPanel({ backgroundStyle, children }: AuthLeftPanelProps) {
  return (
    <div
      style={{ background: backgroundStyle || DEFAULT_AUTH_PANEL_GRADIENT }}
      className="lg:col-span-5 p-8 sm:p-10 text-white flex flex-col justify-between relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-sky-300/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-indigo-300/25 blur-3xl"
      />
      {children}
    </div>
  );
}
