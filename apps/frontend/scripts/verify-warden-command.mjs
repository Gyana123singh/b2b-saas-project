import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('./') && !specifier.endsWith('.ts') && !specifier.endsWith('.js') && !specifier.endsWith('.mjs')) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
  clear: () => storage.clear(),
};

const {
  useWebCampusStore,
  hasWardenPermission,
} = await import('../src/store/campus-store.ts');

console.log('Running Warden Command Center integration verification...');

// 1. Store baseline & hostellers
{
  const s = useWebCampusStore.getState();
  const hostellers = s.students.filter((st) => st.isHosteller);
  assert.equal(hostellers.length, 400, 'Expected 400 initial hostellers');
  assert.equal(s.buildings.length, 4, 'Expected 4 hostel buildings');
  assert.equal(s.gatePasses.some((g) => g.isOverdue && g.status === 'USED'), true, 'Expected seeded overdue return');
}

// 2. Gate Truth Separation: Approving leave generates QR without marking student outside campus
{
  const store = useWebCampusStore.getState();
  const stuBefore = store.students.find((x) => x.id === 'cstu-3');
  assert.equal(stuBefore.movementStatus, 'INSIDE_CAMPUS');

  store.wardenApproveLeave('lr-2', 'Approved medical leave');
  const afterApprove = useWebCampusStore.getState();
  const lr2 = afterApprove.leaveRequests.find((l) => l.id === 'lr-2');
  assert.equal(lr2.status, 'WARDEN_APPROVED');
  assert.ok(lr2.gatePassId, 'Expected generated QR gate pass ID');

  const gp = afterApprove.gatePasses.find((g) => g.id === lr2.gatePassId);
  assert.equal(gp.status, 'ACTIVE');
  assert.equal(gp.singleUse, true);

  // Critical invariant: student is STILL inside campus until physical gate exit scan!
  const stuAfterApprove = afterApprove.students.find((x) => x.id === 'cstu-3');
  assert.equal(stuAfterApprove.movementStatus, 'INSIDE_CAMPUS', 'QR generation must NOT mark student outside campus');

  // 3. Physical Gate Exit + Single-use Anti-Replay Guard
  const exitRes = afterApprove.confirmGateExit(gp.id, 'Raju Singh');
  assert.equal(exitRes.ok, true, 'First physical gate exit scan must succeed');

  const afterExit = useWebCampusStore.getState();
  const stuOutside = afterExit.students.find((x) => x.id === 'cstu-3');
  assert.equal(stuOutside.movementStatus, 'OUTSIDE_CAMPUS', 'Verified exit must update status to OUTSIDE_CAMPUS');

  const replayRes = afterExit.confirmGateExit(gp.id, 'Raju Singh');
  assert.equal(replayRes.ok, false, 'Duplicate QR scan must be rejected');
  assert.equal(replayRes.reason, 'REPLAY_BLOCKED');

  const replayAlerts = useWebCampusStore.getState().alerts.filter((a) => a.type === 'DUPLICATE_QR_REPLAY');
  assert.ok(replayAlerts.length >= 1, 'Duplicate QR scan must create critical replay alert');

  // Return restores INSIDE_CAMPUS
  const retRes = useWebCampusStore.getState().confirmGateReturn(gp.id, 'Raju Singh');
  assert.equal(retRes.ok, true, 'Return scan must succeed');
  assert.equal(useWebCampusStore.getState().students.find((x) => x.id === 'cstu-3').movementStatus, 'INSIDE_CAMPUS');
}

// 4. QR Revocation blocks exit scan
{
  const s = useWebCampusStore.getState();
  s.setActiveWardenRole('CHIEF_WARDEN', 'Dr. Ramesh Chandra');
  const revokeRes = s.revokeGatePass('gp-1', 'Parent requested trip cancellation');
  assert.equal(revokeRes.ok, true);

  const scanRevoked = useWebCampusStore.getState().confirmGateExit('gp-1', 'Gate Guard');
  assert.equal(scanRevoked.ok, false);
  assert.equal(scanRevoked.reason, 'REVOKED');
}

// 5. Authorized Manual Movement Correction & RBAC enforcement
{
  const s = useWebCampusStore.getState();
  s.setActiveWardenRole('SECURITY_GUARD', 'Raju Singh');
  const denied = s.manualCorrectMovement('cstu-2', 'INSIDE_CAMPUS', 'Walked in through side gate', 'Raju Singh');
  assert.equal(denied.ok, false);
  assert.equal(denied.reason, 'PERMISSION_DENIED');

  s.setActiveWardenRole('CHIEF_WARDEN', 'Dr. Ramesh Chandra');
  const emptyReason = s.manualCorrectMovement('cstu-2', 'INSIDE_CAMPUS', '   ', 'Dr. Ramesh Chandra');
  assert.equal(emptyReason.ok, false);
  assert.equal(emptyReason.reason, 'REASON_REQUIRED');

  const okCorr = s.manualCorrectMovement('cstu-2', 'INSIDE_CAMPUS', 'Gate tablet offline during return', 'Dr. Ramesh Chandra');
  assert.equal(okCorr.ok, true);
  assert.equal(useWebCampusStore.getState().students.find((x) => x.id === 'cstu-2').movementStatus, 'INSIDE_CAMPUS');
}

