// =========================================================================
// HEALTHCARE, REAL ESTATE, RETAIL, HOSPITALITY & SERVICE AGENCY MOCKS
// =========================================================================

export interface IPatientRecord {
  id: string;
  mrn: string;
  name: string;
  dob: string;
  bloodGroup: string;
  phone: string;
  primaryDoctor: string;
  diagnosis: string;
  allergies: string[];
  vitals: { bp: string; hr: string; temp: string; spo2: string };
  lastVisit: string;
}

export interface IAppointmentRecord {
  id: string;
  patientName: string;
  doctorName: string;
  suite: string;
  date: string;
  time: string;
  reason: string;
  status: 'SCHEDULED' | 'CHECKED_IN' | 'IN_CONSULTATION' | 'COMPLETED';
}

export interface IPrescriptionRecord {
  id: string;
  patientId: string;
  patientName: string;
  medication: string;
  dosage: string;
  frequency: string;
  duration: string;
  doctorName: string;
  issuedAt: string;
  refillsLeft: number;
}

export interface IDoctorRecord {
  id: string;
  name: string;
  specialty: string;
  suite: string;
  availability: string;
  status: 'AVAILABLE' | 'IN_CONSULTATION' | 'OFF_DUTY';
  patientsToday: number;
}

export interface IMedicalBillRecord {
  id: string;
  invoiceNo: string;
  patientName: string;
  service: string;
  insuranceCovered: number;
  patientDue: number;
  status: 'PAID' | 'PENDING' | 'INSURANCE_CLAIM';
}

export const INITIAL_PATIENTS: IPatientRecord[] = [
  { id: 'pat-1', mrn: 'MRN-99201', name: 'Eleanor Vance', dob: '1984-05-12', bloodGroup: 'O+', phone: '+1 555-311-9012', primaryDoctor: 'Dr. Harrison Wells', diagnosis: 'Seasonal Allergic Rhinitis', allergies: ['Penicillin'], vitals: { bp: '118/76', hr: '72 bpm', temp: '98.4°F', spo2: '99%' }, lastVisit: '2026-11-18' },
  { id: 'pat-2', mrn: 'MRN-88412', name: 'James Henderson', dob: '1971-09-28', bloodGroup: 'A+', phone: '+1 555-311-4401', primaryDoctor: 'Dr. Nadia Khoury', diagnosis: 'Essential Hypertension (Controlled)', allergies: ['Sulfa Drugs'], vitals: { bp: '128/82', hr: '76 bpm', temp: '98.6°F', spo2: '98%' }, lastVisit: '2026-11-22' },
  { id: 'pat-3', mrn: 'MRN-77319', name: 'Maria Chen', dob: '1993-02-04', bloodGroup: 'B+', phone: '+1 555-311-7780', primaryDoctor: 'Dr. Harrison Wells', diagnosis: 'Migraine Prophylaxis Follow-up', allergies: ['None'], vitals: { bp: '112/70', hr: '68 bpm', temp: '98.2°F', spo2: '99%' }, lastVisit: '2026-11-24' },
];

export const INITIAL_APPOINTMENTS: IAppointmentRecord[] = [
  { id: 'apt-1', patientName: 'Eleanor Vance', doctorName: 'Dr. Harrison Wells', suite: 'Suite 204', date: '2026-11-26', time: '09:30 AM', reason: 'Respiratory follow-up & spirometry', status: 'IN_CONSULTATION' },
  { id: 'apt-2', patientName: 'James Henderson', doctorName: 'Dr. Nadia Khoury', suite: 'Cardiology Wing B', date: '2026-11-26', time: '10:30 AM', reason: 'Quarterly BP & lipid panel review', status: 'CHECKED_IN' },
  { id: 'apt-3', patientName: 'Maria Chen', doctorName: 'Dr. Harrison Wells', suite: 'Suite 204', date: '2026-11-26', time: '11:30 AM', reason: 'Neurology prescription refill', status: 'SCHEDULED' },
];

