import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type OccupancyType = 'OWNER_OCCUPIED' | 'TENANT_OCCUPIED' | 'VACANT';
export type VisitorType = 'GUEST' | 'DELIVERY' | 'CAB' | 'VENDOR';
export type VisitorStatus = 'PRE_APPROVED' | 'WAITING_APPROVAL' | 'INSIDE' | 'EXITED' | 'REJECTED';
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';

export interface IAptUnit {
  id: string;
  tower: string;
  flatNo: string;
  floor: number;
  bhkType: '2 BHK' | '3 BHK' | '4 BHK Penthouse';
  sqFt: number;
  occupancy: OccupancyType;
  ownerName: string;
  residentName: string;
  phone: string;
  email: string;
  intercomExt: string;
  vehicleNumbers: string[];
  parkingSlot: string;
  maintenanceDue: number;
  moveInDate: string;
  leaseExpiry?: string;
}

export interface IAptVisitorPass {
  id: string;
  otpCode: string;
  visitorName: string;
  phone: string;
  type: VisitorType;
  companyOrNote: string;
  unitId: string;
  flatLabel: string;
  vehicleNo?: string;
  status: VisitorStatus;
  createdAt: string;
  enteredAt?: string;
  exitedAt?: string;
}

export interface IAptDailyHelp {
  id: string;
  passCode: string;
  name: string;
  role: 'Maid' | 'Cook' | 'Driver' | 'Nanny' | 'Gardener';
  phone: string;
  assignedFlats: string[];
  policeVerified: boolean;
  isInside: boolean;
  lastEntryAt?: string;
}

export interface IAptPatrolLog {
  id: string;
  guardName: string;
  checkpoint: string;
  timestamp: string;
  status: 'ALL_CLEAR' | 'INCIDENT_FLAGGED';
  note: string;
}

export interface IAptMaintenanceBill {
  id: string;
  billNo: string;
  unitId: string;
  flatLabel: string;
  residentName: string;
  billingMonth: string;
  baseCharge: number;
  waterAndDgCharge: number;
  sinkingFund: number;
  totalAmount: number;
  dueDate: string;
  status: 'PAID' | 'PENDING' | 'OVERDUE';
  paidAt?: string;
  method?: 'UPI' | 'NEFT' | 'CARD' | 'AUTO_DEBIT';
}

export interface IAptTicket {
  id: string;
  ticketNo: string;
  unitId: string;
  flatLabel: string;
  category: 'Plumbing' | 'Electrical' | 'Lift & DG' | 'Housekeeping' | 'Security';
  title: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo: string;
  slaHours: number;
  createdAt: string;
  escalated?: boolean;
}

export interface IAptAmenity {
  id: string;
  name: string;
  location: string;
  capacity: number;
  feePerSlot: number;
  securityDeposit: number;
  timings: string;
}

export interface IAptAmenityBooking {
  id: string;
  amenityId: string;
  amenityName: string;
  unitId: string;
  flatLabel: string;
  residentName: string;
  date: string;
  slot: string;
  fee: number;
  status: 'CONFIRMED' | 'PENDING' | 'CANCELLED';
}

export interface IAptNotice {
  id: string;
  title: string;
  category: 'RWA Circular' | 'Maintenance Alert' | 'Emergency' | 'Community Event';
  body: string;
  publishedAt: string;
  pinned?: boolean;
}

export interface IAptPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface IAptPoll {
  id: string;
  question: string;
  closesAt: string;
  options: IAptPollOption[];
  votedFlatIds: string[];
}

export interface IAptParkingSlot {
  id: string;
  slotCode: string;
  zone: string;
  type: 'RESIDENT_COVERED' | 'EV_CHARGER' | 'VISITOR';
  assignedFlat?: string;
  vehicleNumber?: string;
  occupied: boolean;
}

