import { getServerResolvedTenant } from '@/lib/server-branding';
import { PublicBrandShell } from '@/components/branding/PublicBrandShell';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const initialResolved = await getServerResolvedTenant();
  return <PublicBrandShell initialResolved={initialResolved}>{children}</PublicBrandShell>;
}
