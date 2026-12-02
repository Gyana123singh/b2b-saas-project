import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { UpdateSuperAdminCredentialsSchema } from '@businessos/shared';

interface EnvSuperAdminConfig {
  email: string;
  password: string;
  name: string;
  envPath: string | null;
}

function findRootEnvPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), '../../.env'),
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../../.env.example'),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function parseEnvFile(content: string): Record<string, string> {
  const map: Record<string, string> = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    map[key] = val;
  }
  return map;
}

function readSuperAdminConfig(): EnvSuperAdminConfig {
  const envPath = findRootEnvPath();
  let parsed: Record<string, string> = {};
  if (envPath) {
    try {
      parsed = parseEnvFile(fs.readFileSync(envPath, 'utf-8'));
    } catch {
      parsed = {};
    }
  }

  return {
    email: (parsed.SUPER_ADMIN_EMAIL || process.env.SUPER_ADMIN_EMAIL || 'superadmin@businessos.io')
      .trim()
      .toLowerCase(),
    password: parsed.SUPER_ADMIN_PASSWORD || process.env.SUPER_ADMIN_PASSWORD || 'SuperAdmin@2026!',
    name: (parsed.SUPER_ADMIN_NAME || process.env.SUPER_ADMIN_NAME || 'Super Administrator').trim(),
    envPath,
  };
}

function writeSuperAdminEnv(updates: { email?: string; password?: string; name?: string }) {
  let targetPath = findRootEnvPath();
  if (!targetPath || targetPath.endsWith('.env.example')) {
    targetPath = path.resolve(process.cwd(), '../../.env');
    if (!fs.existsSync(targetPath)) {
      const examplePath = path.resolve(process.cwd(), '../../.env.example');
      if (fs.existsSync(examplePath)) {
        fs.copyFileSync(examplePath, targetPath);
      } else {
        fs.writeFileSync(targetPath, '', 'utf-8');
      }
    }
  }

  let content = fs.existsSync(targetPath) ? fs.readFileSync(targetPath, 'utf-8') : '';
  const upsertVar = (key: string, val: string) => {
    const clean = val.replace(/\r?\n/g, '');
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(content)) {
      content = content.replace(regex, `${key}=${clean}`);
    } else {
      content = `${content.trimEnd()}\n${key}=${clean}\n`;
    }
  };

  if (updates.email) upsertVar('SUPER_ADMIN_EMAIL', updates.email);
  if (updates.password) upsertVar('SUPER_ADMIN_PASSWORD', updates.password);
  if (updates.name) upsertVar('SUPER_ADMIN_NAME', updates.name);

  fs.writeFileSync(targetPath, content, 'utf-8');
}

export async function GET() {
  const cfg = readSuperAdminConfig();
  return NextResponse.json({
    success: true,
    data: {
      email: cfg.email,
      name: cfg.name,
      hasEnvFile: Boolean(cfg.envPath && !cfg.envPath.endsWith('.env.example')),
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body?.email || '')
      .trim()
      .toLowerCase();
    const password = String(body?.password || '');

    const cfg = readSuperAdminConfig();
    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email and password are required.' },
        { status: 400 }
      );
    }

    if (email !== cfg.email || password !== cfg.password) {
      return NextResponse.json(
        { success: false, message: 'Invalid Super Admin credentials.' },
        { status: 401 }
      );
    }

    const parts = cfg.name.split(/\s+/);
    const firstName = parts[0] || 'Super';
    const lastName = parts.slice(1).join(' ') || 'Administrator';
    const now = new Date().toISOString();

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: 'usr-super-admin-env',
          email: cfg.email,
          firstName,
          lastName,
          isPlatformAdmin: true,
          isActive: true,
          createdAt: now,
          updatedAt: now,
        },
      },
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'Could not verify Super Admin credentials.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = UpdateSuperAdminCredentialsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.issues[0]?.message || 'Invalid credential input.' },
        { status: 400 }
      );
    }

    const cfg = readSuperAdminConfig();
    if (parsed.data.currentPassword !== cfg.password) {
      return NextResponse.json(
        { success: false, message: 'Current Super Admin password is incorrect.' },
        { status: 401 }
      );
    }

    const nextEmail = parsed.data.email ? parsed.data.email.toLowerCase() : cfg.email;
    const nextName = parsed.data.name || cfg.name;

    writeSuperAdminEnv({
      email: nextEmail,
      name: nextName,
      password: parsed.data.newPassword,
    });

    return NextResponse.json({
      success: true,
      message: 'Super Admin credentials updated in .env',
      data: {
        email: nextEmail,
        name: nextName,
        updatedAt: new Date().toISOString(),
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, message: err?.message || 'Failed to update Super Admin credentials.' },
      { status: 500 }
    );
  }
}
