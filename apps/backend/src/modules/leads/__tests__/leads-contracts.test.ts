import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CaptureLeadSchema,
  ManualLeadCreateSchema,
  UpdateLeadSchema,
  buildLeadCode,
  checkLeadCaptureRateLimit,
  escapeCsvCell,
  extractHost,
  inferPriority,
  resetLeadCaptureRateLimiter,
} from '../leads.service';

test('CaptureLeadSchema validates required fields and normalizes defaults', () => {
  const parsed = CaptureLeadSchema.parse({
    fullName: '  Rajesh Mohanty ',
    phone: ' +91 6370362109 ',
    email: '',
    organizationName: 'Kalinga Residential Academy',
    buildTarget: 'Complete Web + Mobile + SaaS Bundle',
  });

  assert.equal(parsed.fullName, 'Rajesh Mohanty');
  assert.equal(parsed.phone, '+91 6370362109');
  assert.equal(parsed.industryVertical, 'General Business');

  assert.throws(() =>
    CaptureLeadSchema.parse({
      fullName: 'A',
      phone: '123',
    })
  );
});

test('inferPriority flags enterprise/bundle/SaaS inquiries as HOT', () => {
  assert.equal(inferPriority('Complete Web + Mobile + SaaS Bundle'), 'HOT');
  assert.equal(inferPriority('Custom Website', 'Need urgent white-label portal'), 'HOT');
  assert.equal(inferPriority('Custom Website', '5-page brochure site'), 'WARM');
});

test('extractHost normalizes URLs cleanly', () => {
  assert.equal(extractHost('https://BarinaTech.ONLINE/contact'), 'barinatech.online');
  assert.equal(extractHost('http://partner-clinic.in:3000/book'), 'partner-clinic.in');
  assert.equal(extractHost(undefined), 'external-website');
});

test('buildLeadCode and escapeCsvCell format deterministically', () => {
  const code = buildLeadCode(41, new Date('2026-12-16T10:00:00Z'));
  assert.match(code, /^BL-2026-0042-[0-9A-F]{4}$/);
  assert.equal(escapeCsvCell('He said "Hi, Barina"'), '"He said ""Hi, Barina"""');
});

test('UpdateLeadSchema and ManualLeadCreateSchema accept CRM pipeline transitions', () => {
  const upd = UpdateLeadSchema.parse({
    status: 'DEMO_SCHEDULED',
    priority: 'HOT',
    estimatedValueInr: 120000,
    assignedTo: 'Gyana',
    nextAction: 'Send proposal deck',
  });
  assert.equal(upd.status, 'DEMO_SCHEDULED');
  assert.equal(upd.estimatedValueInr, 120000);

  const manual = ManualLeadCreateSchema.parse({
    fullName: 'Sujit Panda',
    phone: '+91 9861001122',
    status: 'QUALIFIED',
    priority: 'HOT',
  });
  assert.equal(manual.status, 'QUALIFIED');
});

test('checkLeadCaptureRateLimit enforces per-IP sliding window', () => {
  resetLeadCaptureRateLimiter();
  const base = 1_700_000_000_000;
  for (let i = 0; i < 3; i += 1) {
    assert.equal(checkLeadCaptureRateLimit('1.2.3.4', base + i * 100, 3, 60_000).allowed, true);
  }
  assert.equal(checkLeadCaptureRateLimit('1.2.3.4', base + 500, 3, 60_000).allowed, false);
  // Different IP remains allowed
  assert.equal(checkLeadCaptureRateLimit('5.6.7.8', base + 500, 3, 60_000).allowed, true);
  // Window expiration resets counter
  assert.equal(checkLeadCaptureRateLimit('1.2.3.4', base + 65_000, 3, 60_000).allowed, true);
});
