import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type GymMemberStatus = 'ACTIVE' | 'EXPIRING_SOON' | 'FROZEN' | 'EXPIRED';
export type GymZone = 'Main Floor' | 'CrossFit Rig' | 'Cardio Deck' | 'Recovery Sauna';
export type EquipmentStatus = 'OPERATIONAL' | 'MAINTENANCE_DUE' | 'OUT_OF_ORDER';

export interface IGymBodyMetric {
  id: string;
  recordedAt: string;
  weightKg: number;
  heightCm: number;
  bmi: number;
  bodyFatPct: number;
  muscleMassKg: number;
  waistCm: number;
}

export interface IGymPersonalRecord {
  id: string;
  exercise: string;
  weightKg: number;
  reps: number;
  recordedAt: string;
}

export interface IGymMember {
  id: string;
  memberCode: string;
  qrToken: string;
  fullName: string;
  phone: string;
  email: string;
  emergencyContact: string;
  goal: string;
  planId: string;
  planName: string;
  status: GymMemberStatus;
  startDate: string;
  expiryDate: string;
  freezeReason?: string;
  trainerId?: string;
  trainerName?: string;
  ptCreditsRemaining: number;
  lockerNumber?: string;
  balanceDue: number;
  streakDays: number;
  totalVisits: number;
  lastCheckInAt?: string;
  bodyMetrics: IGymBodyMetric[];
  personalRecords: IGymPersonalRecord[];
}

export interface IGymPlan {
  id: string;
  name: string;
  durationDays: number;
  price: number;
  accessWindow: '24/7 All-Access' | 'Off-Peak (6AM-4PM)' | 'VIP + PT + Sauna';
  includedPtSessions: number;
  freezeLimitDays: number;
  activeMembersCount: number;
}

export interface IGymCheckInLog {
  id: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  qrToken: string;
  zone: GymZone;
  timestamp: string;
  checkedOutAt?: string;
  result: 'GRANTED' | 'DENIED_FROZEN' | 'DENIED_EXPIRED' | 'DENIED_UNKNOWN';
  note: string;
}

export interface IGymClassSession {
  id: string;
  title: string;
  category: 'HIIT' | 'Strength' | 'CrossFit' | 'Yoga' | 'Cycling' | 'Boxing';
  coachName: string;
  studioRoom: string;
  dayTime: string;
  durationMin: number;
  capacity: number;
  enrolledMemberIds: string[];
  waitlistMemberIds: string[];
}

export interface IGymTrainer {
  id: string;
  name: string;
  specialty: string;
  certification: string;
  phone: string;
  commissionPct: number;
  activeClients: number;
  rating: number;
  availability: string;
}

export interface IGymPtBooking {
  id: string;
  memberId: string;
  memberName: string;
  trainerId: string;
  trainerName: string;
  scheduledAt: string;
  focusArea: string;
  fee: number;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED';
}

export interface IGymWorkoutTemplate {
  id: string;
  title: string;
  category: 'Strength' | 'Hypertrophy' | 'HIIT' | 'CrossFit WOD' | 'Mobility';
  difficulty: 'Beginner' | 'Intermediate' | 'RX Elite';
  durationMin: number;
  movements: string[];
  publishedDate: string;
}

export interface IGymEquipmentAsset {
  id: string;
  assetCode: string;
  name: string;
  zone: GymZone;
  brand: string;
  status: EquipmentStatus;
  lastServicedAt: string;
  nextServiceDue: string;
  issueNote?: string;
}

export interface IGymInvoice {
  id: string;
  invoiceNo: string;
  memberId: string;
  memberName: string;
  description: string;
  amount: number;
  paidAt?: string;
  method?: 'UPI' | 'CARD' | 'CASH' | 'AUTO_DEBIT';
  status: 'PAID' | 'PENDING' | 'OVERDUE';
}

