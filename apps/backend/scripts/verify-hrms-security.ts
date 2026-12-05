import assert from 'node:assert/strict';
import mongoose, { Schema } from 'mongoose';
import { UserRole } from '@businessos/shared';
import { sanitizeStaffForViewer } from '../src/modules/staff/staff.service';
import { tenantIsolationPlugin } from '../src/database/plugins/tenant-isolation.plugin';

const mockStaffDoc = {
  _id: 'stf-101',
  tenantId: 'tenant-rc',
  userId: 'usr-emp-1',
  employeeCode: 'FAC-001',
  fullName: 'Dr. Aarav Deshmukh',
  workEmail: 'aarav@nalanda.edu',
  designation: 'Senior Professor',
  department: 'Physics',
  branchId: 'HQ-01',
  basicPay: 52000,
  hra: 15600,
  da: 6000,
  tdsMonthly: 3500,
  panNumber: 'ABCDE1234F',
  aadhaarLast4: '9876',
  bankName: 'HDFC Bank',
  bankAccountMasked: 'XXXX-5100',
  ifscCode: 'HDFC0000104',
  personalEmail: 'personal@gmail.com',
  phone: '+91 9800001000',
};

// 1. Peer employee must NOT receive salary, tax, bank, or KYC fields
const peerView = sanitizeStaffForViewer(mockStaffDoc, {
  userId: 'usr-emp-other',
  role: UserRole.EMPLOYEE,
});
assert.equal(peerView.fullName, 'Dr. Aarav Deshmukh');
assert.equal(peerView.basicPay, undefined, 'Peer view must redact basicPay');
assert.equal(peerView.tdsMonthly, undefined, 'Peer view must redact tdsMonthly');
assert.equal(peerView.panNumber, undefined, 'Peer view must redact PAN');
assert.equal(peerView.bankAccountMasked, undefined, 'Peer view must redact bank account');
assert.equal(peerView.compensationRedacted, true);

// 2. Employee viewing OWN profile gets full access
const selfView = sanitizeStaffForViewer(mockStaffDoc, {
  userId: 'usr-emp-1',
  role: UserRole.EMPLOYEE,
});
assert.equal(selfView.basicPay, 52000, 'Self view must include own salary');
assert.equal(selfView.panNumber, 'ABCDE1234F');

// 3. Tenant Admin gets full access
const adminView = sanitizeStaffForViewer(mockStaffDoc, {
  userId: 'usr-admin',
  role: UserRole.TENANT_ADMIN,
});
assert.equal(adminView.basicPay, 52000, 'Admin view must include salary');
assert.equal(adminView.bankAccountMasked, 'XXXX-5100');

// 4. Tenant Isolation Plugin fails closed when tenantId & tenantContext are both omitted
const TestSchema = new Schema({ name: String });
TestSchema.plugin(tenantIsolationPlugin);
const TestModel = mongoose.model('HrmsIsolationSmokeTest', TestSchema);

const qWithoutTenant = TestModel.find({});
const hooks: any[] = (TestSchema as any).s.hooks._pres.get('find') || [];
assert.throws(
  () => {
    for (const h of hooks) {
      h.fn.call(qWithoutTenant);
    }
  },
  /Tenant isolation violation/,
  'Query without tenantId or tenantContext must fail closed'
);

const qWithContext = TestModel.find({}).setOptions({ tenantContext: { tenantId: '65f000000000000000000001' } });
for (const h of hooks) {
  h.fn.call(qWithContext);
}
assert.equal(String(qWithContext.getFilter().tenantId), '65f000000000000000000001');

console.log('ALL BACKEND HRMS SECURITY & TENANT ISOLATION CHECKS PASSED');
