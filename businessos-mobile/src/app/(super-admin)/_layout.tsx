import React from 'react';
import { Stack } from 'expo-router';
import { RouteGuard } from '@/components/navigation/RouteGuard';

export default function SuperAdminLayout() {
  return (
    <RouteGuard requireSuperAdmin>
      <Stack screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }} />
    </RouteGuard>
  );
}
