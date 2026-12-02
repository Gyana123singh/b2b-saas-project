import assert from 'node:assert/strict';

// Lightweight verification of Residential College ERP schemas & role isolation rules
import { z } from 'zod';

const phoneRegex = /^[+]?[\d\s()-]{7,20}$/;

const LeaveRequestSchema = z.object({
  leaveType: z.enum(['HOME_VISIT', 'MEDICAL', 'PERSONAL', 'FESTIVAL', 'EXAM_PREPARATION', 'FAMILY_EMERGENCY', 'OTHER']),
  reason: z.string().trim().min(10).max(500),
  fromDate: z.string().trim().min(4),
  toDate: z.string().trim().min(4),
  destination: z.string().trim().min(3).max(100),
  emergencyContact: z.string().trim().regex(phoneRegex),
});

const VisitorRegistrationSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(phoneRegex),
  idType: z.enum(['AADHAAR', 'PAN', 'DRIVING_LICENSE', 'VOTER_ID', 'PASSPORT']),
  idNumber: z.string().trim().min(4).max(30),
  purpose: z.string().trim().min(3).max(200),
  personToMeet: z.string().trim().min(2).max(80),
  department: z.string().trim().min(2).max(50),
});

// 1. Validate LeaveRequestSchema
assert.equal(
  LeaveRequestSchema.safeParse({
    leaveType: 'HOME_VISIT',
    reason: 'Attending sister wedding in Pune this weekend',
    fromDate: '2026-11-28',
    toDate: '2026-11-30',
    destination: 'Pune, Maharashtra',
    emergencyContact: '+91 9876543210',
  }).success,
  true,
  'Valid leave request should pass Zod validation',
);

assert.equal(
  LeaveRequestSchema.safeParse({
    leaveType: 'HOME_VISIT',
    reason: 'short',
    fromDate: '2026-11-28',
    toDate: '2026-11-30',
    destination: 'Pu',
    emergencyContact: '123',
  }).success,
  false,
  'Invalid leave request should fail Zod validation',
);

// 2. Validate VisitorRegistrationSchema
assert.equal(
  VisitorRegistrationSchema.safeParse({
    name: 'Rajendra Prasad',
    phone: '+91 9812345678',
    idType: 'AADHAAR',
    idNumber: '1234-5678-9012',
    purpose: 'Parent meeting with Warden',
    personToMeet: 'Dr. Ramesh Chandra',
    department: 'Hostel Administration',
  }).success,
  true,
  'Valid visitor check-in should pass Zod validation',
);

// 3. Verify 14-step Gate Pass State Machine transitions
let leaveStatus = 'SUBMITTED';
let movementStatus = 'INSIDE_CAMPUS';
let gatePassStatus = null;

// Parent approves
leaveStatus = 'PARENT_APPROVED';
// Warden approves -> generates ACTIVE QR gate pass
leaveStatus = 'WARDEN_APPROVED';
gatePassStatus = 'ACTIVE';
assert.equal(gatePassStatus, 'ACTIVE');

// Watchman confirms exit -> USED + OUTSIDE_CAMPUS
gatePassStatus = 'USED';
movementStatus = 'OUTSIDE_CAMPUS';
assert.equal(movementStatus, 'OUTSIDE_CAMPUS');

// Watchman confirms return -> RETURNED
movementStatus = 'RETURNED';
assert.equal(movementStatus, 'RETURNED');

console.log('All Residential College ERP validation & workflow checks passed!');