const INITIAL_PLANS: IGymPlan[] = [
  {
    id: 'plan-monthly-pro',
    name: 'All-Access Monthly Pro',
    durationDays: 30,
    price: 2499,
    accessWindow: '24/7 All-Access',
    includedPtSessions: 1,
    freezeLimitDays: 7,
    activeMembersCount: 142,
  },
  {
    id: 'plan-quarterly-perf',
    name: 'Performance Quarterly + Classes',
    durationDays: 90,
    price: 6499,
    accessWindow: '24/7 All-Access',
    includedPtSessions: 4,
    freezeLimitDays: 15,
    activeMembersCount: 86,
  },
  {
    id: 'plan-annual-vip',
    name: 'IronCore Annual VIP + Sauna',
    durationDays: 365,
    price: 19999,
    accessWindow: 'VIP + PT + Sauna',
    includedPtSessions: 12,
    freezeLimitDays: 45,
    activeMembersCount: 64,
  },
  {
    id: 'plan-offpeak',
    name: 'Daylight Off-Peak Pass',
    durationDays: 30,
    price: 1699,
    accessWindow: 'Off-Peak (6AM-4PM)',
    includedPtSessions: 0,
    freezeLimitDays: 0,
    activeMembersCount: 39,
  },
];

const INITIAL_TRAINERS: IGymTrainer[] = [
  {
    id: 'tr-1',
    name: 'Coach Vikram Rathore',
    specialty: 'Strength & Powerlifting',
    certification: 'NSCA-CSCS • Level 2',
    phone: '+91 98610 11220',
    commissionPct: 40,
    activeClients: 18,
    rating: 4.9,
    availability: 'Mon-Sat • 6AM - 12PM, 5PM - 9PM',
  },
  {
    id: 'tr-2',
    name: 'Coach Rhea Nair',
    specialty: 'HIIT, Functional & Fat Loss',
    certification: 'ACE Certified • CrossFit L1',
    phone: '+91 98610 22331',
    commissionPct: 35,
    activeClients: 15,
    rating: 4.8,
    availability: 'Mon-Sat • 7AM - 1PM, 4PM - 8PM',
  },
  {
    id: 'tr-3',
    name: 'Coach Arjun Das',
    specialty: 'Athletic Conditioning & Mobility',
    certification: 'NASM-CPT • Rehab Specialist',
    phone: '+91 98610 33442',
    commissionPct: 35,
    activeClients: 12,
    rating: 4.9,
    availability: 'Tue-Sun • 6AM - 11AM, 5PM - 9PM',
  },
];

