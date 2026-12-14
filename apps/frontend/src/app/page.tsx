import { getServerResolvedTenant } from '@/lib/server-branding';
import { PublicBrandShell } from '@/components/branding/PublicBrandShell';
import LoginPage from '@/app/(public)/login/page';

export default async function HomePage() {
  const initialResolved = await getServerResolvedTenant();
  return (
    <PublicBrandShell initialResolved={initialResolved}>
      <LoginPage />
    </PublicBrandShell>
  );
}
