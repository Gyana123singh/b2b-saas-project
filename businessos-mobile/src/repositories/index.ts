import { useAuthStore } from '@/stores/auth.store';
import { useEducationStore } from '@/stores/education.store';
import { usePlatformStore } from '@/stores/platform.store';
import { useVerticalsStore } from '@/stores/verticals.store';
import { IndustryType } from '@/types/domain';

export const Repositories = {
  auth: {
    getActiveContext: () => {
      const s = useAuthStore.getState();
      const tenant = s.tenants.find((t) => t.id === s.activeTenantId) ?? s.tenants[0];
      const branch = s.branches.find((b) => b.id === s.activeBranchId) ?? s.branches.find((b) => b.tenantId === tenant.id);
      return { user: s.user, tenant, branch, industry: s.activeIndustry, roleId: s.activeRoleId };
    },
  },
  education: {
    getSummaryKpis: () => {
      const s = useEducationStore.getState();
      const presentToday = s.students.filter((st) => st.todayStatus === 'P').length;
      const attendanceRate = s.students.length
        ? Math.round((presentToday / s.students.length) * 1000) / 10
        : 0;
      const totalOutstandingFees = s.feeAccounts.reduce((acc, f) => acc + f.outstandingBalance, 0);
      return {
        studentsCount: s.students.length,
        teachersCount: s.teachers.length,
        attendanceRate,
        totalOutstandingFees,
        generatedCardsCount: s.generatedCards.length,
      };
    },
  },
  retail: {
    getCartSummary: () => {
      const s = useVerticalsStore.getState();
      const subtotal = s.posCart.reduce((acc, l) => acc + l.product.price * l.qty, 0);
      const discountAmount = subtotal * (s.posDiscountPct / 100);
      const discounted = subtotal - discountAmount;
      const tax = discounted * 0.08;
      const total = discounted + tax;
      return { subtotal, discountAmount, tax, total };
    },
    getLowStockCount: () => {
      return useVerticalsStore.getState().products.filter((p) => p.stock <= p.lowStockThreshold).length;
    },
  },
  superAdmin: {
    getPlatformMetrics: () => {
      const auth = useAuthStore.getState();
      const plat = usePlatformStore.getState();
      const activeCount = auth.tenants.filter((t) => t.status === 'ACTIVE').length;
      const mrr = auth.tenants.reduce((acc, t) => acc + (t.status === 'ACTIVE' ? t.mrr : 0), 0);
      return {
        industries: Object.values(IndustryType).length,
        totalTenants: auth.tenants.length,
        activeTenants: activeCount,
        suspendedTenants: auth.tenants.length - activeCount,
        totalUsers: auth.tenants.reduce((acc, t) => acc + t.usersCount, 0),
        mrr: mrr + 247000,
        modulesCount: plat.saModules.length,
        featuresCount: plat.saFeatures.length,
        pendingRequests: plat.featureRequests.filter(
          (r) => r.stage === 'SUBMITTED' || r.stage === 'UNDER_REVIEW',
        ).length,
      };
    },
  },
};