const INITIAL_MEMBERS: IGymMember[] = [
  {
    id: 'mem-1',
    memberCode: 'GYM-1001',
    qrToken: 'QR-IC-1001',
    fullName: 'Ananya Patra',
    phone: '+91 94370 12001',
    email: 'ananya.patra@ironcorefit.com',
    emergencyContact: '+91 94370 99001',
    goal: 'Lean Strength & Half-Marathon Conditioning',
    planId: 'plan-annual-vip',
    planName: 'IronCore Annual VIP + Sauna',
    status: 'ACTIVE',
    startDate: '2026-04-01',
    expiryDate: '2027-04-01',
    trainerId: 'tr-2',
    trainerName: 'Coach Rhea Nair',
    ptCreditsRemaining: 8,
    lockerNumber: 'L-14',
    balanceDue: 0,
    streakDays: 19,
    totalVisits: 146,
    lastCheckInAt: '2026-12-14 06:42',
    bodyMetrics: [
      {
        id: 'bm-1',
        recordedAt: '2026-10-15',
        weightKg: 62.4,
        heightCm: 165,
        bmi: 22.9,
        bodyFatPct: 24.5,
        muscleMassKg: 26.8,
        waistCm: 72,
      },
      {
        id: 'bm-2',
        recordedAt: '2026-12-10',
        weightKg: 59.8,
        heightCm: 165,
        bmi: 22.0,
        bodyFatPct: 21.2,
        muscleMassKg: 27.6,
        waistCm: 69,
      },
    ],
    personalRecords: [
      { id: 'pr-1', exercise: 'Back Squat', weightKg: 85, reps: 5, recordedAt: '2026-12-08' },
      { id: 'pr-2', exercise: 'Deadlift', weightKg: 105, reps: 3, recordedAt: '2026-12-11' },
    ],
  },
  {
    id: 'mem-2',
    memberCode: 'GYM-1002',
    qrToken: 'QR-IC-1002',
    fullName: 'Rohan Senapati',
    phone: '+91 94370 12002',
    email: 'rohan.s@ironcorefit.com',
    emergencyContact: '+91 94370 99002',
    goal: 'Hypertrophy & Bench Press 100kg Target',
    planId: 'plan-quarterly-perf',
    planName: 'Performance Quarterly + Classes',
    status: 'EXPIRING_SOON',
    startDate: '2026-09-20',
    expiryDate: '2026-12-19',
    trainerId: 'tr-1',
    trainerName: 'Coach Vikram Rathore',
    ptCreditsRemaining: 3,
    lockerNumber: 'L-08',
    balanceDue: 6499,
    streakDays: 11,
    totalVisits: 78,
    lastCheckInAt: '2026-12-13 18:15',
    bodyMetrics: [
      {
        id: 'bm-3',
        recordedAt: '2026-12-05',
        weightKg: 76.2,
        heightCm: 176,
        bmi: 24.6,
        bodyFatPct: 16.4,
        muscleMassKg: 35.9,
        waistCm: 81,
      },
    ],
    personalRecords: [
      { id: 'pr-3', exercise: 'Bench Press', weightKg: 95, reps: 2, recordedAt: '2026-12-09' },
    ],
  },
  {
    id: 'mem-3',
    memberCode: 'GYM-1003',
    qrToken: 'QR-IC-1003',
    fullName: 'Siddharth Panda',
    phone: '+91 94370 12003',
    email: 'siddharth.p@ironcorefit.com',
    emergencyContact: '+91 94370 99003',
    goal: 'Mobility & Travel Recovery',
    planId: 'plan-monthly-pro',
    planName: 'All-Access Monthly Pro',
    status: 'FROZEN',
    freezeReason: 'Outstation work travel (10 days)',
    startDate: '2026-11-10',
    expiryDate: '2026-12-20',
    ptCreditsRemaining: 1,
    balanceDue: 0,
    streakDays: 0,
    totalVisits: 24,
    bodyMetrics: [],
    personalRecords: [],
  },
  {
    id: 'mem-4',
    memberCode: 'GYM-1004',
    qrToken: 'QR-IC-1004',
    fullName: 'Meera Mohanty',
    phone: '+91 94370 12004',
    email: 'meera.m@ironcorefit.com',
    emergencyContact: '+91 94370 99004',
    goal: 'CrossFit & Metabolic Conditioning',
    planId: 'plan-monthly-pro',
    planName: 'All-Access Monthly Pro',
    status: 'ACTIVE',
    startDate: '2026-12-01',
    expiryDate: '2027-01-01',
    trainerId: 'tr-3',
    trainerName: 'Coach Arjun Das',
    ptCreditsRemaining: 2,
    lockerNumber: 'L-22',
    balanceDue: 0,
    streakDays: 9,
    totalVisits: 41,
    lastCheckInAt: '2026-12-14 07:10',
    bodyMetrics: [],
    personalRecords: [
      { id: 'pr-4', exercise: '5K Row', weightKg: 0, reps: 1, recordedAt: '2026-12-10' },
    ],
  },
  {
    id: 'mem-5',
    memberCode: 'GYM-1005',
    qrToken: 'QR-IC-1005',
    fullName: 'Karan Behera',
    phone: '+91 94370 12005',
    email: 'karan.b@ironcorefit.com',
    emergencyContact: '+91 94370 99005',
    goal: 'General Fitness & Cardio',
    planId: 'plan-offpeak',
    planName: 'Daylight Off-Peak Pass',
    status: 'EXPIRED',
    startDate: '2026-11-01',
    expiryDate: '2026-12-01',
    ptCreditsRemaining: 0,
    balanceDue: 1699,
    streakDays: 0,
    totalVisits: 18,
    bodyMetrics: [],
    personalRecords: [],
  },
];

const INITIAL_CHECKINS: IGymCheckInLog[] = [
  {
    id: 'chk-1',
    memberId: 'mem-1',
    memberCode: 'GYM-1001',
    memberName: 'Ananya Patra',
    qrToken: 'QR-IC-1001',
    zone: 'Main Floor',
    timestamp: '2026-12-14 06:42',
    result: 'GRANTED',
    note: 'VIP 24/7 access verified',
  },
  {
    id: 'chk-2',
    memberId: 'mem-4',
    memberCode: 'GYM-1004',
    memberName: 'Meera Mohanty',
    qrToken: 'QR-IC-1004',
    zone: 'CrossFit Rig',
    timestamp: '2026-12-14 07:10',
    result: 'GRANTED',
    note: 'Morning WOD class entry',
  },
  {
    id: 'chk-3',
    memberId: 'mem-3',
    memberCode: 'GYM-1003',
    memberName: 'Siddharth Panda',
    qrToken: 'QR-IC-1003',
    zone: 'Main Floor',
    timestamp: '2026-12-13 19:05',
    result: 'DENIED_FROZEN',
    note: 'Turnstile blocked — membership currently frozen',
  },
];

