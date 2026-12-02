import React from 'react';
import { Stack } from 'expo-router';
import { RouteGuard } from '@/components/navigation/RouteGuard';

export default function PortalsLayout() {
  return (
    <RouteGuard>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
    </RouteGuard>
  );
}