const INITIAL_UNITS: IAptUnit[] = [
  {
    id: 'u-a402',
    tower: 'Tower A',
    flatNo: 'A-402',
    floor: 4,
    bhkType: '3 BHK',
    sqFt: 1680,
    occupancy: 'OWNER_OCCUPIED',
    ownerName: 'Priyanka Mishra',
    residentName: 'Priyanka Mishra',
    phone: '+91 94371 10402',
    email: 'resident@skylinecrest.in',
    intercomExt: '1402',
    vehicleNumbers: ['OD-02-BZ-4402'],
    parkingSlot: 'B1-A402',
    maintenanceDue: 0,
    moveInDate: '2024-06-15',
  },
  {
    id: 'u-b704',
    tower: 'Tower B',
    flatNo: 'B-704',
    floor: 7,
    bhkType: '3 BHK',
    sqFt: 1750,
    occupancy: 'TENANT_OCCUPIED',
    ownerName: 'Rakesh Mohapatra',
    residentName: 'Aditya & Neha Verma',
    phone: '+91 94371 20704',
    email: 'aditya.v@skylinecrest.in',
    intercomExt: '2704',
    vehicleNumbers: ['OD-02-CX-7704'],
    parkingSlot: 'B1-B704',
    maintenanceDue: 4850,
    moveInDate: '2026-01-10',
    leaseExpiry: '2027-01-09',
  },
  {
    id: 'u-c1101',
    tower: 'Tower C',
    flatNo: 'C-1101',
    floor: 11,
    bhkType: '4 BHK Penthouse',
    sqFt: 2450,
    occupancy: 'OWNER_OCCUPIED',
    ownerName: 'Subhashish Mohanty',
    residentName: 'Subhashish Mohanty',
    phone: '+91 94371 31101',
    email: 'president@skylinecrest.in',
    intercomExt: '3111',
    vehicleNumbers: ['OD-02-AA-0001', 'OD-02-EV-9001'],
    parkingSlot: 'EV-01',
    maintenanceDue: 0,
    moveInDate: '2023-11-01',
  },
  {
    id: 'u-d203',
    tower: 'Tower D',
    flatNo: 'D-203',
    floor: 2,
    bhkType: '2 BHK',
    sqFt: 1220,
    occupancy: 'TENANT_OCCUPIED',
    ownerName: 'Sujata Dash',
    residentName: 'Rohan Kulkarni',
    phone: '+91 94371 40203',
    email: 'rohan.k@skylinecrest.in',
    intercomExt: '4203',
    vehicleNumbers: ['OD-02-DK-2203'],
    parkingSlot: 'B2-D203',
    maintenanceDue: 3920,
    moveInDate: '2026-05-01',
    leaseExpiry: '2027-04-30',
  },
  {
    id: 'u-a901',
    tower: 'Tower A',
    flatNo: 'A-901',
    floor: 9,
    bhkType: '3 BHK',
    sqFt: 1680,
    occupancy: 'VACANT',
    ownerName: 'Debashis Tripathy',
    residentName: 'Vacant (Ready for Lease)',
    phone: '+91 94371 10901',
    email: 'debashis@skylinecrest.in',
    intercomExt: '1901',
    vehicleNumbers: [],
    parkingSlot: 'B1-A901',
    maintenanceDue: 4200,
    moveInDate: '2025-02-01',
  },
];

const INITIAL_VISITORS: IAptVisitorPass[] = [
  {
    id: 'vis-1',
    otpCode: '482910',
    visitorName: 'Swiggy Delivery — Rahul',
    phone: '+91 90001 11223',
    type: 'DELIVERY',
    companyOrNote: 'Swiggy Instamart • Leave at Gate/Door',
    unitId: 'u-a402',
    flatLabel: 'A-402 (Tower A)',
    status: 'INSIDE',
    createdAt: '2026-12-14 21:25',
    enteredAt: '2026-12-14 21:28',
  },
  {
    id: 'vis-2',
    otpCode: '739204',
    visitorName: 'Dr. Kavita Sahoo',
    phone: '+91 94370 55441',
    type: 'GUEST',
    companyOrNote: 'Family Guest (Pre-approved)',
    unitId: 'u-c1101',
    flatLabel: 'C-1101 (Tower C)',
    vehicleNo: 'OD-02-MM-4510',
    status: 'PRE_APPROVED',
    createdAt: '2026-12-14 19:10',
  },
  {
    id: 'vis-3',
    otpCode: '519082',
    visitorName: 'Urban Company AC Technician',
    phone: '+91 98612 77881',
    type: 'VENDOR',
    companyOrNote: 'Split AC Servicing',
    unitId: 'u-b704',
    flatLabel: 'B-704 (Tower B)',
    status: 'WAITING_APPROVAL',
    createdAt: '2026-12-14 21:40',
  },
];

