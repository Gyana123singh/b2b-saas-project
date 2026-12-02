import React from 'react';
import { Redirect } from 'expo-router';
import { useAuthStore } from '@/stores/auth.store';
import { ROLE_DEFINITIONS } from '@/config/roles';

export default function EntryRedirect() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const activeRoleId = useAuthStore((s) => s.activeRoleId);

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/welcome" />;
  }

  const target = ROLE_DEFINITIONS[activeRoleId]?.homeRoute ?? '/(tenant)/dashboard';
  return <Redirect href={target as any} />;
}
