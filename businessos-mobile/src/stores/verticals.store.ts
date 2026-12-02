import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  IAgencyClient,
  IAgencyProject,
  IAgencyTask,
  IAppointmentRecord,
  IBrokerRecord,
  IDoctorRecord,
  IFloorTable,
  IHotelRoom,
  IKdsTicket,
  ILeaseRecord,
  IMedicalBillRecord,
  IMenuItem,
  INITIAL_AGENCY_CLIENTS,
  INITIAL_AGENCY_PROJECTS,
  INITIAL_AGENCY_TASKS,
  INITIAL_APPOINTMENTS,
  INITIAL_BROKERS,
  INITIAL_DOCTORS,
  INITIAL_HOTEL_ROOMS,
  INITIAL_KDS_TICKETS,
  INITIAL_LEASES,
  INITIAL_MEDICAL_BILLS,
  INITIAL_MENU,
  INITIAL_PATIENTS,
  INITIAL_PRODUCTS,
  INITIAL_PROPERTIES,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_RESERVATIONS,
  INITIAL_RETAIL_ORDERS,
  INITIAL_RETURNS,
  INITIAL_SITE_VISITS,
  INITIAL_SUPPLIERS,
  INITIAL_TABLES,
  INITIAL_TIMESHEETS,
  IPatientRecord,
  IPrescriptionRecord,
  INITIAL_PRESCRIPTIONS,
  IPropertyAsset,
  IPurchaseOrder,
  IRetailOrder,
  IRetailProduct,
  IReturnRecord,
  ISiteVisitRecord,
  ISupplierRecord,
  ITableReservation,
  ITimesheetEntry,
} from '@/mocks/verticals';

export interface PosCartLine {
  product: IRetailProduct;
  qty: number;
}

interface VerticalsState {
  // Healthcare
  patients: IPatientRecord[];
  appointments: IAppointmentRecord[];
  prescriptions: IPrescriptionRecord[];
  doctors: IDoctorRecord[];
  medicalBills: IMedicalBillRecord[];

  // Real Estate
  properties: IPropertyAsset[];
  siteVisits: ISiteVisitRecord[];
  brokers: IBrokerRecord[];
  leases: ILeaseRecord[];

  // Retail & POS
  products: IRetailProduct[];
  posCart: PosCartLine[];
  posDiscountPct: number;
  posCustomerName: string;
  retailOrders: IRetailOrder[];
  purchaseOrders: IPurchaseOrder[];
  suppliers: ISupplierRecord[];
  returns: IReturnRecord[];

  // Restaurant & Hotel
  tables: IFloorTable[];
  menu: IMenuItem[];
  kdsTickets: IKdsTicket[];
  reservations: ITableReservation[];
  rooms: IHotelRoom[];

  // Service Agency
  clients: IAgencyClient[];
  projects: IAgencyProject[];
  tasks: IAgencyTask[];
  timesheets: ITimesheetEntry[];

  // Healthcare Actions
  addPatient: (input: Omit<IPatientRecord, 'id' | 'mrn' | 'allergies' | 'vitals' | 'lastVisit'>) => void;
  bookAppointment: (input: Omit<IAppointmentRecord, 'id' | 'status'>) => void;
  advanceAppointmentStatus: (id: string, status: IAppointmentRecord['status']) => void;
  issuePrescription: (input: Omit<IPrescriptionRecord, 'id' | 'issuedAt' | 'refillsLeft' | 'patientName' | 'doctorName'>) => void;
  payMedicalBill: (id: string) => void;

  // Real Estate Actions
  addProperty: (input: Omit<IPropertyAsset, 'id' | 'status' | 'brokerName' | 'imageAccent'>) => void;
  togglePropertyStatus: (id: string) => void;
  bookSiteVisit: (input: { propertyId: string; clientName: string; brokerName: string; dateTime: string; notes?: string }) => void;
  updateSiteVisitStatus: (id: string, status: ISiteVisitRecord['status']) => void;
  renewLease: (id: string) => void;

  // Retail & POS Actions
  addProduct: (input: Omit<IRetailProduct, 'id' | 'barcode'>) => void;
  transferStock: (productId: string, targetWarehouse: string, qty: number) => void;
  addToPosCart: (product: IRetailProduct) => void;
  updatePosQty: (productId: string, delta: number) => void;
  removePosItem: (productId: string) => void;
  clearPosCart: () => void;
  setPosDiscountPct: (pct: number) => void;
  setPosCustomerName: (name: string) => void;
  completePosCheckout: (method: 'CASH' | 'CARD' | 'UPI') => IRetailOrder | null;
  advanceRetailOrderStatus: (id: string) => void;
  createReorderPo: (product: IRetailProduct) => void;
  receivePo: (id: string) => void;
  processReturnStatus: (id: string, status: IReturnRecord['status']) => void;