const INITIAL_DAILY_HELP: IAptDailyHelp[] = [
  {
    id: 'dh-1',
    passCode: 'HELP-101',
    name: 'Laxmi Devi',
    role: 'Maid',
    phone: '+91 91234 56701',
    assignedFlats: ['A-402', 'B-704'],
    policeVerified: true,
    isInside: true,
    lastEntryAt: '2026-12-14 08:15',
  },
  {
    id: 'dh-2',
    passCode: 'HELP-102',
    name: 'Manoj Nayak',
    role: 'Driver',
    phone: '+91 91234 56702',
    assignedFlats: ['C-1101'],
    policeVerified: true,
    isInside: false,
    lastEntryAt: '2026-12-14 18:40',
  },
  {
    id: 'dh-3',
    passCode: 'HELP-103',
    name: 'Sunita Behera',
    role: 'Cook',
    phone: '+91 91234 56703',
    assignedFlats: ['A-402', 'D-203'],
    policeVerified: true,
    isInside: true,
    lastEntryAt: '2026-12-14 19:10',
  },
];

const INITIAL_PATROLS: IAptPatrolLog[] = [
  {
    id: 'pat-1',
    guardName: 'Suresh Swain (Supervisor)',
    checkpoint: 'Main Gate & Boom Barrier',
    timestamp: '2026-12-14 21:00',
    status: 'ALL_CLEAR',
    note: 'ANPR camera & visitor kiosk verified',
  },
  {
    id: 'pat-2',
    guardName: 'Bikash Jena',
    checkpoint: 'Basement B2 EV Charging Bay',
    timestamp: '2026-12-14 20:30',
    status: 'ALL_CLEAR',
    note: 'Fire extinguishers & EV meters checked',
  },
];

const INITIAL_BILLS: IAptMaintenanceBill[] = [
  {
    id: 'bill-1',
    billNo: 'RWA-DEC-A402',
    unitId: 'u-a402',
    flatLabel: 'A-402 (Tower A)',
    residentName: 'Priyanka Mishra',
    billingMonth: 'December 2026',
    baseCharge: 3360,
    waterAndDgCharge: 640,
    sinkingFund: 500,
    totalAmount: 4500,
    dueDate: '2026-12-10',
    status: 'PAID',
    paidAt: '2026-12-06',
    method: 'UPI',
  },
  {
    id: 'bill-2',
    billNo: 'RWA-DEC-B704',
    unitId: 'u-b704',
    flatLabel: 'B-704 (Tower B)',
    residentName: 'Aditya & Neha Verma',
    billingMonth: 'December 2026',
    baseCharge: 3500,
    waterAndDgCharge: 850,
    sinkingFund: 500,
    totalAmount: 4850,
    dueDate: '2026-12-15',
    status: 'PENDING',
  },
  {
    id: 'bill-3',
    billNo: 'RWA-DEC-D203',
    unitId: 'u-d203',
    flatLabel: 'D-203 (Tower D)',
    residentName: 'Rohan Kulkarni',
    billingMonth: 'December 2026',
    baseCharge: 2440,
    waterAndDgCharge: 980,
    sinkingFund: 500,
    totalAmount: 3920,
    dueDate: '2026-12-08',
    status: 'OVERDUE',
  },
];