// 6. Room capacity & duplicate allocation guard
{
  const s = useWebCampusStore.getState();
  const cstu1 = s.students.find((x) => x.id === 'cstu-1');
  const dupRes = s.allocateBed('cstu-1', cstu1.buildingId, cstu1.roomNumber);
  assert.equal(dupRes.ok, false);
  assert.equal(dupRes.reason, 'DUPLICATE_BED_ALLOCATION');

  // Day scholar allocated to a brand-new or full room: find hb-1 Rm 101 capacity check
  const rm101Count = s.students.filter((x) => x.isHosteller && x.buildingId === 'hb-1' && x.roomNumber === '101').length;
  const rm101Cap = s.roomCapacities['hb-1:101'];
  assert.ok(rm101Count <= rm101Cap, 'Room occupancy must not exceed room capacity');

  // Create a fresh room with capacity = 4 and fill or pick a day scholar into a brand new test room '999'
  for (let idx = 401; idx <= 404; idx++) {
    const res = useWebCampusStore.getState().allocateBed(`cstu-${idx}`, 'hb-1', '999');
    assert.equal(res.ok, true, `Expected bed ${idx} in room 999 to fit`);
  }
  const overflow = useWebCampusStore.getState().allocateBed('cstu-405', 'hb-1', '999');
  assert.equal(overflow.ok, false, '5th student in 4-bed room 999 must be blocked');
  assert.equal(overflow.reason, 'ROOM_CAPACITY_EXCEEDED');
}

// 7. Room inspection failure automatically creates linked maintenance complaint
{
  const s = useWebCampusStore.getState();
  const complaintsBefore = s.complaints.length;
  s.createInspection({
    title: 'Smoke & Tap Inspection Test',
    type: 'WATER_PLUMBING',
    buildingId: 'hb-2',
    floor: 2,
    roomNumber: '202',
    assignedTo: 'Suresh Nair',
    scheduledDate: '2026-11-28',
  });
  const latestIns = useWebCampusStore.getState().inspections[0];
  const compRes = useWebCampusStore.getState().completeInspection(
    latestIns.id,
    [
      { id: 'i-1', label: 'Sink drain clear', result: 'PASS' },
      { id: 'i-2', label: 'Flush valve working', result: 'FAIL', note: 'Valve stuck open' },
    ],
    'Dr. Ramesh Chandra',
  );
  assert.equal(compRes.scorePct, 50);
  assert.equal(compRes.spawnedComplaintIds.length, 1);

  const afterComp = useWebCampusStore.getState();
  assert.equal(afterComp.complaints.length, complaintsBefore + 1);
  assert.equal(afterComp.complaints[0].sourceInspectionId, latestIns.id);

  afterComp.verifyCloseInspection(latestIns.id, 'Dr. Ramesh Chandra');
  assert.equal(useWebCampusStore.getState().inspections[0].status, 'VERIFIED_CLOSED');
}

// 8. Confidential Student Welfare RBAC Masking
{
  const s = useWebCampusStore.getState();
  assert.equal(hasWardenPermission('SECURITY_GUARD', 'VIEW_WELFARE_NOTES', s.wardenRolePermissions), false);
  assert.equal(hasWardenPermission('HOSTEL_WARDEN', 'VIEW_WELFARE_NOTES', s.wardenRolePermissions), false);
  assert.equal(hasWardenPermission('CHIEF_WARDEN', 'VIEW_WELFARE_NOTES', s.wardenRolePermissions), true);

  s.setActiveWardenRole('HOSTEL_WARDEN', 'Dr. Sunita Devi');
  const blockedWelfare = s.updateWelfareCase('wf-1', { status: 'CLOSED' });
  assert.equal(blockedWelfare.ok, false);
  assert.equal(blockedWelfare.reason, 'PERMISSION_DENIED');

  s.setActiveWardenRole('CHIEF_WARDEN', 'Dr. Ramesh Chandra');
  const allowedWelfare = s.updateWelfareCase('wf-1', { status: 'FOLLOW_UP' });
  assert.equal(allowedWelfare.ok, true);
}

// 9. Blacklisted Visitor Guard
{
  const res = useWebCampusStore.getState().registerVisitor({
    name: 'Vikram Solanki',
    phone: '+91 9900112233',
    idType: 'AADHAAR',
    idNumber: '9876-4321-1100',
    purpose: 'Walk-in visit',
    personToMeet: 'Student',
    department: 'Hostel',
  });
  assert.equal(res.ok, false, 'Blacklisted visitor must be blocked');
  assert.match(res.reason, /^BLACKLISTED:/);
}

// 10. Incident lifecycle & Duty Roster Handover
{
  const s = useWebCampusStore.getState();
  s.advanceIncident('inc-1', 'ACTION_REQUIRED', 'Parent & Discipline Committee convened');
  assert.equal(useWebCampusStore.getState().incidents.find((i) => i.id === 'inc-1').status, 'ACTION_REQUIRED');
  s.saveHandoverNote('stf-1', 'Night patrol complete across Blocks 1-4');
  assert.equal(useWebCampusStore.getState().staffRoster.find((x) => x.id === 'stf-1').handoverNote, 'Night patrol complete across Blocks 1-4');
  assert.ok(useWebCampusStore.getState().wardenAuditLogs.length > 5, 'Expected audit trail growth');
}

console.log('ALL 10 WARDEN COMMAND CENTER VERIFICATION SUITES PASSED!');
