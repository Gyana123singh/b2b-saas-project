'use client';

import React from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Palette,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ILoginExperienceConfig,
  ILoginFeatureCard,
  IWhiteLabelBranding,
  LoginLayoutPreset,
  LoginPageBgType,
  LoginThemeMode,
} from '@businessos/shared';
import {
  DEFAULT_LOGIN_EXPERIENCE,
  getContrastTextColor,
  resolveLoginExperience,
} from '@/lib/white-label';

interface LoginStudioSectionProps {
  form: IWhiteLabelBranding;
  setForm: React.Dispatch<React.SetStateAction<IWhiteLabelBranding>>;
  canCustomizeLogin: boolean;
  planName: string;
  tenantSlug?: string;
  onSave: () => Promise<void>;
  copiedKey: string | null;
  onCopy: (key: string, val: string) => void;
}

const BG_GRADIENT_PRESETS = [
  {
    name: 'Cloud Mist',
    value: 'linear-gradient(135deg, #EEF2FF 0%, #F8FAFC 55%, #E0F2FE 100%)',
  },
  {
    name: 'Midnight Aurora',
    value: 'linear-gradient(135deg, #020617 0%, #0F172A 55%, #1E1B4B 100%)',
  },
  {
    name: 'Emerald Horizon',
    value: 'linear-gradient(135deg, #ECFDF5 0%, #F8FAFC 55%, #D1FAE5 100%)',
  },
  {
    name: 'Royal Sunset',
    value: 'linear-gradient(135deg, #FFF7ED 0%, #FDF2F8 55%, #EEF2FF 100%)',
  },
];

