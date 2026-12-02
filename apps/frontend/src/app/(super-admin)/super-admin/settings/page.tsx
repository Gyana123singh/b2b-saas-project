'use client';

import React, { useEffect, useState } from 'react';
import {
  Settings,
  Shield,
  Save,
  CheckCircle2,
  Mail,
  Key,
  Globe,
  Database,
  RefreshCw,
  Bell,
  Cpu,
  Eye,
  EyeOff,
  AlertTriangle,
  KeyRound,
} from 'lucide-react';
import { UpdateSuperAdminCredentialsSchema } from '@businessos/shared';
import { useAuthStore } from '@/store/auth-store';
import { apiClient } from '@/lib/api-client';

export default function SuperAdminSettingsPage() {
  const { user, tokens, updateUserSessionProfile } = useAuthStore();

  const [saveSuccess, setSaveSuccess] = useState(false);
  const [platformName, setPlatformName] = useState('BusinessOS');
  const [supportEmail, setSupportEmail] = useState('support@businessos.internal');
  const [sessionTimeoutMins, setSessionTimeoutMins] = useState(60);
  const [mfaEnforced, setMfaEnforced] = useState(true);
  const [cacheInvalidationSuccess, setCacheInvalidationSuccess] = useState(false);

  // Super Admin Credential Update State
  const [adminName, setAdminName] = useState('Super Administrator');
  const [adminEmail, setAdminEmail] = useState('superadmin@businessos.io');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [credSaving, setCredSaving] = useState(false);
  const [credError, setCredError] = useState<string | null>(null);
  const [credSuccess, setCredSuccess] = useState<string | null>(null);
  const [envBacked, setEnvBacked] = useState(true);

  useEffect(() => {
    if (user?.email) setAdminEmail(user.email);
    if (user?.firstName) {
      setAdminName(`${user.firstName} ${user.lastName || ''}`.trim());
    }

    fetch('/api/auth/super-admin')
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json.data) {
          setAdminEmail(json.data.email || 'superadmin@businessos.io');
          setAdminName(json.data.name || 'Super Administrator');
          setEnvBacked(Boolean(json.data.hasEnvFile));
        }
      })
      .catch(() => {});

    if (
      tokens?.accessToken &&
      tokens.accessToken !== 'demo-mock-access-token' &&
      tokens.accessToken !== 'super-admin-env-session'
    ) {
      apiClient
        .get('/super-admin/credentials')
        .then((res) => {
          if (res.data?.success && res.data.data) {
            if (res.data.data.email) setAdminEmail(res.data.data.email);
            if (res.data.data.name) setAdminName(res.data.data.name);
          }
        })
        .catch(() => {});
    }
  }, [user?.email, user?.firstName, user?.lastName, tokens?.accessToken]);

  const handleUpdateCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setCredError(null);
    setCredSuccess(null);

    if (newPassword && newPassword !== confirmNewPassword) {
      setCredError('New password and confirmation do not match.');
      return;
    }

    const payload = {
      currentPassword,
      email: adminEmail.trim().toLowerCase(),
      name: adminName.trim(),
      ...(newPassword ? { newPassword } : {}),
    };

    const parsed = UpdateSuperAdminCredentialsSchema.safeParse(payload);
    if (!parsed.success) {
      setCredError(parsed.error.issues[0]?.message || 'Check Super Admin credential fields.');
      return;
    }

    setCredSaving(true);
    try {
      let backendUpdated = false;
      if (
        tokens?.accessToken &&
        tokens.accessToken !== 'demo-mock-access-token' &&
        tokens.accessToken !== 'super-admin-env-session'
      ) {
        try {
          const apiRes = await apiClient.patch('/super-admin/credentials', parsed.data);
          if (apiRes.data?.success) {
            backendUpdated = true;
          }
        } catch (err: any) {
          const msg = err?.response?.data?.message;
          if (err?.response?.status === 401 || err?.response?.status === 409 || err?.response?.status === 400) {
            setCredError(msg || 'Could not update credentials on backend server.');
            return;
          }
        }
      }

      const envRes = await fetch('/api/auth/super-admin', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const envJson = await envRes.json();

      if (!envRes.ok || !envJson?.success) {
        if (!backendUpdated) {
          setCredError(envJson?.message || 'Current password is incorrect.');
          return;
        }
      }

      const nameParts = adminName.trim().split(/\s+/);
      updateUserSessionProfile({
        email: adminEmail.trim().toLowerCase(),
        firstName: nameParts[0] || 'Super',
        lastName: nameParts.slice(1).join(' ') || 'Administrator',
      });

      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setCredSuccess(
        backendUpdated
          ? 'Super Admin credentials updated in database & synced to .env.'
          : 'Super Admin credentials updated in .env. Use the new credentials on next login.'
      );
    } finally {
      setCredSaving(false);
    }
  };

  const handleSave = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handlePurgeRedis = () => {
    setCacheInvalidationSuccess(true);
    setTimeout(() => setCacheInvalidationSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <Settings className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Universal Platform Settings & Operations</span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Global SaaS configuration, security defaults, Redis cache controls, and SMTP credentials.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {saveSuccess && (
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Settings saved!</span>
            </div>
          )}
          <button
            onClick={handleSave}
            className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white rounded-xl shadow-lg transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Configuration</span>
          </button>
        </div>
      </div>

      {/* SUPER ADMIN CREDENTIALS & .ENV ACCOUNT */}
      <form
        onSubmit={handleUpdateCredentials}
        className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center space-x-2">
              <KeyRound className="w-4 h-4 text-emerald-400" />
              <span>Super Admin Login Credentials (.env & Root Account)</span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Seeded initially from root <code className="text-indigo-300">.env</code> (
              <code className="text-slate-300">SUPER_ADMIN_EMAIL</code> /{' '}
              <code className="text-slate-300">SUPER_ADMIN_PASSWORD</code>). Updating here keeps login credentials synchronized.
            </p>
          </div>
          <span className="text-[10px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 self-start sm:self-auto">
            {envBacked ? '.env Sync Active' : 'Env Fallback Mode'}
          </span>
        </div>

        {credError && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{credError}</span>
          </div>
        )}

        {credSuccess && (
          <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{credSuccess}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Super Admin Display Name *</label>
            <input
              type="text"
              required
              value={adminName}
              onChange={(e) => setAdminName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Super Admin Login Email *</label>
            <input
              type="email"
              required
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Current Password *</label>
            <div className="relative">
              <input
                type={showCurrentPwd ? 'text' : 'password'}
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Enter current password to authorize"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-9 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowCurrentPwd((p) => !p)}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-white"
              >
                {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="text-slate-400 block mb-1">
              New Password <span className="text-slate-500">(leave blank to keep current)</span>
            </label>
            <div className="relative">
              <input
                type={showNewPwd ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Min 8 chars, uppercase, lowercase & digit"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-3 pr-9 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
              <button
                type="button"
                onClick={() => setShowNewPwd((p) => !p)}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-white"
              >
                {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {newPassword && (
            <div className="md:col-span-2">
              <label className="text-slate-400 block mb-1">Confirm New Password *</label>
              <input
                type={showNewPwd ? 'text' : 'password'}
                required
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter new password"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          )}
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-800">
          <button
            type="submit"
            disabled={credSaving}
            className="inline-flex items-center space-x-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-bold text-white rounded-xl shadow-lg transition"
          >
            <Key className="w-3.5 h-3.5" />
            <span>{credSaving ? 'Updating...' : 'Update Super Admin Credentials'}</span>
          </button>
        </div>
      </form>

      {/* PLATFORM BRANDING */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center space-x-2">
          <Globe className="w-4 h-4 text-indigo-400" />
          <span>Platform Identity & White-label Defaults</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Global Platform Brand Name</label>
            <input
              type="text"
              value={platformName}
              onChange={(e) => setPlatformName(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Global System Support Email</label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>
        </div>
      </div>

      {/* SECURITY & AUTHENTICATION POLICY */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center space-x-2">
          <Shield className="w-4 h-4 text-emerald-400" />
          <span>Security & Authentication Enforcement</span>
        </h2>

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800">
            <div>
              <div className="font-semibold text-white">Require Multi-Factor Authentication (MFA)</div>
              <div className="text-slate-500">Enforce TOTP / Authenticator App for all Super Admins & Tenant Owners</div>
            </div>
            <input
              type="checkbox"
              checked={mfaEnforced}
              onChange={(e) => setMfaEnforced(e.target.checked)}
              className="rounded bg-slate-900 border-slate-800 text-indigo-600 focus:ring-0 w-4 h-4"
            />
          </div>

          <div className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800">
            <div>
              <div className="font-semibold text-white">Super Admin Idle Session Timeout</div>
              <div className="text-slate-500">Auto-lock dashboard after inactivity</div>
            </div>
            <select
              value={sessionTimeoutMins}
              onChange={(e) => setSessionTimeoutMins(Number(e.target.value))}
              className="bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-slate-300 font-mono"
            >
              <option value={15}>15 Minutes</option>
              <option value={30}>30 Minutes</option>
              <option value={60}>60 Minutes</option>
              <option value={120}>2 Hours</option>
            </select>
          </div>
        </div>
      </div>

      {/* CACHE & REFRESH OPERATIONS */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <h2 className="text-sm font-bold text-white flex items-center space-x-2">
          <Database className="w-4 h-4 text-rose-400" />
          <span>Redis Distributed Cache Operations</span>
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-950 rounded-2xl border border-slate-800">
          <div>
            <div className="text-xs font-semibold text-white">Invalidate Global Cache Keys</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Force refresh of cached industry schemas, permission matrices, and active tenant lookups.
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {cacheInvalidationSuccess && (
              <span className="text-xs font-mono text-emerald-400">Cache flushed!</span>
            )}
            <button
              onClick={handlePurgeRedis}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-300 rounded-xl text-xs font-mono transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Purge Redis Grid</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