  // Restaurant & Hotel Actions
  cycleTableStatus: (id: string) => void;
  toggleMenuAvailability: (id: string) => void;
  advanceKdsTicket: (id: string) => void;
  bumpKdsTicket: (id: string) => void;
  tickKdsTimers: () => void;
  addReservation: (input: Omit<ITableReservation, 'id' | 'status'>) => void;
  updateReservationStatus: (id: string, status: ITableReservation['status']) => void;
  toggleRoomStatus: (id: string, nextStatus: IHotelRoom['status'], guestName?: string) => void;

  // Agency Actions
  addAgencyClient: (input: Omit<IAgencyClient, 'id' | 'activeProjects' | 'health' | 'hoursUsed' | 'hoursIncluded'>) => void;
  addAgencyTask: (input: Omit<IAgencyTask, 'id' | 'stage'>) => void;
  cycleTaskStage: (id: string) => void;
  logTimesheet: (input: Omit<ITimesheetEntry, 'id' | 'memberName' | 'status' | 'date'>) => void;
  approveTimesheet: (id: string) => void;
}

const TASK_STAGE_ORDER: IAgencyTask['stage'][] = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];

export const useVerticalsStore = create<VerticalsState>()(
  persist(
    (set, get) => ({
      patients: INITIAL_PATIENTS,
      appointments: INITIAL_APPOINTMENTS,
      prescriptions: INITIAL_PRESCRIPTIONS,
      doctors: INITIAL_DOCTORS,
      medicalBills: INITIAL_MEDICAL_BILLS,

      properties: INITIAL_PROPERTIES,
      siteVisits: INITIAL_SITE_VISITS,
      brokers: INITIAL_BROKERS,
      leases: INITIAL_LEASES,

      products: INITIAL_PRODUCTS,
      posCart: [
        { product: INITIAL_PRODUCTS[0], qty: 2 },
        { product: INITIAL_PRODUCTS[1], qty: 1 },
      ],
      posDiscountPct: 0,
      posCustomerName: 'Walk-in Guest',
      retailOrders: INITIAL_RETAIL_ORDERS,
      purchaseOrders: INITIAL_PURCHASE_ORDERS,
      suppliers: INITIAL_SUPPLIERS,
      returns: INITIAL_RETURNS,

      tables: INITIAL_TABLES,
      menu: INITIAL_MENU,
      kdsTickets: INITIAL_KDS_TICKETS,
      reservations: INITIAL_RESERVATIONS,
      rooms: INITIAL_HOTEL_ROOMS,

      clients: INITIAL_AGENCY_CLIENTS,
      projects: INITIAL_AGENCY_PROJECTS,
      tasks: INITIAL_AGENCY_TASKS,
      timesheets: INITIAL_TIMESHEETS,

      // Healthcare
      addPatient: (input) =>
        set((s) => ({
          patients: [
            {
              ...input,
              id: `pat-${Date.now()}`,
              mrn: `MRN-${Math.floor(10000 + Math.random() * 89999)}`,
              allergies: ['None recorded'],
              vitals: { bp: '120/80', hr: '72 bpm', temp: '98.6°F', spo2: '99%' },
              lastVisit: new Date().toISOString().split('T')[0],
            },
            ...s.patients,
          ],
        })),

      bookAppointment: (input) =>
        set((s) => ({
          appointments: [{ ...input, id: `apt-${Date.now()}`, status: 'SCHEDULED' }, ...s.appointments],
        })),

      advanceAppointmentStatus: (id, status) =>
        set((s) => ({
          appointments: s.appointments.map((a) => (a.id === id ? { ...a, status } : a)),
        })),

      issuePrescription: (input) =>
        set((s) => {
          const patient = s.patients.find((p) => p.id === input.patientId);
          return {
            prescriptions: [
              {
                ...input,
                id: `RX-${Math.floor(1000 + Math.random() * 8999)}`,
                patientName: patient?.name ?? 'Patient',
                doctorName: 'Dr. Harrison Wells',
                issuedAt: new Date().toISOString().split('T')[0],
                refillsLeft: 2,
              },
              ...s.prescriptions,
            ],
          };
        }),

      payMedicalBill: (id) =>
        set((s) => ({
          medicalBills: s.medicalBills.map((b) => (b.id === id ? { ...b, patientDue: 0, status: 'PAID' } : b)),
        })),

      // Real Estate
      addProperty: (input) =>
        set((s) => ({
          properties: [
            {
              ...input,
              id: `prop-${Date.now()}`,
              status: 'AVAILABLE',
              brokerName: 'Alex Chen',
              imageAccent: '#059669',
            },
            ...s.properties,
          ],
        })),

      togglePropertyStatus: (id) =>
        set((s) => ({
          properties: s.properties.map((p) => {
            if (p.id !== id) return p;
            const next: IPropertyAsset['status'] =
              p.status === 'AVAILABLE' ? 'UNDER_CONTRACT' : p.status === 'UNDER_CONTRACT' ? 'PAUSED' : 'AVAILABLE';
            return { ...p, status: next };
          }),
        })),

      bookSiteVisit: (input) =>
        set((s) => {
          const prop = s.properties.find((p) => p.id === input.propertyId);
          return {
            siteVisits: [
              {
                id: `sv-${Date.now()}`,
                propertyId: input.propertyId,
                propertyTitle: prop?.title ?? 'Selected Property',
                clientName: input.clientName,
                brokerName: input.brokerName,
                dateTime: input.dateTime,
                status: 'SCHEDULED',
                notes: input.notes ?? '',
              },
              ...s.siteVisits,
            ],
          };
        }),

      updateSiteVisitStatus: (id, status) =>
        set((s) => ({
          siteVisits: s.siteVisits.map((v) => (v.id === id ? { ...v, status } : v)),
        })),

      renewLease: (id) =>
        set((s) => ({
          leases: s.leases.map((l) => (l.id === id ? { ...l, status: 'ACTIVE', leaseEnd: '2027-12-31' } : l)),
        })),

      // Retail & POS
      addProduct: (input) =>
        set((s) => ({
          products: [
            {
              ...input,
              id: `p-${Date.now()}`,
              barcode: `8901030${Math.floor(100000 + Math.random() * 899999)}`,
            },
            ...s.products,
          ],
        })),

      transferStock: (productId, targetWarehouse) =>
        set((s) => ({
          products: s.products.map((p) => (p.id === productId ? { ...p, warehouse: targetWarehouse } : p)),
        })),

      addToPosCart: (product) =>
        set((s) => {
          const existing = s.posCart.find((c) => c.product.id === product.id);
          if (existing) {
            return {
              posCart: s.posCart.map((c) =>
                c.product.id === product.id ? { ...c, qty: c.qty + 1 } : c
              ),
            };
          }
          return { posCart: [...s.posCart, { product, qty: 1 }] };
        }),

      updatePosQty: (productId, delta) =>
        set((s) => ({
          posCart: s.posCart
            .map((c) => (c.product.id === productId ? { ...c, qty: c.qty + delta } : c))
            .filter((c) => c.qty > 0),
        })),

      removePosItem: (productId) =>
        set((s) => ({ posCart: s.posCart.filter((c) => c.product.id !== productId) })),

      clearPosCart: () => set({ posCart: [], posDiscountPct: 0 }),

      setPosDiscountPct: (posDiscountPct) => set({ posDiscountPct: Math.min(50, Math.max(0, posDiscountPct)) }),

      setPosCustomerName: (posCustomerName) => set({ posCustomerName }),

      completePosCheckout: (method) => {
        const { posCart, posDiscountPct, posCustomerName } = get();
        if (posCart.length === 0) return null;
        const rawSubtotal = posCart.reduce((acc, line) => acc + line.product.price * line.qty, 0);
        const discounted = rawSubtotal * (1 - posDiscountPct / 100);
        const tax = Number((discounted * 0.08).toFixed(2));
        const total = Number((discounted + tax).toFixed(2));
        const itemsCount = posCart.reduce((acc, l) => acc + l.qty, 0);

        const newOrder: IRetailOrder = {
          id: `ro-${Date.now()}`,
          orderNo: `ORD-${Math.floor(1000 + Math.random() * 8999)}`,
          customerName: posCustomerName || 'Walk-in Guest',
          itemsCount,
          subtotal: Number(discounted.toFixed(2)),
          tax,
          total,
          paymentMethod: method,
          status: 'FULFILLED',
          date: 'Just now',
        };

        set((s) => ({
          retailOrders: [newOrder, ...s.retailOrders],
          products: s.products.map((prod) => {
            const line = posCart.find((c) => c.product.id === prod.id);
            return line ? { ...prod, stock: Math.max(0, prod.stock - line.qty) } : prod;
          }),
          posCart: [],
          posDiscountPct: 0,
        }));

        return newOrder;
      },

      advanceRetailOrderStatus: (id) =>
        set((s) => ({
          retailOrders: s.retailOrders.map((o) => {
            if (o.id !== id) return o;
            const next = o.status === 'PROCESSING' ? 'DISPATCHED' : o.status === 'DISPATCHED' ? 'FULFILLED' : o.status;
            return { ...o, status: next };
          }),
        })),

      createReorderPo: (product) =>
        set((s) => ({
          purchaseOrders: [
            {
              id: `po-${Date.now()}`,
              poNumber: `PO-2026-${Math.floor(400 + Math.random() * 599)}`,
              supplierName: 'Primary Vendor Network',
              skuSummary: `25x ${product.name}`,
              totalCost: Number((product.price * 25 * 0.65).toFixed(2)),
              status: 'ORDERED',
              expectedDate: 'Dec 02',
            },
            ...s.purchaseOrders,
          ],
        })),

      receivePo: (id) =>
        set((s) => ({
          purchaseOrders: s.purchaseOrders.map((p) => (p.id === id ? { ...p, status: 'RECEIVED' } : p)),
        })),

      processReturnStatus: (id, status) =>
        set((s) => ({
          returns: s.returns.map((r) => (r.id === id ? { ...r, status } : r)),
        })),

      // Restaurant & Hotel
      cycleTableStatus: (id) =>
        set((s) => ({
          tables: s.tables.map((t) => {
            if (t.id !== id) return t;
            const order: IFloorTable['status'][] = ['AVAILABLE', 'OCCUPIED', 'DIRTY', 'RESERVED'];
            const next = order[(order.indexOf(t.status) + 1) % order.length];
            return { ...t, status: next };
          }),
        })),

      toggleMenuAvailability: (id) =>
        set((s) => ({
          menu: s.menu.map((m) => (m.id === id ? { ...m, available: !m.available } : m)),
        })),

      advanceKdsTicket: (id) =>
        set((s) => ({
          kdsTickets: s.kdsTickets.map((t) => {
            if (t.id !== id) return t;
            const next: IKdsTicket['status'] =
              t.status === 'NEW' ? 'PREPARING' : t.status === 'PREPARING' ? 'READY' : 'COMPLETED';
            return { ...t, status: next };
          }),
        })),

      bumpKdsTicket: (id) =>
        set((s) => ({
          kdsTickets: s.kdsTickets.map((t) => (t.id === id ? { ...t, status: 'COMPLETED' } : t)),
        })),

      tickKdsTimers: () =>
        set((s) => ({
          kdsTickets: s.kdsTickets.map((t) =>
            t.status === 'COMPLETED' ? t : { ...t, elapsedSeconds: t.elapsedSeconds + 1 }
          ),
        })),

      addReservation: (input) =>
        set((s) => ({
          reservations: [{ ...input, id: `res-${Date.now()}`, status: 'CONFIRMED' }, ...s.reservations],
        })),

      updateReservationStatus: (id, status) =>
        set((s) => ({
          reservations: s.reservations.map((r) => (r.id === id ? { ...r, status } : r)),
        })),

      toggleRoomStatus: (id, nextStatus, guestName) =>
        set((s) => ({
          rooms: s.rooms.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: nextStatus,
                  guestName: nextStatus === 'OCCUPIED' ? guestName || 'Walk-in Guest' : undefined,
                  nights: nextStatus === 'OCCUPIED' ? 2 : 0,
                }
              : r
          ),
        })),

      // Agency
      addAgencyClient: (input) =>
        set((s) => ({
          clients: [
            {
              ...input,
              id: `cli-${Date.now()}`,
              activeProjects: 1,
              health: 'EXCELLENT',
              hoursUsed: 0,
              hoursIncluded: 80,
            },
            ...s.clients,
          ],
        })),

      addAgencyTask: (input) =>
        set((s) => ({
          tasks: [{ ...input, id: `tsk-${Date.now()}`, stage: 'TODO' }, ...s.tasks],
        })),

      cycleTaskStage: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) => {
            if (t.id !== id) return t;
            const next = TASK_STAGE_ORDER[(TASK_STAGE_ORDER.indexOf(t.stage) + 1) % TASK_STAGE_ORDER.length];
            return { ...t, stage: next };
          }),
        })),

      logTimesheet: (input) =>
        set((s) => ({
          timesheets: [
            {
              ...input,
              id: `ts-${Date.now()}`,
              memberName: 'Sarah Connor',
              status: 'LOGGED',
              date: new Date().toISOString().split('T')[0],
            },
            ...s.timesheets,
          ],
        })),

      approveTimesheet: (id) =>
        set((s) => ({
          timesheets: s.timesheets.map((t) => (t.id === id ? { ...t, status: 'APPROVED' } : t)),
        })),
    }),
    {
      name: 'businessos-verticals-data',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