const INITIAL_CLASSES: IGymClassSession[] = [
  {
    id: 'cls-1',
    title: 'Metabolic HIIT Burn',
    category: 'HIIT',
    coachName: 'Coach Rhea Nair',
    studioRoom: 'Turf Arena A',
    dayTime: 'Today • 06:30 PM',
    durationMin: 45,
    capacity: 18,
    enrolledMemberIds: ['mem-1', 'mem-4'],
    waitlistMemberIds: [],
  },
  {
    id: 'cls-2',
    title: 'Barbell Strength & Squat Lab',
    category: 'Strength',
    coachName: 'Coach Vikram Rathore',
    studioRoom: 'Powerlifting Bay',
    dayTime: 'Today • 07:30 PM',
    durationMin: 60,
    capacity: 2,
    enrolledMemberIds: ['mem-1', 'mem-2'],
    waitlistMemberIds: ['mem-4'],
  },
  {
    id: 'cls-3',
    title: 'Sunrise Flow Yoga & Mobility',
    category: 'Yoga',
    coachName: 'Coach Arjun Das',
    studioRoom: 'Zen Studio B',
    dayTime: 'Tomorrow • 07:00 AM',
    durationMin: 50,
    capacity: 20,
    enrolledMemberIds: ['mem-1'],
    waitlistMemberIds: [],
  },
  {
    id: 'cls-4',
    title: 'IronCore CrossFit WOD',
    category: 'CrossFit',
    coachName: 'Coach Rhea Nair',
    studioRoom: 'CrossFit Rig',
    dayTime: 'Tomorrow • 06:00 PM',
    durationMin: 55,
    capacity: 16,
    enrolledMemberIds: ['mem-4', 'mem-2'],
    waitlistMemberIds: [],
  },
];

const INITIAL_PT_BOOKINGS: IGymPtBooking[] = [
  {
    id: 'pt-1',
    memberId: 'mem-1',
    memberName: 'Ananya Patra',
    trainerId: 'tr-2',
    trainerName: 'Coach Rhea Nair',
    scheduledAt: '2026-12-15 07:30',
    focusArea: 'Lower Body Power & Tempo Conditioning',
    fee: 1200,
    status: 'SCHEDULED',
  },
  {
    id: 'pt-2',
    memberId: 'mem-2',
    memberName: 'Rohan Senapati',
    trainerId: 'tr-1',
    trainerName: 'Coach Vikram Rathore',
    scheduledAt: '2026-12-14 18:30',
    focusArea: '100kg Bench Press Peak Block',
    fee: 1500,
    status: 'SCHEDULED',
  },
];

const INITIAL_WORKOUTS: IGymWorkoutTemplate[] = [
  {
    id: 'wod-1',
    title: 'Monday Grind: Upper Push + Engine',
    category: 'Strength',
    difficulty: 'Intermediate',
    durationMin: 55,
    movements: ['Barbell Bench Press 4x6 @ 80%', 'Incline DB Press 3x10', 'Weighted Dips 3x8', '12-Min Assault Bike EMOM'],
    publishedDate: '2026-12-14',
  },
  {
    id: 'wod-2',
    title: 'IronCore Benchmark: "Tidal 21"',
    category: 'CrossFit WOD',
    difficulty: 'RX Elite',
    durationMin: 35,
    movements: ['21-15-9 Thrusters (42.5kg/30kg)', 'Pull-Ups', '400m Run Finisher'],
    publishedDate: '2026-12-14',
  },
];