const INITIAL_TICKETS: IAptTicket[] = [
  {
    id: 'tk-1',
    ticketNo: 'HD-4012',
    unitId: 'u-b704',
    flatLabel: 'B-704 (Tower B)',
    category: 'Plumbing',
    title: 'Kitchen sink pressure drop',
    description: 'Hot water tap line showing low pressure since morning.',
    priority: 'HIGH',
    status: 'IN_PROGRESS',
    assignedTo: 'Ramesh Sahu (Lead Plumber)',
    slaHours: 6,
    createdAt: '2026-12-14 14:20',
  },
  {
    id: 'tk-2',
    ticketNo: 'HD-4015',
    unitId: 'u-a402',
    flatLabel: 'A-402 (Tower A)',
    category: 'Electrical',
    title: 'Corridor motion sensor flicker',
    description: '4th floor lobby LED sensor stays on continuously.',
    priority: 'MEDIUM',
    status: 'OPEN',
    assignedTo: 'Unassigned',
    slaHours: 12,
    createdAt: '2026-12-14 18:05',
  },
];

const INITIAL_AMENITIES: IAptAmenity[] = [
  {
    id: 'am-1',
    name: 'Skyline Clubhouse Banquet Hall',
    location: 'Clubhouse Level 1',
    capacity: 120,
    feePerSlot: 6500,
    securityDeposit: 5000,
    timings: '10:00 AM - 10:30 PM',
  },
  {
    id: 'am-2',
    name: 'Indoor Badminton Court #1',
    location: 'Sports Arena Block',
    capacity: 4,
    feePerSlot: 200,
    securityDeposit: 0,
    timings: '06:00 AM - 10:00 PM',
  },
  {
    id: 'am-3',
    name: 'AC Guest Suite #102',
    location: 'Tower C Mezzanine',
    capacity: 3,
    feePerSlot: 1800,
    securityDeposit: 1000,
    timings: '24-Hour Check-In',
  },
];

const INITIAL_AMENITY_BOOKINGS: IAptAmenityBooking[] = [
  {
    id: 'ab-1',
    amenityId: 'am-1',
    amenityName: 'Skyline Clubhouse Banquet Hall',
    unitId: 'u-a402',
    flatLabel: 'A-402',
    residentName: 'Priyanka Mishra',
    date: '2026-12-20',
    slot: '06:00 PM - 10:00 PM',
    fee: 6500,
    status: 'CONFIRMED',
  },
  {
    id: 'ab-2',
    amenityId: 'am-2',
    amenityName: 'Indoor Badminton Court #1',
    unitId: 'u-c1101',
    flatLabel: 'C-1101',
    residentName: 'Subhashish Mohanty',
    date: '2026-12-15',
    slot: '07:00 AM - 08:00 AM',
    fee: 200,
    status: 'CONFIRMED',
  },
];

const INITIAL_NOTICES: IAptNotice[] = [
  {
    id: 'nt-1',
    title: 'Annual General Body Meeting (AGM) & Budget Review',
    category: 'RWA Circular',
    body: 'All flat owners are invited to the Q4 AGM at the Clubhouse Banquet Hall this Sunday at 11:00 AM.',
    publishedAt: '2026-12-13',
    pinned: true,
  },
  {
    id: 'nt-2',
    title: 'Overhead Tank Chlorination & Cleaning Schedule',
    category: 'Maintenance Alert',
    body: 'Tower B & C water supply will pause briefly between 2:00 PM and 4:00 PM on Wednesday for tank sanitization.',
    publishedAt: '2026-12-14',
  },
];

const INITIAL_POLLS: IAptPoll[] = [
  {
    id: 'poll-1',
    question: 'Install 6 additional 7.4kW EV Fast Chargers in Basement B2?',
    closesAt: '2026-12-22',
    options: [
      { id: 'opt-1', label: 'Yes — Approve from RWA Capital Fund', votes: 148 },
      { id: 'opt-2', label: 'Yes — Pay-per-use vendor model', votes: 92 },
      { id: 'opt-3', label: 'Defer to next financial year', votes: 24 },
    ],
    votedFlatIds: [],
  },
];