export const INITIAL_PRESCRIPTIONS: IPrescriptionRecord[] = [
  { id: 'RX-9921', patientId: 'pat-1', patientName: 'Eleanor Vance', medication: 'Cetirizine Hydrochloride', dosage: '10mg', frequency: 'Once daily', duration: '30 days', doctorName: 'Dr. Harrison Wells', issuedAt: '2026-11-18', refillsLeft: 2 },
  { id: 'RX-8841', patientId: 'pat-2', patientName: 'James Henderson', medication: 'Lisinopril', dosage: '10mg', frequency: 'Every morning', duration: '90 days', doctorName: 'Dr. Nadia Khoury', issuedAt: '2026-11-22', refillsLeft: 3 },
];

export const INITIAL_DOCTORS: IDoctorRecord[] = [
  { id: 'doc-1', name: 'Dr. Harrison Wells, MD', specialty: 'Internal Medicine & Pulmonology', suite: 'Suite 204', availability: '08:30 AM – 04:30 PM', status: 'IN_CONSULTATION', patientsToday: 14 },
  { id: 'doc-2', name: 'Dr. Nadia Khoury, FACC', specialty: 'Cardiology (CMO)', suite: 'Cardiology Wing B', availability: '09:00 AM – 03:00 PM', status: 'AVAILABLE', patientsToday: 10 },
  { id: 'doc-3', name: 'Dr. Samuel Cho, MD', specialty: 'Pediatrics & Family Care', suite: 'Suite 108', availability: '12:00 PM – 06:00 PM', status: 'OFF_DUTY', patientsToday: 6 },
];

export const INITIAL_MEDICAL_BILLS: IMedicalBillRecord[] = [
  { id: 'mb-1', invoiceNo: 'MED-INV-4401', patientName: 'Eleanor Vance', service: 'Pulmonary Consultation + Spirometry', insuranceCovered: 180, patientDue: 45, status: 'PENDING' },
  { id: 'mb-2', invoiceNo: 'MED-INV-4398', patientName: 'James Henderson', service: 'ECG & Comprehensive Metabolic Panel', insuranceCovered: 320, patientDue: 0, status: 'PAID' },
  { id: 'mb-3', invoiceNo: 'MED-INV-4390', patientName: 'Maria Chen', service: 'Follow-up Telehealth & RX Review', insuranceCovered: 110, patientDue: 30, status: 'INSURANCE_CLAIM' },
];

// =========================================================================
// REAL ESTATE
// =========================================================================
export interface IPropertyAsset {
  id: string;
  title: string;
  category: 'Commercial' | 'Residential' | 'Industrial' | 'Land';
  location: string;
  price: number;
  areaSqFt: number;
  units: number;
  listingType: 'SALE' | 'LEASE';
  status: 'AVAILABLE' | 'UNDER_CONTRACT' | 'RENTED' | 'PAUSED';
  brokerName: string;
  imageAccent: string;
}

export interface ISiteVisitRecord {
  id: string;
  propertyId: string;
  propertyTitle: string;
  clientName: string;
  brokerName: string;
  dateTime: string;
  status: 'SCHEDULED' | 'CONFIRMED' | 'COMPLETED';
  notes: string;
}

export interface IBrokerRecord {
  id: string;
  name: string;
  licenseNo: string;
  region: string;
  closedVolume: number;
  dealsClosed: number;
  commissionRatePct: number;
  email: string;
}

export interface ILeaseRecord {
  id: string;
  propertyTitle: string;
  tenantName: string;
  monthlyRent: number;
  leaseEnd: string;
  status: 'ACTIVE' | 'RENEWAL_DUE';
}