const INITIAL_EQUIPMENT: IGymEquipmentAsset[] = [
  {
    id: 'eq-1',
    assetCode: 'EQ-CARDIO-01',
    name: 'Technogym Skillrun Treadmill #1',
    zone: 'Cardio Deck',
    brand: 'Technogym',
    status: 'OPERATIONAL',
    lastServicedAt: '2026-11-28',
    nextServiceDue: '2027-01-28',
  },
  {
    id: 'eq-2',
    assetCode: 'EQ-RACK-04',
    name: 'Rogue Monster Squat Rack #4',
    zone: 'Main Floor',
    brand: 'Rogue Fitness',
    status: 'OPERATIONAL',
    lastServicedAt: '2026-12-01',
    nextServiceDue: '2027-03-01',
  },
  {
    id: 'eq-3',
    assetCode: 'EQ-CABLE-02',
    name: 'Dual Adjustable Pulley Tower',
    zone: 'Main Floor',
    brand: 'Life Fitness',
    status: 'MAINTENANCE_DUE',
    lastServicedAt: '2026-09-10',
    nextServiceDue: '2026-12-15',
    issueNote: 'Left stack cable tension adjustment due',
  },
  {
    id: 'eq-4',
    assetCode: 'EQ-SAUNA-01',
    name: 'Infrared Recovery Sauna Cabin',
    zone: 'Recovery Sauna',
    brand: 'Clearlight',
    status: 'OPERATIONAL',
    lastServicedAt: '2026-12-05',
    nextServiceDue: '2027-02-05',
  },
];

const INITIAL_INVOICES: IGymInvoice[] = [
  {
    id: 'inv-1',
    invoiceNo: 'GYM-INV-2041',
    memberId: 'mem-1',
    memberName: 'Ananya Patra',
    description: 'IronCore Annual VIP + Sauna (Renewal)',
    amount: 19999,
    paidAt: '2026-04-01',
    method: 'UPI',
    status: 'PAID',
  },
  {
    id: 'inv-2',
    invoiceNo: 'GYM-INV-2088',
    memberId: 'mem-2',
    memberName: 'Rohan Senapati',
    description: 'Performance Quarterly + Classes (Upcoming Renewal)',
    amount: 6499,
    status: 'PENDING',
  },
  {
    id: 'inv-3',
    invoiceNo: 'GYM-INV-2092',
    memberId: 'mem-5',
    memberName: 'Karan Behera',
    description: 'Daylight Off-Peak Pass (Overdue Renewal)',
    amount: 1699,
    status: 'OVERDUE',
  },
];

interface GymState {
  members: IGymMember[];
  plans: IGymPlan[];
  checkIns: IGymCheckInLog[];
  classes: IGymClassSession[];
  trainers: IGymTrainer[];
  ptBookings: IGymPtBooking[];
  workouts: IGymWorkoutTemplate[];
  equipment: IGymEquipmentAsset[];
  invoices: IGymInvoice[];

  addMember: (payload: {
    fullName: string;
    phone: string;
    email: string;
    goal: string;
    planId: string;
    trainerId?: string;
    lockerNumber?: string;
  }) => IGymMember;
  renewMemberPlan: (memberId: string, planId: string) => void;
  toggleFreezeMember: (memberId: string, reason?: string) => void;
  processQrCheckIn: (codeOrToken: string, zone: GymZone) => IGymCheckInLog;
  checkOutFloorEntry: (checkInId: string) => void;
  bookOrWaitlistClass: (classId: string, memberId: string) => { status: 'ENROLLED' | 'WAITLISTED' | 'ALREADY' };
  cancelClassBooking: (classId: string, memberId: string) => void;
  schedulePtSession: (payload: {
    memberId: string;
    trainerId: string;
    scheduledAt: string;
    focusArea: string;
    fee: number;
  }) => void;
  completePtSession: (bookingId: string) => void;
  logBodyMetric: (
    memberId: string,
    payload: { weightKg: number; heightCm: number; bodyFatPct: number; muscleMassKg: number; waistCm: number },
  ) => void;
  logPersonalRecord: (memberId: string, payload: { exercise: string; weightKg: number; reps: number }) => void;
  addWorkoutTemplate: (payload: Omit<IGymWorkoutTemplate, 'id' | 'publishedDate'>) => void;
  addPlan: (payload: Omit<IGymPlan, 'id' | 'activeMembersCount'>) => void;
  updateEquipmentStatus: (assetId: string, status: EquipmentStatus, issueNote?: string) => void;
  markInvoicePaid: (invoiceId: string, method: 'UPI' | 'CARD' | 'CASH' | 'AUTO_DEBIT') => void;
}