const INITIAL_PARKING: IAptParkingSlot[] = [
  { id: 'pk-1', slotCode: 'B1-A402', zone: 'Basement 1', type: 'RESIDENT_COVERED', assignedFlat: 'A-402', vehicleNumber: 'OD-02-BZ-4402', occupied: true },
  { id: 'pk-2', slotCode: 'B1-B704', zone: 'Basement 1', type: 'RESIDENT_COVERED', assignedFlat: 'B-704', vehicleNumber: 'OD-02-CX-7704', occupied: true },
  { id: 'pk-3', slotCode: 'EV-01', zone: 'Basement 2 EV', type: 'EV_CHARGER', assignedFlat: 'C-1101', vehicleNumber: 'OD-02-EV-9001', occupied: true },
  { id: 'pk-4', slotCode: 'VIS-01', zone: 'Surface Gate', type: 'VISITOR', occupied: false },
  { id: 'pk-5', slotCode: 'VIS-02', zone: 'Surface Gate', type: 'VISITOR', occupied: true, vehicleNumber: 'OD-02-MM-4510', assignedFlat: 'C-1101 (Guest)' },
];

interface ApartmentState {
  units: IAptUnit[];
  visitorPasses: IAptVisitorPass[];
  dailyHelp: IAptDailyHelp[];
  patrolLogs: IAptPatrolLog[];
  maintenanceBills: IAptMaintenanceBill[];
  tickets: IAptTicket[];
  amenities: IAptAmenity[];
  amenityBookings: IAptAmenityBooking[];
  notices: IAptNotice[];
  polls: IAptPoll[];
  parkingSlots: IAptParkingSlot[];

  addUnit: (payload: Omit<IAptUnit, 'id' | 'maintenanceDue'>) => void;
  createVisitorPass: (payload: {
    visitorName: string;
    phone: string;
    type: VisitorType;
    companyOrNote: string;
    unitId: string;
    vehicleNo?: string;
    preApprove?: boolean;
  }) => IAptVisitorPass;
  updateVisitorStatus: (passId: string, status: VisitorStatus) => void;
  verifyOtpEntry: (otpCode: string) => IAptVisitorPass | null;
  toggleDailyHelpGate: (helpId: string) => void;
  addPatrolLog: (payload: { guardName: string; checkpoint: string; status: 'ALL_CLEAR' | 'INCIDENT_FLAGGED'; note: string }) => void;
  generateMonthlyBills: (billingMonth: string, ratePerSqFt: number) => void;
  payMaintenanceBill: (billId: string, method: 'UPI' | 'NEFT' | 'CARD' | 'AUTO_DEBIT') => void;
  createTicket: (payload: {
    unitId: string;
    category: IAptTicket['category'];
    title: string;
    description: string;
    priority: TicketPriority;
  }) => void;
  updateTicketStatus: (ticketId: string, status: TicketStatus, assignedTo?: string, escalated?: boolean) => void;
  bookAmenity: (payload: { amenityId: string; unitId: string; date: string; slot: string }) => { ok: boolean; message: string };
  publishNotice: (payload: Omit<IAptNotice, 'id' | 'publishedAt'>) => void;
  voteInPoll: (pollId: string, optionId: string, flatId: string) => void;
  toggleParkingOccupancy: (slotId: string, vehicleNumber?: string) => void;
}