export const INITIAL_PROPERTIES: IPropertyAsset[] = [
  { id: 'prop-1', title: 'Logistics Hub 4 Industrial Depot', category: 'Industrial', location: 'Newark Port Zone, NJ', price: 2450000, areaSqFt: 48000, units: 4, listingType: 'SALE', status: 'AVAILABLE', brokerName: 'Alex Chen', imageAccent: '#059669' },
  { id: 'prop-2', title: 'Eco-Park Suites 12A Complex', category: 'Commercial', location: 'Midtown East, NY', price: 1850000, areaSqFt: 14200, units: 12, listingType: 'LEASE', status: 'UNDER_CONTRACT', brokerName: 'Elena Rostova', imageAccent: '#0D9488' },
  { id: 'prop-3', title: 'Metropolitan Medical Wing B', category: 'Commercial', location: 'Brooklyn Heights, NY', price: 980000, areaSqFt: 6800, units: 6, listingType: 'SALE', status: 'AVAILABLE', brokerName: 'Alex Chen', imageAccent: '#10B981' },
  { id: 'prop-4', title: 'Skyline Executive Floors 28–30', category: 'Commercial', location: 'Financial District, NY', price: 4200000, areaSqFt: 24500, units: 3, listingType: 'LEASE', status: 'RENTED', brokerName: 'David Kim', imageAccent: '#047857' },
];

export const INITIAL_SITE_VISITS: ISiteVisitRecord[] = [
  { id: 'sv-1', propertyId: 'prop-1', propertyTitle: 'Logistics Hub 4 Industrial Depot', clientName: 'Jonathan Mercer', brokerName: 'Alex Chen', dateTime: 'Nov 27 • 02:30 PM', status: 'CONFIRMED', notes: 'Inspect loading bays & 3-phase power feed.' },
  { id: 'sv-2', propertyId: 'prop-2', propertyTitle: 'Eco-Park Suites 12A Complex', clientName: 'Robert Vance', brokerName: 'Elena Rostova', dateTime: 'Nov 28 • 11:00 AM', status: 'SCHEDULED', notes: 'Walkthrough of floor 4 executive suites.' },
  { id: 'sv-3', propertyId: 'prop-3', propertyTitle: 'Metropolitan Medical Wing B', clientName: 'MedPlus Diagnostics', brokerName: 'Alex Chen', dateTime: 'Nov 24 • 04:00 PM', status: 'COMPLETED', notes: 'Client satisfied with elevator access.' },
];

export const INITIAL_BROKERS: IBrokerRecord[] = [
  { id: 'brk-1', name: 'Alex Chen', licenseNo: 'NY-RE-88912', region: 'Manhattan & NJ Industrial', closedVolume: 3420000, dealsClosed: 9, commissionRatePct: 3.0, email: 'alex.chen@apexrealestate.io' },
  { id: 'brk-2', name: 'Elena Rostova', licenseNo: 'NY-RE-44109', region: 'Midtown Commercial', closedVolume: 2180000, dealsClosed: 7, commissionRatePct: 3.25, email: 'elena.r@apexrealestate.io' },
  { id: 'brk-3', name: 'David Kim', licenseNo: 'NY-RE-91823', region: 'Financial District', closedVolume: 1640000, dealsClosed: 5, commissionRatePct: 2.75, email: 'david.k@apexrealestate.io' },
];

export const INITIAL_LEASES: ILeaseRecord[] = [
  { id: 'ls-1', propertyTitle: 'Skyline Executive Floors 28–30', tenantName: 'Hyperion Capital LLC', monthlyRent: 28500, leaseEnd: '2027-06-30', status: 'ACTIVE' },
  { id: 'ls-2', propertyTitle: 'Eco-Park Suites 12A (Unit 4B)', tenantName: 'Vance Refrigeration', monthlyRent: 6400, leaseEnd: '2026-12-31', status: 'RENEWAL_DUE' },
];

// =========================================================================
// RETAIL & WHOLESALE
// =========================================================================
export interface IRetailProduct {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: 'Beverages' | 'Electronics' | 'Apparel' | 'Medical' | 'Supplies';
  price: number;
  stock: number;
  lowStockThreshold: number;
  warehouse: string;
}

export interface IRetailOrder {
  id: string;
  orderNo: string;
  customerName: string;
  itemsCount: number;
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: 'CASH' | 'CARD' | 'UPI';
  status: 'PROCESSING' | 'DISPATCHED' | 'FULFILLED' | 'RETURNED';
  date: string;
}

