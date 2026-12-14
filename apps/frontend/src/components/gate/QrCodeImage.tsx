'use client';

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QrCodeImageProps {
  value: string;
  size?: number;
  className?: string;
  alt?: string;
  onDataUrlReady?: (url: string) => void;
}

export function QrCodeImage({
  value,
  size = 200,
  className = '',
  alt = 'Scannable QR Code',
  onDataUrlReady,
}: QrCodeImageProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    if (!value) return;

    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (!active) return;
        setDataUrl(url);
        onDataUrlReady?.(url);
      })
      .catch(() => {
        // Ignore transient QR encoding errors
      });

    return () => {
      active = false;
    };
  }, [value, size, onDataUrlReady]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-[11px] text-slate-400 ${className}`}
      >
        Generating QR...
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      className={`rounded-xl bg-white p-1.5 border border-slate-200 shadow-sm ${className}`}
    />
  );
}
