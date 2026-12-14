'use client';

import React, { useState } from 'react';
import {
  SlidersHorizontal,
  Plus,
  Trash2,
  MoveUp,
  MoveDown,
  LayoutGrid,
  BarChart3,
  TrendingUp,
  Activity,
  Calendar,
  Save,
  RotateCcw,
  Eye,
  Settings,
  GraduationCap,
  Building2,
  ShoppingBag,
  Stethoscope,
  UtensilsCrossed,
  Briefcase,
  CheckCircle2,
  Layers,
  Sparkles,
  PieChart,
  Table as TableIcon,
  Dumbbell,
  Home,
} from 'lucide-react';
import { IndustryType } from '@businessos/shared';
import { INDUSTRY_REGISTRY } from '@/config/industry-config';

interface DashboardWidget {
  id: string;
  title: string;
  type: 'metric' | 'chart' | 'table' | 'actions';
  width: '1/4' | '1/3' | '1/2' | 'full';
  metricValue?: string;
  metricChange?: string;
  chartType?: 'area' | 'bar' | 'donut';
  color: string;
  roles: string[];
}

const DEFAULT_WIDGETS: Record<IndustryType, DashboardWidget[]> = {
  [IndustryType.EDUCATION]: [
    { id: 'w1', title: 'Total Enrolled Students', type: 'metric', width: '1/4', metricValue: '3,842', metricChange: '+12.4% vs last term', color: 'emerald', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'w2', title: 'Fee Collection YTD', type: 'metric', width: '1/4', metricValue: '$840,250', metricChange: '+98.2% collected', color: 'indigo', roles: ['OWNER', 'ADMIN'] },
    { id: 'w3', title: 'Active Faculty & Staff', type: 'metric', width: '1/4', metricValue: '124', metricChange: '4 cohorts pending', color: 'blue', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'w4', title: 'Attendance Today', type: 'metric', width: '1/4', metricValue: '96.2%', metricChange: '+1.8% vs last week', color: 'amber', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'w5', title: 'Enrollment & Tuition Velocity', type: 'chart', width: '1/2', chartType: 'area', color: 'indigo', roles: ['OWNER', 'ADMIN'] },
    { id: 'w6', title: 'Batch Capacity Distribution', type: 'chart', width: '1/2', chartType: 'bar', color: 'emerald', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'w7', title: 'Recent Admissions & Inquiries', type: 'table', width: 'full', color: 'slate', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
  ],
  [IndustryType.RESIDENTIAL_COLLEGE]: [
    { id: 'rc1', title: 'Hostel Residents', type: 'metric', width: '1/4', metricValue: '400 / 500', metricChange: '4 Hostel Blocks Active', color: 'emerald', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'rc2', title: 'Pending Outing Approvals', type: 'metric', width: '1/4', metricValue: '6', metricChange: 'Parent → Warden → QR', color: 'amber', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'rc3', title: 'Active QR Gate Passes', type: 'metric', width: '1/4', metricValue: '14', metricChange: 'Synced with Main Gate', color: 'indigo', roles: ['OWNER', 'ADMIN', 'EMPLOYEE'] },
    { id: 'rc4', title: 'Night Curfew Roll Call', type: 'metric', width: '1/4', metricValue: '98.5%', metricChange: 'Logged at 9:30 PM', color: 'blue', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
  ],
  [IndustryType.REAL_ESTATE]: [
    { id: 're1', title: 'Active Portfolio Listings', type: 'metric', width: '1/4', metricValue: '284', metricChange: '+18 this month', color: 'amber', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 're2', title: 'Deal Pipeline Volume', type: 'metric', width: '1/4', metricValue: '$42.8M', metricChange: '24 closing soon', color: 'indigo', roles: ['OWNER', 'ADMIN'] },
    { id: 're3', title: 'Site Visits Scheduled', type: 'metric', width: '1/4', metricValue: '58', metricChange: 'Today: 14 visits', color: 'blue', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 're4', title: 'Broker Commissions Disbursed', type: 'metric', width: '1/4', metricValue: '$184,500', metricChange: '100% compliant', color: 'emerald', roles: ['OWNER', 'ADMIN'] },
    { id: 're5', title: 'Sales Funnel Progression', type: 'chart', width: '1/2', chartType: 'bar', color: 'amber', roles: ['OWNER', 'ADMIN'] },
    { id: 're6', title: 'Regional Property Demand Map', type: 'chart', width: '1/2', chartType: 'donut', color: 'indigo', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
  ],
  [IndustryType.RETAIL_WHOLESALE]: [
    { id: 'rw1', title: 'Today POS Gross Sales', type: 'metric', width: '1/4', metricValue: '$18,420', metricChange: '+14.2% vs yesterday', color: 'emerald', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'rw2', title: 'Low Stock SKU Alerts', type: 'metric', width: '1/4', metricValue: '19', metricChange: 'Needs reorder', color: 'rose', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'rw3', title: 'Open Purchase Orders', type: 'metric', width: '1/4', metricValue: '12', metricChange: '$64,000 inbound', color: 'blue', roles: ['OWNER', 'ADMIN'] },
    { id: 'rw4', title: 'Active Warehouses', type: 'metric', width: '1/4', metricValue: '4', metricChange: 'Optimal capacity', color: 'indigo', roles: ['OWNER', 'ADMIN'] },
    { id: 'rw5', title: 'Hourly Sales & Footfall Velocity', type: 'chart', width: 'full', chartType: 'area', color: 'emerald', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
  ],
  [IndustryType.HEALTHCARE]: [
    { id: 'hc1', title: 'Today Patient Appointments', type: 'metric', width: '1/4', metricValue: '72', metricChange: '14 in consultation', color: 'rose', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'hc2', title: 'Active Doctors on Duty', type: 'metric', width: '1/4', metricValue: '18', metricChange: '3 departments', color: 'indigo', roles: ['OWNER', 'ADMIN'] },
    { id: 'hc3', title: 'Prescriptions Dispensed', type: 'metric', width: '1/4', metricValue: '138', metricChange: '100% recorded', color: 'blue', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'hc4', title: 'Insurance Claims Pending', type: 'metric', width: '1/4', metricValue: '$34,900', metricChange: '8 claims under review', color: 'amber', roles: ['OWNER', 'ADMIN'] },
    { id: 'hc5', title: 'Consultation Volumes by Specialty', type: 'chart', width: 'full', chartType: 'bar', color: 'rose', roles: ['OWNER', 'ADMIN'] },
  ],
  [IndustryType.RESTAURANT_HOTEL]: [
    { id: 'rh1', title: 'Table Occupancy', type: 'metric', width: '1/4', metricValue: '84%', metricChange: '28 / 34 active tables', color: 'orange', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'rh2', title: 'Open KDS Tickets', type: 'metric', width: '1/4', metricValue: '9', metricChange: 'Avg ticket: 11 mins', color: 'amber', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'rh3', title: 'Room Occupancy (Hotel)', type: 'metric', width: '1/4', metricValue: '92%', metricChange: '46 of 50 booked', color: 'indigo', roles: ['OWNER', 'ADMIN'] },
    { id: 'rh4', title: 'Today F&B Revenue', type: 'metric', width: '1/4', metricValue: '$8,240', metricChange: '+19% vs target', color: 'emerald', roles: ['OWNER', 'ADMIN'] },
    { id: 'rh5', title: 'Daily Revenue & Covers', type: 'chart', width: 'full', chartType: 'area', color: 'orange', roles: ['OWNER', 'ADMIN'] },
  ],
  [IndustryType.SERVICE_AGENCY]: [
    { id: 'da1', title: 'Active Retainer Clients', type: 'metric', width: '1/4', metricValue: '34', metricChange: '98% retention', color: 'purple', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'da2', title: 'MRR from Retainers', type: 'metric', width: '1/4', metricValue: '$148,000', metricChange: '+8.4% MoM', color: 'indigo', roles: ['OWNER', 'ADMIN'] },
    { id: 'da3', title: 'Billable Hours Logged', type: 'metric', width: '1/4', metricValue: '1,240 hrs', metricChange: '86% utilization', color: 'blue', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'da4', title: 'Milestones Completed', type: 'metric', width: '1/4', metricValue: '19', metricChange: '100% on schedule', color: 'emerald', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'da5', title: 'Client Retainer Distribution', type: 'chart', width: 'full', chartType: 'bar', color: 'purple', roles: ['OWNER', 'ADMIN'] },
  ],
  [IndustryType.GYM_FITNESS]: [
    { id: 'gym1', title: 'Active Gym Members', type: 'metric', width: '1/4', metricValue: '412', metricChange: '96.4% retention', color: 'rose', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'gym2', title: 'Live QR Floor Occupancy', type: 'metric', width: '1/4', metricValue: '46 / 120', metricChange: '24/7 Turnstile Synced', color: 'emerald', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'gym3', title: 'Group Classes & PT Today', type: 'metric', width: '1/4', metricValue: '14 Sessions', metricChange: '4 waitlisted', color: 'indigo', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'gym4', title: 'Monthly Dues Collected', type: 'metric', width: '1/4', metricValue: '₹6.84L', metricChange: '+14% vs last month', color: 'amber', roles: ['OWNER', 'ADMIN'] },
    { id: 'gym5', title: 'Peak Hour Floor Utilization', type: 'chart', width: 'full', chartType: 'area', color: 'rose', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
  ],
  [IndustryType.APARTMENT_SOCIETY]: [
    { id: 'apt1', title: 'Occupied Flats (4 Towers)', type: 'metric', width: '1/4', metricValue: '462 / 480', metricChange: '96.2% occupancy', color: 'indigo', roles: ['OWNER', 'ADMIN', 'MANAGER'] },
    { id: 'apt2', title: 'Visitors & Deliveries Today', type: 'metric', width: '1/4', metricValue: '184', metricChange: 'OTP Gate Verified', color: 'emerald', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'apt3', title: 'RWA Maintenance Collected', type: 'metric', width: '1/4', metricValue: '₹18.4L', metricChange: '94% flats settled', color: 'blue', roles: ['OWNER', 'ADMIN'] },
    { id: 'apt4', title: 'Open Helpdesk SLA Tickets', type: 'metric', width: '1/4', metricValue: '7', metricChange: 'Avg SLA 4.2 hrs', color: 'amber', roles: ['OWNER', 'ADMIN', 'MANAGER', 'EMPLOYEE'] },
    { id: 'apt5', title: 'Monthly RWA Collection Trend', type: 'chart', width: 'full', chartType: 'area', color: 'indigo', roles: ['OWNER', 'ADMIN'] },
  ],
  [IndustryType.CUSTOM]: [],
};

export default function DashboardBuilderPage() {
  const [selectedIndustry, setSelectedIndustry] = useState<IndustryType>(IndustryType.EDUCATION);
  const [dashboardLayout, setDashboardLayout] = useState(DEFAULT_WIDGETS);
  const [activeTab, setActiveTab] = useState<'layout' | 'preview'>('layout');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showAddWidgetModal, setShowAddWidgetModal] = useState(false);

  // New Widget State
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<'metric' | 'chart' | 'table'>('metric');
  const [newWidth, setNewWidth] = useState<'1/4' | '1/3' | '1/2' | 'full'>('1/4');
  const [newColor, setNewColor] = useState('indigo');

  const widgets = dashboardLayout[selectedIndustry] || [];

  const handleMoveWidget = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= widgets.length) return;
    const newWidgets = [...widgets];
    const temp = newWidgets[idx];
    newWidgets[idx] = newWidgets[targetIdx];
    newWidgets[targetIdx] = temp;
    setDashboardLayout((prev) => ({ ...prev, [selectedIndustry]: newWidgets }));
  };

  const handleDeleteWidget = (id: string) => {
    setDashboardLayout((prev) => ({
      ...prev,
      [selectedIndustry]: prev[selectedIndustry].filter((w) => w.id !== id),
    }));
  };

  const handleAddWidget = () => {
    if (!newTitle.trim()) return;
    const widget: DashboardWidget = {
      id: `w-${Date.now()}`,
      title: newTitle,
      type: newType,
      width: newWidth,
      metricValue: newType === 'metric' ? '0' : undefined,
      metricChange: newType === 'metric' ? 'Initial metric' : undefined,
      chartType: newType === 'chart' ? 'area' : undefined,
      color: newColor,
      roles: ['OWNER', 'ADMIN'],
    };

    setDashboardLayout((prev) => ({
      ...prev,
      [selectedIndustry]: [...prev[selectedIndustry], widget],
    }));

    setNewTitle('');
    setShowAddWidgetModal(false);
  };

  const handleSave = () => {
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const currentIndMeta = INDUSTRY_REGISTRY[selectedIndustry];
  const IndIcon = currentIndMeta.icon;

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
              <SlidersHorizontal className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight flex items-center space-x-2">
                <span>Dynamic Dashboard Builder</span>
                <span className="text-xs font-mono font-normal px-2 py-0.5 bg-indigo-500/20 text-indigo-300 rounded-md border border-indigo-500/30">
                  Visual Layout Grid
                </span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Configure default industry dashboard templates: KPI metrics, analytics charts, and tenant overview blocks.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {saveSuccess && (
            <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs animate-fade-in">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Dashboard template published!</span>
            </div>
          )}
          <button
            onClick={() => setShowAddWidgetModal(true)}
            className="flex items-center space-x-1.5 px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-indigo-300 rounded-xl transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Widget Block</span>
          </button>
          <button
            onClick={handleSave}
            className="flex items-center space-x-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white rounded-xl shadow-lg shadow-indigo-600/25 transition"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save & Deploy</span>
          </button>
        </div>
      </div>

      {/* INDUSTRY SELECTOR ROW */}
      <div className="flex items-center justify-between flex-wrap gap-3 p-3 bg-slate-900/60 border border-slate-800/80 rounded-2xl backdrop-blur-sm">
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-xs uppercase font-mono tracking-wider text-slate-500 pl-2 pr-1">Target Industry:</span>
          {(
            [
              { id: IndustryType.EDUCATION, label: 'Education & Coaching', icon: GraduationCap, color: 'text-emerald-400' },
              { id: IndustryType.REAL_ESTATE, label: 'Real Estate', icon: Building2, color: 'text-amber-400' },
              { id: IndustryType.RETAIL_WHOLESALE, label: 'Retail & Wholesale', icon: ShoppingBag, color: 'text-blue-400' },
              { id: IndustryType.HEALTHCARE, label: 'Healthcare & Clinics', icon: Stethoscope, color: 'text-rose-400' },
              { id: IndustryType.RESTAURANT_HOTEL, label: 'Restaurant & Hotel', icon: UtensilsCrossed, color: 'text-orange-400' },
              { id: IndustryType.SERVICE_AGENCY, label: 'Digital Agency', icon: Briefcase, color: 'text-purple-400' },
              { id: IndustryType.GYM_FITNESS, label: 'Gym & Fitness', icon: Dumbbell, color: 'text-rose-400' },
              { id: IndustryType.APARTMENT_SOCIETY, label: 'Apartment & Society', icon: Home, color: 'text-sky-400' },
            ] as const
          ).map((ind) => {
            const Icon = ind.icon;
            const isSelected = selectedIndustry === ind.id;
            return (
              <button
                key={ind.id}
                onClick={() => setSelectedIndustry(ind.id)}
                className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'bg-slate-950/60 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800/60'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : ind.color}`} />
                <span>{ind.label}</span>
              </button>
            );
          })}
        </div>

        {/* VIEW TABS */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('layout')}
            className={`px-3 py-1 rounded-lg transition ${activeTab === 'layout' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
          >
            Widget Grid Layout
          </button>
          <button
            onClick={() => setActiveTab('preview')}
            className={`px-3 py-1 rounded-lg transition ${activeTab === 'preview' ? 'bg-slate-800 text-white font-medium' : 'text-slate-400 hover:text-white'}`}
          >
            Interactive Tenant Preview
          </button>
        </div>
      </div>

      {/* WIDGET GRID LAYOUT */}
      {activeTab === 'layout' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Configuring default dashboard canvas for <strong className="text-white">{currentIndMeta.name}</strong> ({widgets.length} active widgets)
            </span>
            <span className="text-xs font-mono text-slate-500">Auto-arranging responsive CSS Grid (12 cols)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {widgets.map((widget, idx) => {
              const colSpan =
                widget.width === 'full'
                  ? 'md:col-span-4'
                  : widget.width === '1/2'
                  ? 'md:col-span-2'
                  : widget.width === '1/3'
                  ? 'md:col-span-2 lg:col-span-1'
                  : 'md:col-span-1';

              return (
                <div
                  key={widget.id}
                  className={`bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between shadow-lg relative group hover:border-slate-700 transition ${colSpan}`}
                >
                  <div>
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
                      <div className="flex items-center space-x-2">
                        {widget.type === 'metric' && <TrendingUp className="w-4 h-4 text-emerald-400" />}
                        {widget.type === 'chart' && <BarChart3 className="w-4 h-4 text-indigo-400" />}
                        {widget.type === 'table' && <TableIcon className="w-4 h-4 text-blue-400" />}
                        <span className="text-xs font-semibold text-white truncate">{widget.title}</span>
                      </div>
                      <span className="text-[10px] font-mono uppercase bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-slate-400">
                        {widget.width}
                      </span>
                    </div>

                    {widget.type === 'metric' && (
                      <div className="py-2">
                        <div className="text-2xl font-bold font-mono text-white">{widget.metricValue}</div>
                        <div className="text-xs text-slate-400 mt-1">{widget.metricChange}</div>
                      </div>
                    )}

                    {widget.type === 'chart' && (
                      <div className="py-4 flex items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/60 my-2">
                        <div className="text-center">
                          <BarChart3 className="w-8 h-8 text-indigo-400 mx-auto opacity-70 mb-1" />
                          <span className="text-[11px] font-mono text-slate-400">{widget.chartType?.toUpperCase()} Visualizer</span>
                        </div>
                      </div>
                    )}

                    {widget.type === 'table' && (
                      <div className="py-4 flex items-center justify-center bg-slate-950/60 rounded-xl border border-slate-800/60 my-2">
                        <div className="text-center">
                          <TableIcon className="w-8 h-8 text-blue-400 mx-auto opacity-70 mb-1" />
                          <span className="text-[11px] font-mono text-slate-400">Dynamic Record Table Feed</span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 mt-2">
                    <div className="flex items-center space-x-1">
                      <button
                        disabled={idx === 0}
                        onClick={() => handleMoveWidget(idx, 'up')}
                        className="p-1 rounded bg-slate-950 text-slate-400 hover:text-white disabled:opacity-20"
                        title="Move Up"
                      >
                        <MoveUp className="w-3 h-3" />
                      </button>
                      <button
                        disabled={idx === widgets.length - 1}
                        onClick={() => handleMoveWidget(idx, 'down')}
                        className="p-1 rounded bg-slate-950 text-slate-400 hover:text-white disabled:opacity-20"
                        title="Move Down"
                      >
                        <MoveDown className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center space-x-1">
                      <span className="text-[9px] font-mono text-slate-500 bg-slate-950 px-1.5 py-0.5 rounded">
                        {widget.roles.length} Roles
                      </span>
                      <button
                        onClick={() => handleDeleteWidget(widget.id)}
                        className="p-1 rounded bg-slate-950 text-slate-500 hover:text-rose-400 transition"
                        title="Delete widget"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* INTERACTIVE PREVIEW */}
      {activeTab === 'preview' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6">
          <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-800">
            <div className="flex items-center space-x-3">
              <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping"></div>
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Live Tenant Simulation — {currentIndMeta.name}
                </h3>
                <p className="text-xs text-slate-400">
                  This is the exact view an organization admin sees when opening their BusinessOS dashboard.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono px-3 py-1 bg-slate-950 border border-slate-800 rounded-xl text-slate-400">
              Role: OWNER
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {widgets.map((widget) => {
              const colSpan =
                widget.width === 'full'
                  ? 'md:col-span-4'
                  : widget.width === '1/2'
                  ? 'md:col-span-2'
                  : widget.width === '1/3'
                  ? 'md:col-span-2 lg:col-span-1'
                  : 'md:col-span-1';

              if (widget.type === 'metric') {
                return (
                  <div key={widget.id} className={`bg-slate-950 border border-slate-800/80 rounded-2xl p-5 ${colSpan}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-400">{widget.title}</span>
                      <TrendingUp className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-2xl font-bold font-mono text-white mt-3">{widget.metricValue}</div>
                    <div className="text-xs text-emerald-400 font-medium mt-1">{widget.metricChange}</div>
                  </div>
                );
              }

              if (widget.type === 'chart') {
                return (
                  <div key={widget.id} className={`bg-slate-950 border border-slate-800/80 rounded-2xl p-5 ${colSpan}`}>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-medium text-white">{widget.title}</span>
                      <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded">
                        Real-Time
                      </span>
                    </div>
                    <div className="h-44 flex items-end justify-between gap-2 px-2 pt-6">
                      {[40, 65, 30, 85, 95, 75, 110, 90, 130, 105, 140, 160].map((val, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1 group">
                          <div
                            style={{ height: `${(val / 160) * 100}%` }}
                            className="w-full bg-indigo-600/60 hover:bg-indigo-500 rounded-t transition-all duration-300"
                          ></div>
                          <span className="text-[9px] font-mono text-slate-600 group-hover:text-slate-400">
                            {['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][i]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              if (widget.type === 'table') {
                return (
                  <div key={widget.id} className={`bg-slate-950 border border-slate-800/80 rounded-2xl p-5 ${colSpan}`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-medium text-white">{widget.title}</span>
                      <button className="text-xs text-indigo-400 hover:text-indigo-300">View All</button>
                    </div>
                    <div className="divide-y divide-slate-800 text-xs">
                      {[
                        { title: 'Sarah Jenkins enrolled in Computer Science 2026', time: '12m ago', status: 'Success' },
                        { title: 'Tuition invoice #INV-2901 paid ($1,400)', time: '45m ago', status: 'Completed' },
                        { title: 'New batch allocation: Physics Lab II', time: '2h ago', status: 'Active' },
                      ].map((item, idx) => (
                        <div key={idx} className="py-2.5 flex items-center justify-between">
                          <span className="text-slate-300">{item.title}</span>
                          <div className="flex items-center space-x-2">
                            <span className="text-[10px] font-mono text-slate-500">{item.time}</span>
                            <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                              {item.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              }

              return null;
            })}
          </div>
        </div>
      )}

      {/* ADD WIDGET MODAL */}
      {showAddWidgetModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Plus className="w-4 h-4 text-indigo-400" />
              <span>Add Dashboard Widget Block</span>
            </h3>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-slate-400 block mb-1">Widget Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Weekly New Enquiries"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Widget Type</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['metric', 'chart', 'table'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNewType(t)}
                      className={`py-2 px-3 rounded-xl text-xs font-medium border capitalize transition ${
                        newType === t
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-slate-950 text-slate-400 border-slate-800'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Grid Column Width</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['1/4', '1/3', '1/2', 'full'] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setNewWidth(w)}
                      className={`py-1.5 px-2 rounded-xl text-xs font-mono border transition ${
                        newWidth === w
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-slate-950 text-slate-400 border-slate-800'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setShowAddWidgetModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={handleAddWidget}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white rounded-xl"
              >
                Add to Dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