export interface IPurchaseOrder {
  id: string;
  poNumber: string;
  supplierName: string;
  skuSummary: string;
  totalCost: number;
  status: 'DRAFT' | 'ORDERED' | 'RECEIVED';
  expectedDate: string;
}

export interface ISupplierRecord {
  id: string;
  name: string;
  category: string;
  leadTimeDays: number;
  rating: number;
  email: string;
}

export interface IReturnRecord {
  id: string;
  rmaCode: string;
  orderNo: string;
  customerName: string;
  reason: string;
  refundAmount: number;
  status: 'REQUESTED' | 'APPROVED' | 'REFUNDED';
}

export const INITIAL_PRODUCTS: IRetailProduct[] = [
  { id: 'p-1', sku: 'SKU-8821', barcode: '8901030882104', name: 'Artisan Espresso Beans 1kg', category: 'Beverages', price: 28.0, stock: 6, lowStockThreshold: 12, warehouse: 'Metro Store #01' },
  { id: 'p-2', sku: 'SKU-9904', barcode: '8901030990406', name: 'Thermal POS Receipt Rolls (24x)', category: 'Supplies', price: 34.5, stock: 42, lowStockThreshold: 15, warehouse: 'Bay Logistics WH' },
  { id: 'p-3', sku: 'SKU-1120', barcode: '8901030112002', name: 'Wireless Barcode Laser Scanner', category: 'Electronics', price: 119.0, stock: 14, lowStockThreshold: 8, warehouse: 'Bay Logistics WH' },
  { id: 'p-4', sku: 'SKU-3301', barcode: '8901030330109', name: 'Sterilized Nitrile Gloves (Box)', category: 'Medical', price: 16.0, stock: 9, lowStockThreshold: 20, warehouse: 'Metro Store #01' },
  { id: 'p-5', sku: 'SKU-7744', barcode: '8901030774401', name: 'Organic Matcha Tin 250g', category: 'Beverages', price: 42.0, stock: 5, lowStockThreshold: 10, warehouse: 'Metro Store #01' },
  { id: 'p-6', sku: 'SKU-5510', barcode: '8901030551008', name: 'NFC Tap & Chip Reader', category: 'Electronics', price: 89.0, stock: 19, lowStockThreshold: 5, warehouse: 'Bay Logistics WH' },
];

export const INITIAL_RETAIL_ORDERS: IRetailOrder[] = [
  { id: 'ro-1', orderNo: 'ORD-9821', customerName: 'Daniel Wright (Wholesale)', itemsCount: 12, subtotal: 420, tax: 33.6, total: 453.6, paymentMethod: 'CARD', status: 'FULFILLED', date: 'Today, 11:20 AM' },
  { id: 'ro-2', orderNo: 'ORD-9822', customerName: 'Walk-in Guest #44', itemsCount: 3, subtotal: 90, tax: 7.2, total: 97.2, paymentMethod: 'UPI', status: 'PROCESSING', date: 'Today, 12:05 PM' },
  { id: 'ro-3', orderNo: 'ORD-9823', customerName: 'Cafe Lumiere LLC', itemsCount: 8, subtotal: 248, tax: 19.84, total: 267.84, paymentMethod: 'CASH', status: 'DISPATCHED', date: 'Yesterday' },
];

export const INITIAL_PURCHASE_ORDERS: IPurchaseOrder[] = [
  { id: 'po-1', poNumber: 'PO-2026-301', supplierName: 'RoastCraft Coffee Co.', skuSummary: '40x Espresso Beans 1kg', totalCost: 720, status: 'ORDERED', expectedDate: 'Nov 29' },
  { id: 'po-2', poNumber: 'PO-2026-298', supplierName: 'MedTech Pharma Wholesale', skuSummary: '100x Nitrile Gloves', totalCost: 980, status: 'RECEIVED', expectedDate: 'Nov 24' },
];