export const useApartmentStore = create<ApartmentState>()(
  persist(
    (set, get) => ({
      units: INITIAL_UNITS,
      visitorPasses: INITIAL_VISITORS,
      dailyHelp: INITIAL_DAILY_HELP,
      patrolLogs: INITIAL_PATROLS,
      maintenanceBills: INITIAL_BILLS,
      tickets: INITIAL_TICKETS,
      amenities: INITIAL_AMENITIES,
      amenityBookings: INITIAL_AMENITY_BOOKINGS,
      notices: INITIAL_NOTICES,
      polls: INITIAL_POLLS,
      parkingSlots: INITIAL_PARKING,

      addUnit: (payload) => {
        const unit: IAptUnit = {
          ...payload,
          id: `u-${Date.now()}`,
          maintenanceDue: 0,
        };
        set((state) => ({ units: [unit, ...state.units] }));
      },

      createVisitorPass: (payload) => {
        const state = get();
        const unit = state.units.find((u) => u.id === payload.unitId) || state.units[0];
        const otpCode = String(Math.floor(100000 + Math.random() * 900000));
        const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
        const pass: IAptVisitorPass = {
          id: `vis-${Date.now()}`,
          otpCode,
          visitorName: payload.visitorName.trim(),
          phone: payload.phone.trim(),
          type: payload.type,
          companyOrNote: payload.companyOrNote.trim(),
          unitId: unit.id,
          flatLabel: `${unit.flatNo} (${unit.tower})`,
          vehicleNo: payload.vehicleNo?.trim() || undefined,
          status: payload.preApprove ? 'PRE_APPROVED' : 'WAITING_APPROVAL',
          createdAt: now,
        };
        set({ visitorPasses: [pass, ...state.visitorPasses] });
        return pass;
      },

      updateVisitorStatus: (passId, status) => {
        const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
        set((state) => ({
          visitorPasses: state.visitorPasses.map((p) => {
            if (p.id !== passId) return p;
            return {
              ...p,
              status,
              enteredAt: status === 'INSIDE' ? now : p.enteredAt,
              exitedAt: status === 'EXITED' ? now : p.exitedAt,
            };
          }),
        }));
      },

      verifyOtpEntry: (otpCode) => {
        const state = get();
        const pass = state.visitorPasses.find((p) => p.otpCode === otpCode.trim());
        if (!pass || pass.status === 'REJECTED' || pass.status === 'EXITED') return null;
        const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
        const updated: IAptVisitorPass = { ...pass, status: 'INSIDE', enteredAt: now };
        set({
          visitorPasses: state.visitorPasses.map((p) => (p.id === pass.id ? updated : p)),
        });
        return updated;
      },

      toggleDailyHelpGate: (helpId) => {
        const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
        set((state) => ({
          dailyHelp: state.dailyHelp.map((d) =>
            d.id === helpId
              ? { ...d, isInside: !d.isInside, lastEntryAt: !d.isInside ? now : d.lastEntryAt }
              : d,
          ),
        }));
      },

      addPatrolLog: (payload) => {
        const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
        const entry: IAptPatrolLog = {
          id: `pat-${Date.now()}`,
          ...payload,
          timestamp: now,
        };
        set((state) => ({ patrolLogs: [entry, ...state.patrolLogs] }));
      },

      generateMonthlyBills: (billingMonth, ratePerSqFt) => {
        const state = get();
        const dueDate = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
        const newBills: IAptMaintenanceBill[] = [];
        const unitDueDelta: Record<string, number> = {};

        state.units.forEach((u) => {
          const exists = state.maintenanceBills.some(
            (b) => b.unitId === u.id && b.billingMonth === billingMonth,
          );
          if (exists) return;
          const baseCharge = Math.round(u.sqFt * ratePerSqFt);
          const waterAndDgCharge = u.occupancy === 'VACANT' ? 250 : 750;
          const sinkingFund = 500;
          const totalAmount = baseCharge + waterAndDgCharge + sinkingFund;
          newBills.push({
            id: `bill-${u.id}-${Date.now()}`,
            billNo: `RWA-${billingMonth.slice(0, 3).toUpperCase()}-${u.flatNo}`,
            unitId: u.id,
            flatLabel: `${u.flatNo} (${u.tower})`,
            residentName: u.residentName,
            billingMonth,
            baseCharge,
            waterAndDgCharge,
            sinkingFund,
            totalAmount,
            dueDate,
            status: 'PENDING',
          });
          unitDueDelta[u.id] = totalAmount;
        });

        if (newBills.length === 0) return;
        set({
          maintenanceBills: [...newBills, ...state.maintenanceBills],
          units: state.units.map((u) =>
            unitDueDelta[u.id]
              ? { ...u, maintenanceDue: u.maintenanceDue + unitDueDelta[u.id] }
              : u,
          ),
        });
      },

      payMaintenanceBill: (billId, method) => {
        const state = get();
        const bill = state.maintenanceBills.find((b) => b.id === billId);
        if (!bill || bill.status === 'PAID') return;
        const paidAt = new Date().toISOString().slice(0, 10);
        set({
          maintenanceBills: state.maintenanceBills.map((b) =>
            b.id === billId ? { ...b, status: 'PAID', method, paidAt } : b,
          ),
          units: state.units.map((u) =>
            u.id === bill.unitId
              ? { ...u, maintenanceDue: Math.max(0, u.maintenanceDue - bill.totalAmount) }
              : u,
          ),
        });
      },

      createTicket: (payload) => {
        const state = get();
        const unit = state.units.find((u) => u.id === payload.unitId) || state.units[0];
        const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
        const ticket: IAptTicket = {
          id: `tk-${Date.now()}`,
          ticketNo: `HD-${4020 + state.tickets.length}`,
          unitId: unit.id,
          flatLabel: `${unit.flatNo} (${unit.tower})`,
          category: payload.category,
          title: payload.title.trim(),
          description: payload.description.trim(),
          priority: payload.priority,
          status: 'OPEN',
          assignedTo: 'Dispatch Pending',
          slaHours: payload.priority === 'URGENT' ? 2 : payload.priority === 'HIGH' ? 6 : 12,
          createdAt: now,
        };
        set({ tickets: [ticket, ...state.tickets] });
      },

      updateTicketStatus: (ticketId, status, assignedTo, escalated) => {
        set((state) => ({
          tickets: state.tickets.map((t) =>
            t.id === ticketId
              ? {
                  ...t,
                  status,
                  assignedTo: assignedTo ?? t.assignedTo,
                  escalated: escalated ?? t.escalated,
                }
              : t,
          ),
        }));
      },

      bookAmenity: (payload) => {
        const state = get();
        const amenity = state.amenities.find((a) => a.id === payload.amenityId);
        const unit = state.units.find((u) => u.id === payload.unitId);
        if (!amenity || !unit) return { ok: false, message: 'Amenity or flat not found.' };

        const clash = state.amenityBookings.some(
          (b) =>
            b.amenityId === payload.amenityId &&
            b.date === payload.date &&
            b.slot === payload.slot &&
            b.status !== 'CANCELLED',
        );
        if (clash) {
          return { ok: false, message: 'This date & time slot is already booked.' };
        }

        const booking: IAptAmenityBooking = {
          id: `ab-${Date.now()}`,
          amenityId: amenity.id,
          amenityName: amenity.name,
          unitId: unit.id,
          flatLabel: unit.flatNo,
          residentName: unit.residentName,
          date: payload.date,
          slot: payload.slot,
          fee: amenity.feePerSlot,
          status: 'CONFIRMED',
        };
        set({ amenityBookings: [booking, ...state.amenityBookings] });
        return { ok: true, message: `Booked ${amenity.name} for ${unit.flatNo}.` };
      },

      publishNotice: (payload) => {
        const notice: IAptNotice = {
          ...payload,
          id: `nt-${Date.now()}`,
          publishedAt: new Date().toISOString().slice(0, 10),
        };
        set((state) => ({ notices: [notice, ...state.notices] }));
      },

      voteInPoll: (pollId, optionId, flatId) => {
        set((state) => ({
          polls: state.polls.map((poll) => {
            if (poll.id !== pollId || poll.votedFlatIds.includes(flatId)) return poll;
            return {
              ...poll,
              votedFlatIds: [...poll.votedFlatIds, flatId],
              options: poll.options.map((o) =>
                o.id === optionId ? { ...o, votes: o.votes + 1 } : o,
              ),
            };
          }),
        }));
      },

      toggleParkingOccupancy: (slotId, vehicleNumber) => {
        set((state) => ({
          parkingSlots: state.parkingSlots.map((s) =>
            s.id === slotId
              ? {
                  ...s,
                  occupied: !s.occupied,
                  vehicleNumber: !s.occupied ? vehicleNumber?.trim() || s.vehicleNumber : s.vehicleNumber,
                }
              : s,
          ),
        }));
      },
    }),
    {
      name: 'barina-apartment-society-store-v1',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
