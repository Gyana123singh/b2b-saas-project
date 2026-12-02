'use client';

import React from 'react';
import {
  CustomBrandFieldScope,
  getCustomVisibleFields,
  ITenant,
} from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { ExternalLink, Tag } from 'lucide-react';

export function CustomVisibleFieldsBar({
  scope,
  tenant,
  dark = false,
  compact = false,
  className = '',
}: {
  scope: CustomBrandFieldScope;
  tenant?: ITenant | null;
  dark?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const storeTenant = useAuthStore((s) => s.activeTenant);
  const targetTenant = tenant !== undefined ? tenant : storeTenant;
  const fields = getCustomVisibleFields(targetTenant, scope);

  if (fields.length === 0) return null;

  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {fields.map((field) => {
        const badgeStyle = dark
          ? 'bg-white/10 border-white/15 text-slate-100'
          : field.fieldType === 'badge'
            ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
            : 'bg-slate-50 border-slate-200 text-slate-700';

        const content = (
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border ${
              compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
            } font-medium ${badgeStyle}`}
          >
            <Tag className={`w-2.5 h-2.5 shrink-0 ${dark ? 'text-slate-300' : 'text-slate-400'}`} />
            <span className={dark ? 'text-slate-300' : 'text-slate-500'}>{field.label}:</span>
            <span className="font-bold">{field.value}</span>
            {field.fieldType === 'link' && <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-75" />}
          </span>
        );

        if (field.fieldType === 'link' && /^https?:\/\//i.test(field.value)) {
          return (
            <a
              key={field.id}
              href={field.value}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:opacity-85 transition"
            >
              {content}
            </a>
          );
        }

        return <React.Fragment key={field.id}>{content}</React.Fragment>;
      })}
    </div>
  );
}