export const INITIAL_SUPPLIERS: ISupplierRecord[] = [
  { id: 'sup-1', name: 'RoastCraft Coffee Co.', category: 'Specialty Beverages', leadTimeDays: 3, rating: 4.9, email: 'orders@roastcraft.com' },
  { id: 'sup-2', name: 'MedTech Pharma Wholesale', category: 'Clinical Consumables', leadTimeDays: 2, rating: 4.8, email: 'supply@medtech.org' },
  { id: 'sup-3', name: 'Apex Hardware & POS', category: 'Retail Tech', leadTimeDays: 5, rating: 4.7, email: 'b2b@apexhw.io' },
];

export const INITIAL_RETURNS: IReturnRecord[] = [
  { id: 'ret-1', rmaCode: 'RMA-501', orderNo: 'ORD-9810', customerName: 'Oakridge Cafe', reason: 'Damaged outer seal on 2 tins', refundAmount: 84.0, status: 'REQUESTED' },
  { id: 'ret-2', rmaCode: 'RMA-498', orderNo: 'ORD-9792', customerName: 'Walk-in Guest #19', reason: 'Duplicate scanner order', refundAmount: 119.0, status: 'REFUNDED' },
];

// =========================================================================
// RESTAURANT & HOTEL
// =========================================================================
export interface IFloorTable {
  id: string;
  tableNo: string;
  seats: number;
  zone: 'Main Dining' | 'Patio' | 'Bar';
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'DIRTY';
  guestName?: string;
  serverName?: string;
  currentBill: number;
}

export interface IMenuItem {
  id: string;
  name: string;
  category: 'Starters' | 'Mains' | 'Beverages' | 'Desserts';
  price: number;
  prepMins: number;
  available: boolean;
  dietaryTag?: string;
}

export interface IKdsTicket {
  id: string;
  ticketNo: string;
  tableLabel: string;
  orderType: 'DINE_IN' | 'TAKEAWAY' | 'ROOM_SERVICE';
  status: 'NEW' | 'PREPARING' | 'READY' | 'COMPLETED';
  elapsedSeconds: number;
  items: { name: string; qty: number; note?: string }[];
  serverName: string;
}

export interface ITableReservation {
  id: string;
  guestName: string;
  phone: string;
  partySize: number;
  tableId: string;
  timeSlot: string;
  status: 'CONFIRMED' | 'SEATED' | 'CANCELLED';
  notes?: string;
}

export interface IHotelRoom {
  id: string;
  roomNo: string;
  type: 'Deluxe King' | 'Executive Suite' | 'Ocean Penthouse';
  nightlyRate: number;
  status: 'OCCUPIED' | 'AVAILABLE' | 'RESERVED' | 'CLEANING';
  guestName?: string;
  nights: number;
}

export const INITIAL_TABLES: IFloorTable[] = [
  { id: 'tbl-1', tableNo: 'T-01', seats: 4, zone: 'Main Dining', status: 'OCCUPIED', guestName: 'Anderson Party', serverName: 'Marco', currentBill: 142.5 },
  { id: 'tbl-2', tableNo: 'T-02', seats: 2, zone: 'Patio', status: 'OCCUPIED', guestName: 'Chloe Bennett', serverName: 'Lucia', currentBill: 68.0 },
  { id: 'tbl-3', tableNo: 'T-03', seats: 6, zone: 'Main Dining', status: 'RESERVED', guestName: 'Vance Corporate', serverName: 'Marco', currentBill: 0 },
  { id: 'tbl-4', tableNo: 'T-04', seats: 4, zone: 'Main Dining', status: 'AVAILABLE', currentBill: 0 },
  { id: 'tbl-5', tableNo: 'T-05', seats: 2, zone: 'Bar', status: 'DIRTY', serverName: 'Liam', currentBill: 0 },
  { id: 'tbl-6', tableNo: 'T-06', seats: 8, zone: 'Patio', status: 'AVAILABLE', currentBill: 0 },
];

