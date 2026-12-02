'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Truck,
  MapPin,
  Users,
  CheckCircle2,
  AlertCircle,
  Plus,
  Search,
  PhoneCall,
  ShieldCheck,
  Calendar,
} from 'lucide-react';

interface VehicleRoute {
  id: string;
  vehicleNo: string;
  routeTitle: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
  studentsAllocated: number;
  stopsCount: number;
  status: 'IN_TRANSIT' | 'COMPLETED' | 'STANDBY';
  currentLocation: string;
}

const DEMO_ROUTES: VehicleRoute[] = [
  { id: 'r1', vehicleNo: 'BUS-14', routeTitle: 'Route 14: Downtown & 5th Avenue Express', driverName: 'Gary Henderson', driverPhone: '+1 (555) 782-9901', capacity: 42, studentsAllocated: 38, stopsCount: 8, status: 'IN_TRANSIT', currentLocation: '12 mins to Stop #4 (Oak & 5th)' },
  { id: 'r2', vehicleNo: 'BUS-09', routeTitle: 'Route 09: West Suburbs & Meadowlands', driverName: 'Samuel O’Connor', driverPhone: '+1 (555) 432-1190', capacity: 36, studentsAllocated: 34, stopsCount: 6, status: 'COMPLETED', currentLocation: 'Arrived at School Campus' },
  { id: 'r3', vehicleNo: 'BUS-03', routeTitle: 'Route 03: North Hills & Highland Park', driverName: 'Rajesh Patel', driverPhone: '+1 (555) 881-2299', capacity: 42, studentsAllocated: 40, stopsCount: 9, status: 'IN_TRANSIT', currentLocation: 'Approaching Stop #7 (Highland Circle)' },
];

export default function TransportPage() {
  const [routes, setRoutes] = useState<VehicleRoute[]>(DEMO_ROUTES);

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="bg-surface-card border border-line rounded-2xl p-6 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 font-bold">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-ink-primary">School Transport & GPS Bus Tracking</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                Live Fleet Telemetry
              </span>
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Vehicle fleet, student route allocation, stop schedules, driver portal & real-time guardian boarding alerts.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
            <span>All 3 Buses Online</span>
          </span>
        </div>
      </div>

      {/* ROUTE FLEET CARDS (SCENARIO G) */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-ink-primary uppercase tracking-wider">
          Active Fleet Routes & Live Telemetry
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {routes.map((rt) => (
            <div
              key={rt.id}
              className="bg-surface-card border border-line rounded-3xl p-5 shadow-card space-y-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-line">
                  <span className="text-xs font-mono font-bold text-primary">{rt.vehicleNo}</span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
                      rt.status === 'IN_TRANSIT'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-surface-subtle text-ink-muted'
                    }`}
                  >
                    {rt.status === 'IN_TRANSIT' ? 'IN TRANSIT' : 'TRIP COMPLETED'}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-ink-primary mt-2">{rt.routeTitle}</h3>

                <div className="p-3 bg-surface-subtle rounded-2xl border border-line my-3 space-y-1.5 text-xs">
                  <div className="flex items-center space-x-2 text-ink-primary font-medium">
                    <MapPin className="w-4 h-4 text-rose-500 shrink-0" />
                    <span className="truncate">{rt.currentLocation}</span>
                  </div>
                  <div className="text-[11px] text-ink-muted">
                    Stops: {rt.stopsCount} Designated School Stops
                  </div>
                </div>

                <div className="space-y-1 text-xs text-ink-secondary">
                  <div>Driver: <strong className="text-ink-primary">{rt.driverName}</strong></div>
                  <div className="font-mono text-[11px]">Emergency: {rt.driverPhone}</div>
                </div>
              </div>

              <div className="pt-3 border-t border-line flex items-center justify-between text-xs">
                <span className="font-mono text-ink-primary font-bold">
                  {rt.studentsAllocated}/{rt.capacity} Students
                </span>
                <button className="text-primary font-semibold hover:underline">
                  View Passenger List
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