export const useGymStore = create<GymState>()(
  persist(
    (set, get) => ({
      members: INITIAL_MEMBERS,
      plans: INITIAL_PLANS,
      checkIns: INITIAL_CHECKINS,
      classes: INITIAL_CLASSES,
      trainers: INITIAL_TRAINERS,
      ptBookings: INITIAL_PT_BOOKINGS,
      workouts: INITIAL_WORKOUTS,
      equipment: INITIAL_EQUIPMENT,
      invoices: INITIAL_INVOICES,

      addMember: (payload) => {
        const state = get();
        const plan = state.plans.find((p) => p.id === payload.planId) || state.plans[0];
        const trainer = state.trainers.find((t) => t.id === payload.trainerId);
        const seq = 1001 + state.members.length;
        const start = new Date();
        const expiry = new Date(start.getTime() + plan.durationDays * 86400000);
        const newMember: IGymMember = {
          id: `mem-${Date.now()}`,
          memberCode: `GYM-${seq}`,
          qrToken: `QR-IC-${seq}`,
          fullName: payload.fullName.trim(),
          phone: payload.phone.trim(),
          email: payload.email.trim(),
          emergencyContact: payload.phone.trim(),
          goal: payload.goal.trim() || 'General Strength & Conditioning',
          planId: plan.id,
          planName: plan.name,
          status: 'ACTIVE',
          startDate: start.toISOString().slice(0, 10),
          expiryDate: expiry.toISOString().slice(0, 10),
          trainerId: trainer?.id,
          trainerName: trainer?.name,
          ptCreditsRemaining: plan.includedPtSessions,
          lockerNumber: payload.lockerNumber?.trim() || undefined,
          balanceDue: plan.price,
          streakDays: 0,
          totalVisits: 0,
          bodyMetrics: [],
          personalRecords: [],
        };

        const invoice: IGymInvoice = {
          id: `inv-${Date.now()}`,
          invoiceNo: `GYM-INV-${2100 + state.invoices.length}`,
          memberId: newMember.id,
          memberName: newMember.fullName,
          description: `${plan.name} (New Enrollment)`,
          amount: plan.price,
          status: 'PENDING',
        };

        set({
          members: [newMember, ...state.members],
          invoices: [invoice, ...state.invoices],
          plans: state.plans.map((p) =>
            p.id === plan.id ? { ...p, activeMembersCount: p.activeMembersCount + 1 } : p,
          ),
        });
        return newMember;
      },

      renewMemberPlan: (memberId, planId) => {
        const state = get();
        const plan = state.plans.find((p) => p.id === planId) || state.plans[0];
        const member = state.members.find((m) => m.id === memberId);
        if (!member) return;
        const baseTime = Math.max(Date.now(), new Date(member.expiryDate).getTime());
        const nextExpiry = new Date(baseTime + plan.durationDays * 86400000).toISOString().slice(0, 10);

        const invoice: IGymInvoice = {
          id: `inv-${Date.now()}`,
          invoiceNo: `GYM-INV-${2100 + state.invoices.length}`,
          memberId: member.id,
          memberName: member.fullName,
          description: `${plan.name} (Renewal)`,
          amount: plan.price,
          status: 'PENDING',
        };

        set({
          members: state.members.map((m) =>
            m.id === memberId
              ? {
                  ...m,
                  planId: plan.id,
                  planName: plan.name,
                  status: 'ACTIVE',
                  expiryDate: nextExpiry,
                  ptCreditsRemaining: m.ptCreditsRemaining + plan.includedPtSessions,
                  balanceDue: m.balanceDue + plan.price,
                  freezeReason: undefined,
                }
              : m,
          ),
          invoices: [invoice, ...state.invoices],
        });
      },

      toggleFreezeMember: (memberId, reason) => {
        set((state) => ({
          members: state.members.map((m) => {
            if (m.id !== memberId) return m;
            if (m.status === 'FROZEN') {
              const extended = new Date(new Date(m.expiryDate).getTime() + 7 * 86400000)
                .toISOString()
                .slice(0, 10);
              return { ...m, status: 'ACTIVE', freezeReason: undefined, expiryDate: extended };
            }
            return {
              ...m,
              status: 'FROZEN',
              freezeReason: reason?.trim() || 'Member requested freeze',
            };
          }),
        }));
      },

      processQrCheckIn: (codeOrToken, zone) => {
        const state = get();
        const q = codeOrToken.trim().toLowerCase();
        const member = state.members.find(
          (m) =>
            m.qrToken.toLowerCase() === q ||
            m.memberCode.toLowerCase() === q ||
            m.fullName.toLowerCase().includes(q),
        );
        const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);

        if (!member) {
          const denied: IGymCheckInLog = {
            id: `chk-${Date.now()}`,
            memberId: 'unknown',
            memberCode: codeOrToken.toUpperCase(),
            memberName: 'Unrecognized Pass',
            qrToken: codeOrToken,
            zone,
            timestamp: nowStr,
            result: 'DENIED_UNKNOWN',
            note: 'QR pass or member code not found in directory',
          };
          set({ checkIns: [denied, ...state.checkIns] });
          return denied;
        }

        if (member.status === 'FROZEN') {
          const denied: IGymCheckInLog = {
            id: `chk-${Date.now()}`,
            memberId: member.id,
            memberCode: member.memberCode,
            memberName: member.fullName,
            qrToken: member.qrToken,
            zone,
            timestamp: nowStr,
            result: 'DENIED_FROZEN',
            note: member.freezeReason || 'Membership is currently frozen',
          };
          set({ checkIns: [denied, ...state.checkIns] });
          return denied;
        }

        if (member.status === 'EXPIRED') {
          const denied: IGymCheckInLog = {
            id: `chk-${Date.now()}`,
            memberId: member.id,
            memberCode: member.memberCode,
            memberName: member.fullName,
            qrToken: member.qrToken,
            zone,
            timestamp: nowStr,
            result: 'DENIED_EXPIRED',
            note: `Plan expired on ${member.expiryDate} — renewal required`,
          };
          set({ checkIns: [denied, ...state.checkIns] });
          return denied;
        }

        const granted: IGymCheckInLog = {
          id: `chk-${Date.now()}`,
          memberId: member.id,
          memberCode: member.memberCode,
          memberName: member.fullName,
          qrToken: member.qrToken,
          zone,
          timestamp: nowStr,
          result: 'GRANTED',
          note: `${member.planName} • Turnstile unlocked`,
        };

        set({
          checkIns: [granted, ...state.checkIns],
          members: state.members.map((m) =>
            m.id === member.id
              ? {
                  ...m,
                  streakDays: m.streakDays + 1,
                  totalVisits: m.totalVisits + 1,
                  lastCheckInAt: nowStr,
                }
              : m,
          ),
        });
        return granted;
      },

      checkOutFloorEntry: (checkInId) => {
        const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
        set((state) => ({
          checkIns: state.checkIns.map((c) =>
            c.id === checkInId ? { ...c, checkedOutAt: nowStr } : c,
          ),
        }));
      },

      bookOrWaitlistClass: (classId, memberId) => {
        const state = get();
        const cls = state.classes.find((c) => c.id === classId);
        if (!cls) return { status: 'ALREADY' };
        if (cls.enrolledMemberIds.includes(memberId) || cls.waitlistMemberIds.includes(memberId)) {
          return { status: 'ALREADY' };
        }
        if (cls.enrolledMemberIds.length < cls.capacity) {
          set({
            classes: state.classes.map((c) =>
              c.id === classId ? { ...c, enrolledMemberIds: [...c.enrolledMemberIds, memberId] } : c,
            ),
          });
          return { status: 'ENROLLED' };
        }
        set({
          classes: state.classes.map((c) =>
            c.id === classId ? { ...c, waitlistMemberIds: [...c.waitlistMemberIds, memberId] } : c,
          ),
        });
        return { status: 'WAITLISTED' };
      },

      cancelClassBooking: (classId, memberId) => {
        set((state) => ({
          classes: state.classes.map((c) => {
            if (c.id !== classId) return c;
            const nextEnrolled = c.enrolledMemberIds.filter((id) => id !== memberId);
            const nextWaitlist = c.waitlistMemberIds.filter((id) => id !== memberId);
            // Auto-promote first person from waitlist if a spot opened
            if (nextEnrolled.length < c.capacity && nextWaitlist.length > 0 && c.enrolledMemberIds.includes(memberId)) {
              const [promoted, ...rest] = nextWaitlist;
              return {
                ...c,
                enrolledMemberIds: [...nextEnrolled, promoted],
                waitlistMemberIds: rest,
              };
            }
            return { ...c, enrolledMemberIds: nextEnrolled, waitlistMemberIds: nextWaitlist };
          }),
        }));
      },

      schedulePtSession: (payload) => {
        const state = get();
        const member = state.members.find((m) => m.id === payload.memberId);
        const trainer = state.trainers.find((t) => t.id === payload.trainerId);
        if (!member || !trainer) return;
        const booking: IGymPtBooking = {
          id: `pt-${Date.now()}`,
          memberId: member.id,
          memberName: member.fullName,
          trainerId: trainer.id,
          trainerName: trainer.name,
          scheduledAt: payload.scheduledAt,
          focusArea: payload.focusArea.trim() || '1-on-1 Strength & Conditioning',
          fee: payload.fee,
          status: 'SCHEDULED',
        };
        set({ ptBookings: [booking, ...state.ptBookings] });
      },

      completePtSession: (bookingId) => {
        const state = get();
        const booking = state.ptBookings.find((b) => b.id === bookingId);
        if (!booking || booking.status === 'COMPLETED') return;
        set({
          ptBookings: state.ptBookings.map((b) =>
            b.id === bookingId ? { ...b, status: 'COMPLETED' } : b,
          ),
          members: state.members.map((m) =>
            m.id === booking.memberId
              ? { ...m, ptCreditsRemaining: Math.max(0, m.ptCreditsRemaining - 1) }
              : m,
          ),
        });
      },

      logBodyMetric: (memberId, payload) => {
        const heightM = Math.max(1.0, payload.heightCm / 100);
        const bmi = Number((payload.weightKg / (heightM * heightM)).toFixed(1));
        const metric: IGymBodyMetric = {
          id: `bm-${Date.now()}`,
          recordedAt: new Date().toISOString().slice(0, 10),
          weightKg: payload.weightKg,
          heightCm: payload.heightCm,
          bmi,
          bodyFatPct: payload.bodyFatPct,
          muscleMassKg: payload.muscleMassKg,
          waistCm: payload.waistCm,
        };
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, bodyMetrics: [...m.bodyMetrics, metric] } : m,
          ),
        }));
      },

      logPersonalRecord: (memberId, payload) => {
        const pr: IGymPersonalRecord = {
          id: `pr-${Date.now()}`,
          exercise: payload.exercise.trim(),
          weightKg: payload.weightKg,
          reps: payload.reps,
          recordedAt: new Date().toISOString().slice(0, 10),
        };
        set((state) => ({
          members: state.members.map((m) =>
            m.id === memberId ? { ...m, personalRecords: [pr, ...m.personalRecords] } : m,
          ),
        }));
      },

      addWorkoutTemplate: (payload) => {
        const tpl: IGymWorkoutTemplate = {
          ...payload,
          id: `wod-${Date.now()}`,
          publishedDate: new Date().toISOString().slice(0, 10),
        };
        set((state) => ({ workouts: [tpl, ...state.workouts] }));
      },

      addPlan: (payload) => {
        const plan: IGymPlan = {
          ...payload,
          id: `plan-${Date.now()}`,
          activeMembersCount: 0,
        };
        set((state) => ({ plans: [...state.plans, plan] }));
      },

      updateEquipmentStatus: (assetId, status, issueNote) => {
        const today = new Date().toISOString().slice(0, 10);
        set((state) => ({
          equipment: state.equipment.map((eq) =>
            eq.id === assetId
              ? {
                  ...eq,
                  status,
                  issueNote: status === 'OPERATIONAL' ? undefined : issueNote,
                  lastServicedAt: status === 'OPERATIONAL' ? today : eq.lastServicedAt,
                }
              : eq,
          ),
        }));
      },

      markInvoicePaid: (invoiceId, method) => {
        const state = get();
        const inv = state.invoices.find((i) => i.id === invoiceId);
        if (!inv || inv.status === 'PAID') return;
        const paidAt = new Date().toISOString().slice(0, 10);
        set({
          invoices: state.invoices.map((i) =>
            i.id === invoiceId ? { ...i, status: 'PAID', method, paidAt } : i,
          ),
          members: state.members.map((m) =>
            m.id === inv.memberId
              ? { ...m, balanceDue: Math.max(0, m.balanceDue - inv.amount) }
              : m,
          ),
        });
      },
    }),
    {
      name: 'barina-gym-fitness-store-v1',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