export const INITIAL_MENU: IMenuItem[] = [
  { id: 'mn-1', name: 'Truffle Wild Mushroom Risotto', category: 'Mains', price: 28, prepMins: 16, available: true, dietaryTag: 'GF • Veg' },
  { id: 'mn-2', name: 'Pan-Seared Atlantic Salmon', category: 'Mains', price: 34, prepMins: 18, available: true, dietaryTag: 'GF' },
  { id: 'mn-3', name: 'Burrata & Heirloom Tomato', category: 'Starters', price: 18, prepMins: 8, available: true, dietaryTag: 'Veg' },
  { id: 'mn-4', name: 'Wagyu Slider Trio', category: 'Starters', price: 24, prepMins: 12, available: true },
  { id: 'mn-5', name: 'Artisanal Espresso Martini', category: 'Beverages', price: 16, prepMins: 4, available: true },
  { id: 'mn-6', name: 'Warm Valrhona Lava Cake', category: 'Desserts', price: 14, prepMins: 14, available: false },
];

export const INITIAL_KDS_TICKETS: IKdsTicket[] = [
  {
    id: 'kds-1',
    ticketNo: 'TKT-104',
    tableLabel: 'Table T-01',
    orderType: 'DINE_IN',
    status: 'PREPARING',
    elapsedSeconds: 495,
    serverName: 'Marco',
    items: [
      { name: 'Pan-Seared Atlantic Salmon', qty: 2, note: 'Medium rare, sauce on side' },
      { name: 'Truffle Wild Mushroom Risotto', qty: 1 },
    ],
  },
  {
    id: 'kds-2',
    ticketNo: 'TKT-105',
    tableLabel: 'Table T-02',
    orderType: 'DINE_IN',
    status: 'NEW',
    elapsedSeconds: 165,
    serverName: 'Lucia',
    items: [
      { name: 'Burrata & Heirloom Tomato', qty: 1, note: 'No pine nuts (Allergy)' },
      { name: 'Wagyu Slider Trio', qty: 1 },
    ],
  },
  {
    id: 'kds-3',
    ticketNo: 'TKT-106',
    tableLabel: 'Room 301',
    orderType: 'ROOM_SERVICE',
    status: 'READY',
    elapsedSeconds: 740,
    serverName: 'Room Service',
    items: [{ name: 'Artisanal Espresso Martini', qty: 2 }],
  },
];

export const INITIAL_RESERVATIONS: ITableReservation[] = [
  { id: 'res-1', guestName: 'Vance Corporate', phone: '+1 555-601-8890', partySize: 6, tableId: 'tbl-3', timeSlot: '07:30 PM', status: 'CONFIRMED', notes: 'Anniversary corner booth' },
  { id: 'res-2', guestName: 'Sophia Patel', phone: '+1 555-601-2241', partySize: 4, tableId: 'tbl-4', timeSlot: '08:15 PM', status: 'CONFIRMED' },
];

export const INITIAL_HOTEL_ROOMS: IHotelRoom[] = [
  { id: 'rm-1', roomNo: 'RM-201', type: 'Deluxe King', nightlyRate: 240, status: 'OCCUPIED', guestName: 'Chloe Bennett', nights: 3 },
  { id: 'rm-2', roomNo: 'RM-202', type: 'Deluxe King', nightlyRate: 240, status: 'AVAILABLE', nights: 0 },
  { id: 'rm-3', roomNo: 'RM-301', type: 'Executive Suite', nightlyRate: 480, status: 'OCCUPIED', guestName: 'Dr. Harrison Wells', nights: 2 },
  { id: 'rm-4', roomNo: 'RM-401', type: 'Ocean Penthouse', nightlyRate: 920, status: 'CLEANING', nights: 0 },
];

// =========================================================================
// DIGITAL & SERVICE AGENCY
// =========================================================================
export interface IAgencyClient {
  id: string;
  name: string;
  industry: string;
  monthlyRetainer: number;
  activeProjects: number;
  accountLead: string;
  email: string;
  health: 'EXCELLENT' | 'GOOD' | 'AT_RISK';
  hoursUsed: number;
  hoursIncluded: number;
}

export interface IAgencyProject {
  id: string;
  name: string;
  clientName: string;
  progressPct: number;
  status: 'ACTIVE' | 'REVIEW' | 'COMPLETED';
  dueDate: string;
  budgetUsd: number;
  lead: string;
}

