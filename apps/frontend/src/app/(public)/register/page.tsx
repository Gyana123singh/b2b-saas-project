'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth-store';
import { useSubscriptionStore } from '@/store/subscription-store';
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  IndustryType,
  resolveTenantEntitlements,
  SubscriptionStatus,
  TenantStatus,
  UserRole,
} from '@businessos/shared';
import { buildDefaultTenantBranding } from '@/lib/white-label';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';
import { registerLocalAccountCredential } from '@/lib/unified-auth';
import { AuthLeftPanel } from '@/components/auth/AuthLeftPanel';

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const labels = ['Too Weak', 'Weak', 'Fair', 'Strong', 'Enterprise Ready'];
  return { score, label: labels[score] };
}

const PLAN_TIERS = [
  { id: 'STARTER', name: 'Starter', price: '$49/mo', note: 'Up to 10 staff • 1 branch' },
  { id: 'GROWTH', name: 'Growth (Recommended)', price: '$149/mo', note: 'White-label & custom domain' },
  { id: 'ENTERPRISE', name: 'Enterprise', price: '$399/mo', note: 'Unlimited branches & SSO' },
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showPassword, setShowPassword] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'STARTER' | 'GROWTH' | 'ENTERPRISE'>('GROWTH');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const [formData, setFormData] = useState({
    firstName: 'Dr. Alistair',
    lastName: 'Vance',
    email: 'director@beaconacademy.edu',
    businessName: 'Beacon Academy & Institute',
    industry: IndustryType.EDUCATION,
    password: 'Password123!',
    confirmPassword: 'Password123!',
  });

  const industries = Object.values(INDUSTRY_REGISTRY).filter((i) => i.id !== IndustryType.CUSTOM);
  const filteredIndustries = industries.filter(
    (i) =>
      i.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      i.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedInd = INDUSTRY_REGISTRY[formData.industry];
  const accent = selectedInd?.accentColor || '#2563EB';
  const slug = useMemo(() => {
    const clean = (formData.businessName || 'your-business')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return clean || 'your-business';
  }, [formData.businessName]);

  const strength = useMemo(() => getPasswordStrength(formData.password), [formData.password]);
  const passwordsMatch = formData.password.length >= 8 && formData.password === formData.confirmPassword;

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordsMatch || !acceptedTerms) return;

    const plans = useSubscriptionStore.getState().plans || DEFAULT_SUBSCRIPTION_PLANS;
    const matchedPlan =
      plans.find((p) => p.code.toUpperCase() === selectedPlan) || plans[0];

    const tenantId = `tenant-${Date.now()}`;
    const subscription = {
      planId: matchedPlan.id,
      planCode: matchedPlan.code,
      planName: matchedPlan.name,
      tier: matchedPlan.tier,
      status: SubscriptionStatus.ACTIVE,
      billingCycle: 'monthly' as const,
      currentPeriodStart: new Date().toISOString(),
    };
    const entitlements = resolveTenantEntitlements({ subscription }, matchedPlan, plans);
    const defaultBranding = buildDefaultTenantBranding({
      name: formData.businessName,
      slug,
      industry: formData.industry,
      customDomain: `${slug}.businessos.app`,
    });

    useSubscriptionStore.getState().assignTenantSubscription(tenantId, {
      planId: matchedPlan.id,
      planCode: matchedPlan.code,
      status: SubscriptionStatus.ACTIVE,
      billingCycle: 'monthly',
    });

    const createdTenant = {
      id: tenantId,
      name: formData.businessName,
      slug,
      customDomain: `${slug}.businessos.app`,
      industry: formData.industry,
      ownerId: 'usr-owner',
      status: TenantStatus.ACTIVE,
      currency: formData.industry === IndustryType.RESIDENTIAL_COLLEGE ? 'INR' : 'USD',
      timezone: formData.industry === IndustryType.RESIDENTIAL_COLLEGE ? 'Asia/Kolkata' : 'UTC',
      enabledModules:
        matchedPlan.allowedModules[0] === '*'
          ? ['dashboard', 'portal', 'settings', 'students', 'fees', 'hostel', 'employees', 'reports']
          : matchedPlan.allowedModules,
      branding: defaultBranding,
      organizationProfile: {
        legalName: formData.businessName,
        officialEmail: formData.email,
        customVisibleFields: defaultBranding.customVisibleFields || [],
      },
      subscription,
      entitlements,
      settings: {
        badge: selectedInd.badge,
        plan: matchedPlan.name,
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const createdMembership = {
      id: `mem-${Date.now()}`,
      tenantId,
      userId: 'usr-owner',
      role: UserRole.TENANT_OWNER,
      branchIds: ['HQ-01'],
      isActive: true,
      joinedAt: new Date().toISOString(),
    };

    registerLocalAccountCredential({
      email: formData.email,
      password: formData.password,
      firstName: formData.firstName,
      lastName: formData.lastName,
      tenant: createdTenant,
      membership: createdMembership,
    });

    setSession({
      user: {
        id: `usr-${Date.now()}`,
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        isPlatformAdmin: false,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      activeTenant: createdTenant,
      activeMembership: createdMembership,
    });

    router.push('/dashboard');
  };

  return (
    <div className="py-8 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-200/80 shadow-2xl shadow-slate-200/60 bg-white">
        {/* Left Live Provisioning Blueprint Panel */}
        <AuthLeftPanel>
          <div className="space-y-6 relative z-10">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold bg-white/15 border border-white/25 text-white">
                <Sparkles className="w-3 h-3 text-amber-300" />
                14-DAY ENTERPRISE TRIAL
              </span>
              <span className="text-[11px] font-mono text-white/80">STEP {step}/3</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                Provision Your Isolated SaaS Operating System
              </h1>
              <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                Your modules, role hierarchy, dashboards, and white-label theme adapt automatically to your chosen industry vertical.
              </p>
            </div>

            {/* Live Blueprint Card */}
            <div className="p-4 rounded-2xl bg-white/10 border border-white/20 backdrop-blur-xs space-y-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-white/80">
                Live Workspace Blueprint
              </div>
              <div className="flex items-center gap-3">
                <div
                  style={{ backgroundColor: accent }}
                  className="w-10 h-10 rounded-xl flex items-center justify-center font-black text-white shadow-md shrink-0 ring-1 ring-white/25"
                >
                  {(formData.businessName || 'B').slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">
                    {formData.businessName || 'New Organization'}
                  </div>
                  <div className="text-[11px] font-mono text-white/80 truncate flex items-center gap-1">
                    <Globe className="w-3 h-3 shrink-0" />
                    https://{slug}.businessos.app
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/20 text-[11px]">
                <div>
                  <span className="text-white/75 block">Vertical Template</span>
                  <span className="font-bold text-white">{selectedInd?.name}</span>
                </div>
                <div>
                  <span className="text-white/75 block">Selected Tier</span>
                  <span className="font-bold text-emerald-200">{selectedPlan}</span>
                </div>
                <div>
                  <span className="text-white/75 block">Owner Role</span>
                  <span className="font-bold text-white">TENANT_OWNER</span>
                </div>
                <div>
                  <span className="text-white/75 block">Initial Branch</span>
                  <span className="font-bold text-white">HQ-01 (Primary)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-8 mt-8 border-t border-white/20 flex items-center gap-2 text-[11px] text-white/80 relative z-10">
            <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>Demo provisioning runs locally with instant role switching & white-label studio access.</span>
          </div>
        </AuthLeftPanel>

        {/* Right Guided Wizard Card */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
          <div>
            {/* Top Mode Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-100">
              <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200/70">
                <Link
                  href="/login"
                  className="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
                >
                  Sign In
                </Link>
                <span
                  style={{ backgroundColor: accent }}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold text-white shadow-xs"
                >
                  Create Workspace
                </span>
              </div>

              {/* Step Pills */}
              <div className="flex items-center gap-1.5">
                {[
                  { num: 1 as const, label: 'Founder' },
                  { num: 2 as const, label: 'Industry' },
                  { num: 3 as const, label: 'Security' },
                ].map((s) => {
                  const active = step === s.num;
                  const done = step > s.num;
                  return (
                    <button
                      key={s.num}
                      type="button"
                      onClick={() => {
                        if (s.num <= step) setStep(s.num);
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition flex items-center gap-1 ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : done
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-3 h-3" /> : <span>{s.num}.</span>}
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleRegister} className="mt-6 space-y-5 text-xs">
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">1. Founder & Contact Identity</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Set up the primary workspace owner account.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">First Name *</label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type="text"
                          required
                          value={formData.firstName}
                          onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                          className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">Last Name *</label>
                      <input
                        type="text"
                        required
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">Work Email *</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.includes('@')}
                    onClick={() => setStep(2)}
                    style={{ backgroundColor: accent }}
                    className="w-full py-3 text-white rounded-xl font-bold shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <span>Continue to Industry & Workspace</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">2. Organization & Industry Vertical</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Choose your industry template to configure tailored modules and domain UI.
                    </p>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">Company / Institution Name *</label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        required
                        value={formData.businessName}
                        onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                        className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                        Select Industry Vertical Template *
                      </label>
                      <span className="text-[10px] font-bold text-blue-600">1 Industry per Tenant</span>
                    </div>

                    <div className="relative mb-2">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search industry vertical (Education, Healthcare, Real Estate, Retail...)"
                        className="w-full pl-8 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto p-1.5 border border-slate-200 rounded-2xl bg-slate-50/70">
                      {filteredIndustries.map((ind) => {
                        const Icon = ind.icon;
                        const isSelected = formData.industry === ind.id;
                        return (
                          <div
                            key={ind.id}
                            onClick={() => setFormData({ ...formData, industry: ind.id })}
                            className={`p-3 rounded-xl border transition cursor-pointer flex items-start gap-2.5 ${
                              isSelected
                                ? 'bg-white border-blue-500 shadow-sm ring-1 ring-blue-500/20'
                                : 'bg-white border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div
                              style={{ backgroundColor: ind.accentColor }}
                              className="w-8 h-8 rounded-lg text-white flex items-center justify-center shrink-0 mt-0.5"
                            >
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-xs text-slate-900">{ind.name}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                              </div>
                              <p className="text-[10px] text-slate-500 truncate mt-0.5">{ind.description}</p>
                              <span className="text-[9px] font-bold text-slate-400 uppercase mt-1 block">
                                {ind.badge}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-4 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="button"
                      disabled={!formData.businessName.trim()}
                      onClick={() => setStep(3)}
                      style={{ backgroundColor: accent }}
                      className="flex-1 py-3 text-white rounded-xl font-bold shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span>Continue to Security & Tier</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">3. Security Credentials & Plan</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Finalize your password and select your starter provisioning tier.
                    </p>
                  </div>

                  {/* Plan Tier Pills */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {PLAN_TIERS.map((tier) => {
                      const active = selectedPlan === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setSelectedPlan(tier.id)}
                          className={`p-3 rounded-xl border text-left transition ${
                            active
                              ? 'border-blue-600 bg-blue-50/70 ring-1 ring-blue-600/20'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="font-bold text-slate-900">{tier.name}</div>
                          <div className="text-sm font-black text-blue-600 mt-0.5">{tier.price}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{tier.note}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">Password *</label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          className="w-full pl-9 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">Confirm Password *</label>
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={formData.confirmPassword}
                        onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                        className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  {/* 4-Bar Strength Indicator */}
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((bar) => (
                        <div
                          key={bar}
                          className={`h-1.5 rounded-full transition ${
                            strength.score >= bar
                              ? strength.score <= 1
                                ? 'bg-red-500'
                                : strength.score === 2
                                ? 'bg-amber-500'
                                : 'bg-emerald-500'
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Password Strength: <strong className="text-slate-800">{strength.label}</strong>
                      </span>
                      {!passwordsMatch && formData.confirmPassword.length > 0 && (
                        <span className="text-red-600 font-semibold">Passwords must match (min 8 chars)</span>
                      )}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <span>I agree to provision this isolated demo workspace with standard SaaS terms.</span>
                  </label>

                  <div className="flex gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-4 py-3 rounded-xl border border-slate-200 text-slate-700 font-bold hover:bg-slate-50 flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back</span>
                    </button>
                    <button
                      type="submit"
                      disabled={!passwordsMatch || !acceptedTerms}
                      style={{ backgroundColor: accent }}
                      className="flex-1 py-3 text-white rounded-xl font-bold shadow-md transition flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <span>Launch Isolated {selectedInd?.name} Workspace</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Already configured an organization?{' '}
            <Link href="/login" className="font-bold text-blue-600 hover:underline">
              Sign in to workspace →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