export function LoginStudioSection({
  form,
  setForm,
  canCustomizeLogin,
  planName,
  tenantSlug,
  onSave,
  copiedKey,
  onCopy,
}: LoginStudioSectionProps) {
  const loginCfg = resolveLoginExperience(form);
  const primaryContrast = getContrastTextColor(form.primaryColor);
  const shareUrl =
    typeof window !== 'undefined'
      ? form.customDomain && form.domainVerified
        ? `https://${form.customDomain}/login`
        : `${window.location.origin}/login?tenant=${encodeURIComponent(tenantSlug || 'workspace')}`
      : `/login?tenant=${encodeURIComponent(tenantSlug || 'workspace')}`;

  const patchLogin = (patch: Partial<ILoginExperienceConfig>) => {
    if (!canCustomizeLogin) return;
    setForm((prev) => ({
      ...prev,
      loginExperience: {
        ...(prev.loginExperience || {}),
        ...patch,
      },
    }));
  };

  const updateFeatureCard = (idx: number, patch: Partial<ILoginFeatureCard>) => {
    if (!canCustomizeLogin) return;
    const next = [...loginCfg.featureCards];
    next[idx] = { ...next[idx], ...patch };
    patchLogin({ featureCards: next });
  };

  const addFeatureCard = () => {
    if (!canCustomizeLogin || loginCfg.featureCards.length >= 4) return;
    patchLogin({
      featureCards: [
        ...loginCfg.featureCards,
        {
          title: 'New Portal Highlight',
          description: 'Describe a key capability for your users.',
          icon: 'Sparkles',
        },
      ],
    });
  };

  const removeFeatureCard = (idx: number) => {
    if (!canCustomizeLogin) return;
    patchLogin({
      featureCards: loginCfg.featureCards.filter((_, i) => i !== idx),
    });
  };

  const handleBgImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!canCustomizeLogin) return;
    const file = e.target.files?.[0];
    if (!file || file.size > 512 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        patchLogin({ pageBackgroundType: 'IMAGE', pageBackgroundImageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const previewOuterBgStyle: React.CSSProperties =
    loginCfg.pageBackgroundType === 'IMAGE' && loginCfg.pageBackgroundImageUrl
      ? {
          backgroundImage: `linear-gradient(rgba(15, 23, 42, ${(loginCfg.pageBackgroundOverlayOpacity ?? 50) / 100}), rgba(15, 23, 42, ${(loginCfg.pageBackgroundOverlayOpacity ?? 50) / 100})), url(${loginCfg.pageBackgroundImageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }
      : loginCfg.pageBackgroundType === 'GRADIENT'
        ? { background: loginCfg.pageBackgroundGradient }
        : { backgroundColor: loginCfg.pageBackgroundColor };

  return (
    <div className="space-y-6">
      {/* Access Status & Shareable Branded Login Link */}
      <div
        className={`p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
          canCustomizeLogin
            ? 'bg-emerald-50/70 border-emerald-200'
            : 'bg-amber-50/80 border-amber-200'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              canCustomizeLogin ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            {canCustomizeLogin ? <Sparkles className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-2">
              <span>Dynamic Login Page Studio</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  canCustomizeLogin
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-600 text-white'
                }`}
              >
                {canCustomizeLogin ? 'Enabled by Super Admin' : `Locked (${planName})`}
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-0.5">
              {canCustomizeLogin
                ? 'Customize your organization login layout, background, colors, copy, and highlights. Changes apply immediately on your branded login URL.'
                : 'Super Admin has not granted Dynamic Login Page Customization access to this company yet. Ask your Super Admin to enable "Allow Customizing Login Page" in Tenant Entitlements.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onCopy('loginUrl', shareUrl)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            {copiedKey === 'loginUrl' ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedKey === 'loginUrl' ? 'Copied URL' : 'Copy Login URL'}</span>
          </button>
          <a
            href={`/login?tenant=${encodeURIComponent(tenantSlug || 'workspace')}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition"
          >
            <span>Open Live Login</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Controls */}
        <div
          className={`xl:col-span-7 space-y-5 ${
            !canCustomizeLogin ? 'opacity-60 pointer-events-none select-none' : ''
          }`}
        >
          {/* Layout & Theme Mode */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>Layout Preset &amp; Theme Mode</span>
              </h3>
              <button
                type="button"
                onClick={() => patchLogin(DEFAULT_LOGIN_EXPERIENCE)}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-900"
              >
                Reset Login Defaults
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'SPLIT', label: 'Split Showcase', desc: 'Brand panel + Sign-in' },
                  { id: 'CENTERED', label: 'Centered Minimal', desc: 'Focused single card' },
                  { id: 'GLASS_HERO', label: 'Glassmorphism', desc: 'Floating frosted card' },
                ] as { id: LoginLayoutPreset; label: string; desc: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => patchLogin({ layout: opt.id })}
                  className={`p-3 rounded-xl border text-left transition ${
                    loginCfg.layout === opt.id
                      ? 'border-indigo-600 bg-indigo-50/70'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{opt.desc}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Theme Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['LIGHT', 'DARK'] as LoginThemeMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        patchLogin({
                          themeMode: mode,
                          cardBackgroundColor: mode === 'DARK' ? '#0F172A' : '#FFFFFF',
                          cardTextColor: mode === 'DARK' ? '#F8FAFC' : '#0F172A',
                          pageBackgroundColor: mode === 'DARK' ? '#020617' : '#F8FAFC',
                        })
                      }
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition ${
                        loginCfg.themeMode === mode
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {mode === 'LIGHT' ? 'Light Surface' : 'Dark Surface'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-end">
                <label className="w-full flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(loginCfg.hidePlatformNavbar)}
                    onChange={(e) => patchLogin({ hidePlatformNavbar: e.target.checked })}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-800">Hide Top Platform Navbar</div>
                    <div className="text-[10px] text-slate-500">
                      Hides BusinessOS header on your branded login URL
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </div>

          {/* Background & Colors */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Palette className="w-4 h-4 text-indigo-600" />
              <span>Page Background &amp; Text Colors</span>
            </h3>

            <div className="grid grid-cols-3 gap-2">
              {(['SOLID', 'GRADIENT', 'IMAGE'] as LoginPageBgType[]).map((bgType) => (
                <button
                  key={bgType}
                  type="button"
                  onClick={() => patchLogin({ pageBackgroundType: bgType })}
                  className={`py-2 rounded-xl border text-xs font-bold transition ${
                    loginCfg.pageBackgroundType === bgType
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {bgType === 'SOLID' ? 'Solid Color' : bgType === 'GRADIENT' ? 'Gradient' : 'Background Image'}
                </button>
              ))}
            </div>

            {loginCfg.pageBackgroundType === 'SOLID' && (
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={loginCfg.pageBackgroundColor}
                  onChange={(e) => patchLogin({ pageBackgroundColor: e.target.value })}
                  className="w-10 h-10 rounded-lg border border-slate-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={loginCfg.pageBackgroundColor}
                  onChange={(e) => patchLogin({ pageBackgroundColor: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            )}

            {loginCfg.pageBackgroundType === 'GRADIENT' && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {BG_GRADIENT_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => patchLogin({ pageBackgroundGradient: preset.value })}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-[11px] font-semibold hover:border-indigo-500"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-slate-300"
                        style={{ background: preset.value }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={loginCfg.pageBackgroundGradient}
                  onChange={(e) => patchLogin({ pageBackgroundGradient: e.target.value })}
                  placeholder="CSS linear-gradient(...)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
                />
              </div>
            )}

            {loginCfg.pageBackgroundType === 'IMAGE' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={loginCfg.pageBackgroundImageUrl}
                    onChange={(e) => patchLogin({ pageBackgroundImageUrl: e.target.value })}
                    placeholder="https://... or upload an image below"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Upload</span>
                    <input type="file" accept="image/*" onChange={handleBgImageUpload} className="hidden" />
                  </label>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-600">
                  <span>Dark Overlay: {loginCfg.pageBackgroundOverlayOpacity}%</span>
                  <input
                    type="range"
                    min={0}
                    max={85}
                    value={loginCfg.pageBackgroundOverlayOpacity}
                    onChange={(e) =>
                      patchLogin({ pageBackgroundOverlayOpacity: Number(e.target.value) })
                    }
                    className="flex-1"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {[
                { label: 'Card Background', key: 'cardBackgroundColor' as const, val: loginCfg.cardBackgroundColor },
                { label: 'Card Text Color', key: 'cardTextColor' as const, val: loginCfg.cardTextColor },
                { label: 'Hero Text Color', key: 'leftPanelTextColor' as const, val: loginCfg.leftPanelTextColor },
              ].map((c) => (
                <div key={c.key}>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">{c.label}</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={c.val}
                      onChange={(e) => patchLogin({ [c.key]: e.target.value })}
                      className="w-8 h-8 rounded border border-slate-200 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={c.val}
                      onChange={(e) => patchLogin({ [c.key]: e.target.value })}
                      className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-[11px] font-mono"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Dynamic Copy, Announcement & Placeholders */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-3.5">
            <h3 className="text-sm font-bold text-slate-900">Dynamic Headlines, Copy &amp; Form Text</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Hero Top Badge</label>
                <input
                  type="text"
                  value={loginCfg.badgeText}
                  onChange={(e) => patchLogin({ badgeText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Form Header Pill</label>
                <input
                  type="text"
                  value={loginCfg.formPillText}
                  onChange={(e) => patchLogin({ formPillText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Form Heading</label>
                <input
                  type="text"
                  value={loginCfg.formHeading}
                  onChange={(e) => patchLogin({ formHeading: e.target.value })}
                  placeholder={`Sign in to ${form.appName}`}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Submit Button Text</label>
                <input
                  type="text"
                  value={loginCfg.submitButtonText}
                  onChange={(e) => patchLogin({ submitButtonText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">Form Subtitle</label>
              <input
                type="text"
                value={loginCfg.formSubtitle}
                onChange={(e) => patchLogin({ formSubtitle: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Email Placeholder</label>
                <input
                  type="text"
                  value={loginCfg.emailPlaceholder}
                  onChange={(e) => patchLogin({ emailPlaceholder: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Password Placeholder</label>
                <input
                  type="text"
                  value={loginCfg.passwordPlaceholder}
                  onChange={(e) => patchLogin({ passwordPlaceholder: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Left Status Footer</label>
                <input
                  type="text"
                  value={loginCfg.footerLeftText}
                  onChange={(e) => patchLogin({ footerLeftText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Right Status Footer</label>
                <input
                  type="text"
                  value={loginCfg.footerRightText}
                  onChange={(e) => patchLogin({ footerRightText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Announcement Banner (Optional)
              </label>
              <input
                type="text"
                value={loginCfg.announcementBanner}
                onChange={(e) => patchLogin({ announcementBanner: e.target.value })}
                placeholder="e.g., Term 2 Portal & Fee Payments are now open."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Support Link Label (Optional)</label>
                <input
                  type="text"
                  value={loginCfg.supportLinkLabel}
                  onChange={(e) => patchLogin({ supportLinkLabel: e.target.value })}
                  placeholder="Need Help? Contact IT Desk"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Support Link URL (Optional)</label>
                <input
                  type="text"
                  value={loginCfg.supportLinkUrl}
                  onChange={(e) => patchLogin({ supportLinkUrl: e.target.value })}
                  placeholder="https://help.yourcompany.com"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
          </div>

          {/* Dynamic Feature Cards */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={loginCfg.showFeatureCards}
                  onChange={(e) => patchLogin({ showFeatureCards: e.target.checked })}
                  className="rounded border-slate-300 text-indigo-600"
                />
                <span>Show Feature Highlight Cards ({loginCfg.featureCards.length}/4)</span>
              </label>
              {loginCfg.featureCards.length < 4 && (
                <button
                  type="button"
                  onClick={addFeatureCard}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Highlight</span>
                </button>
              )}
            </div>

            {loginCfg.showFeatureCards && (
              <div className="space-y-2.5">
                {loginCfg.featureCards.map((fc, idx) => (
                  <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                    <div className="flex items-center gap-2">
                      <select
                        value={fc.icon || 'ShieldCheck'}
                        onChange={(e) => updateFeatureCard(idx, { icon: e.target.value })}
                        className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      >
                        <option value="ShieldCheck">Shield</option>
                        <option value="Layers">Layers</option>
                        <option value="Globe">Globe</option>
                        <option value="Sparkles">Sparkles</option>
                      </select>
                      <input
                        type="text"
                        value={fc.title}
                        onChange={(e) => updateFeatureCard(idx, { title: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => removeFeatureCard(idx)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={fc.description}
                      onChange={(e) => updateFeatureCard(idx, { description: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onSave}
            style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
            className="w-full py-3 rounded-xl text-xs font-bold shadow-md hover:opacity-95 transition"
          >
            Save &amp; Publish Dynamic Login Page
          </button>
        </div>

        {/* Right: Live Mini Preview */}
        <div className="xl:col-span-5 space-y-3">
          <div className="sticky top-20 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-900">Live Login Page Preview</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                {loginCfg.layout} • {loginCfg.themeMode}
              </span>
            </div>

            <div
              style={previewOuterBgStyle}
              className="rounded-2xl p-4 border border-slate-200 min-h-[380px] flex items-center justify-center overflow-hidden"
            >
              {loginCfg.layout === 'CENTERED' ? (
                <div
                  style={{ backgroundColor: loginCfg.cardBackgroundColor, color: loginCfg.cardTextColor }}
                  className="w-full max-w-xs rounded-2xl p-5 shadow-xl border border-white/20 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <div
                      style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-xs overflow-hidden"
                    >
                      {form.logoUrl ? (
                        <img src={form.logoUrl} alt={form.appName} className="w-full h-full object-cover" />
                      ) : (
                        form.appName.slice(0, 1).toUpperCase()
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-extrabold">{form.appName}</div>
                      <div className="text-[10px] opacity-70">{form.tagline}</div>
                    </div>
                  </div>
                  {loginCfg.announcementBanner && (
                    <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 text-[10px] font-semibold">
                      {loginCfg.announcementBanner}
                    </div>
                  )}
                  <div className="text-sm font-black">
                    {loginCfg.formHeading || `Sign in to ${form.appName}`}
                  </div>
                  <div className="text-[10px] opacity-75">{loginCfg.formSubtitle}</div>
                  <div className="h-7 rounded-lg border border-slate-300/40 bg-slate-500/10 px-2 flex items-center text-[10px] opacity-60">
                    {loginCfg.emailPlaceholder}
                  </div>
                  <div className="h-7 rounded-lg border border-slate-300/40 bg-slate-500/10 px-2 flex items-center text-[10px] opacity-60">
                    {loginCfg.passwordPlaceholder}
                  </div>
                  <div
                    style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                    className="h-8 rounded-lg flex items-center justify-center text-[11px] font-bold"
                  >
                    {loginCfg.submitButtonText} →
                  </div>
                </div>
              ) : (
                <div
                  className={`w-full rounded-2xl overflow-hidden shadow-xl border border-white/20 grid grid-cols-12 ${
                    loginCfg.layout === 'GLASS_HERO' ? 'backdrop-blur-md' : ''
                  }`}
                >
                  <div
                    style={{
                      background: `linear-gradient(145deg, ${form.primaryColor} 0%, ${form.secondaryColor} 120%)`,
                      color: loginCfg.leftPanelTextColor,
                    }}
                    className="col-span-5 p-3.5 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-extrabold truncate">{form.appName}</span>
                        <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-white/20">
                          {loginCfg.badgeText}
                        </span>
                      </div>
                      <div className="text-xs font-black leading-tight">{form.tagline}</div>
                      {loginCfg.showFeatureCards && (
                        <div className="space-y-1 pt-1">
                          {loginCfg.featureCards.slice(0, 2).map((fc, i) => (
                            <div key={i} className="p-1.5 rounded-lg bg-white/10 text-[9px] truncate">
                              {fc.title}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="text-[8px] opacity-80 flex items-center justify-between pt-2 border-t border-white/20">
                      <span className="truncate">{loginCfg.footerLeftText}</span>
                      <span className="truncate">● {loginCfg.footerRightText}</span>
                    </div>
                  </div>
                  <div
                    style={{
                      backgroundColor:
                        loginCfg.layout === 'GLASS_HERO'
                          ? `${loginCfg.cardBackgroundColor}E6`
                          : loginCfg.cardBackgroundColor,
                      color: loginCfg.cardTextColor,
                    }}
                    className="col-span-7 p-4 space-y-2.5"
                  >
                    <span
                      style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                      className="inline-block text-[9px] font-bold px-2 py-0.5 rounded"
                    >
                      {loginCfg.formPillText}
                    </span>
                    {loginCfg.announcementBanner && (
                      <div className="px-2 py-1 rounded bg-amber-500/15 text-[9px] font-semibold">
                        {loginCfg.announcementBanner}
                      </div>
                    )}
                    <div className="text-xs font-black">
                      {loginCfg.formHeading || `Sign in to ${form.appName}`}
                    </div>
                    <div className="text-[9px] opacity-75">{loginCfg.formSubtitle}</div>
                    <div className="h-6 rounded border border-slate-300/40 bg-slate-500/10 px-2 flex items-center text-[9px] opacity-60">
                      {loginCfg.emailPlaceholder}
                    </div>
                    <div className="h-6 rounded border border-slate-300/40 bg-slate-500/10 px-2 flex items-center text-[9px] opacity-60">
                      {loginCfg.passwordPlaceholder}
                    </div>
                    <div
                      style={{ backgroundColor: form.primaryColor, color: primaryContrast }}
                      className="h-7 rounded-lg flex items-center justify-center text-[10px] font-bold"
                    >
                      {loginCfg.submitButtonText} →
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