export interface IAgencyTask {
  id: string;
  title: string;
  project: string;
  priority: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
  assignee: string;
  dueDate: string;
  stage: 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE';
}

export interface ITimesheetEntry {
  id: string;
  memberName: string;
  clientProject: string;
  hours: number;
  ratePerHour: number;
  description: string;
  billable: boolean;
  status: 'LOGGED' | 'APPROVED';
  date: string;
}

export const INITIAL_AGENCY_CLIENTS: IAgencyClient[] = [
  { id: 'cli-1', name: 'Acme Global Brand', industry: 'Consumer Tech', monthlyRetainer: 24000, activeProjects: 3, accountLead: 'Nathan Brooks', email: 'olivia@acmeclient.com', health: 'EXCELLENT', hoursUsed: 112, hoursIncluded: 140 },
  { id: 'cli-2', name: 'FinPulse Fintech', industry: 'Financial Services', monthlyRetainer: 18500, activeProjects: 2, accountLead: 'Lucas Meyer', email: 'team@finpulse.io', health: 'GOOD', hoursUsed: 88, hoursIncluded: 100 },
  { id: 'cli-3', name: 'Verdant Energy Co.', industry: 'CleanTech', monthlyRetainer: 12500, activeProjects: 1, accountLead: 'Rachel Kim', email: 'brand@verdant.co', health: 'AT_RISK', hoursUsed: 64, hoursIncluded: 60 },
];

export const INITIAL_AGENCY_PROJECTS: IAgencyProject[] = [
  { id: 'prj-1', name: 'Q4 Design System & Mobile Rebrand', clientName: 'Acme Global Brand', progressPct: 78, status: 'ACTIVE', dueDate: '2026-12-10', budgetUsd: 68000, lead: 'Sarah Connor' },
  { id: 'prj-2', name: 'Payment Checkout Conversion Sprint', clientName: 'FinPulse Fintech', progressPct: 54, status: 'ACTIVE', dueDate: '2026-12-18', budgetUsd: 42000, lead: 'Lucas Meyer' },
  { id: 'prj-3', name: 'Sustainability Impact Microsite', clientName: 'Verdant Energy Co.', progressPct: 92, status: 'REVIEW', dueDate: '2026-11-30', budgetUsd: 26000, lead: 'Sarah Connor' },
];

export const INITIAL_AGENCY_TASKS: IAgencyTask[] = [
  { id: 'tsk-1', title: 'Finalize iOS Navigation Prototype', project: 'Q4 Design System', priority: 'URGENT', assignee: 'Sarah Connor', dueDate: 'Today', stage: 'IN_PROGRESS' },
  { id: 'tsk-2', title: 'Audit Checkout Accessibility Contrast', project: 'Conversion Sprint', priority: 'HIGH', assignee: 'Lucas Meyer', dueDate: 'Tomorrow', stage: 'TODO' },
  { id: 'tsk-3', title: 'Export Interactive Carbon Calculator', project: 'Impact Microsite', priority: 'MEDIUM', assignee: 'Sarah Connor', dueDate: 'Nov 28', stage: 'REVIEW' },
  { id: 'tsk-4', title: 'Client Executive Steering Deck', project: 'Q4 Design System', priority: 'LOW', assignee: 'Nathan Brooks', dueDate: 'Nov 22', stage: 'DONE' },
];

export const INITIAL_TIMESHEETS: ITimesheetEntry[] = [
  { id: 'ts-1', memberName: 'Sarah Connor', clientProject: 'Acme • Q4 Design System', hours: 6.5, ratePerHour: 165, description: 'Built reusable bottom sheet & token kit', billable: true, status: 'APPROVED', date: '2026-11-25' },
  { id: 'ts-2', memberName: 'Lucas Meyer', clientProject: 'FinPulse • Conversion Sprint', hours: 4.0, ratePerHour: 150, description: 'Checkout funnel telemetry & QA', billable: true, status: 'LOGGED', date: '2026-11-26' },
];
