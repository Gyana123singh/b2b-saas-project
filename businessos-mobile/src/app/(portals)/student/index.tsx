import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useRouter } from 'expo-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { FileUploadField, FormField } from '@/components/ui/Inputs';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { FullScreenModal, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { HostelComplaintSchema, LeaveRequestSchema } from '@/schemas/campus';
import { useCampusStore } from '@/stores/campus.store';
import { useEducationStore } from '@/stores/education.store';
import { useMobileTimetableStore } from '@/stores/timetable.store';
import { useExaminationMobileStore } from '@/stores/examination.store';
import { useSeatingMobileStore } from '@/stores/seating.store';
import { useUiStore } from '@/stores/ui.store';
import { filterVisibleTimetablesForViewer, formatTimeDisplay } from '@/utils/timetable-engine';
import { ComplaintCategory, IGatePass, LeaveStatus, LeaveType } from '@/types/campus';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import { formatINR, formatTimer } from '@/utils/format';

const CBT_QUESTIONS = [
  { id: 'q1', prompt: 'What is the SI unit of magnetic flux?', options: ['Tesla', 'Weber', 'Henry', 'Gauss'], correct: 1 },
  { id: 'q2', prompt: 'Lenz’s Law is a direct consequence of conservation of:', options: ['Mass', 'Momentum', 'Energy', 'Charge'], correct: 2 },
  { id: 'q3', prompt: 'Derivative of sin(2x) with respect to x equals:', options: ['cos(2x)', '2cos(2x)', '-2cos(2x)', '2sin(x)'], correct: 1 },
];

type LeaveForm = z.infer<typeof LeaveRequestSchema>;
type ComplaintForm = z.infer<typeof HostelComplaintSchema>;

export default function StudentPortalScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const homeworks = useEducationStore((s) => s.homeworks);
  const generatedCards = useEducationStore((s) => s.generatedCards);
  const lmsResources = useEducationStore((s) => s.lmsResources);
  const showToast = useUiStore((s) => s.showToast);

  // Residential Campus Store
  const students = useCampusStore((s) => s.students);
  const feeTransactions = useCampusStore((s) => s.feeTransactions);
  const leaveRequests = useCampusStore((s) => s.leaveRequests);
  const gatePasses = useCampusStore((s) => s.gatePasses);
  const messMenus = useCampusStore((s) => s.messMenus);
  const submitLeaveRequest = useCampusStore((s) => s.submitLeaveRequest);
  const submitComplaint = useCampusStore((s) => s.submitComplaint);
  const ttTimetables = useMobileTimetableStore((s) => s.timetables);
  const ttVisibility = useMobileTimetableStore((s) => s.visibilitySettings);
  const ttGeneral = useMobileTimetableStore((s) => s.generalSettings);
  const examList = useExaminationMobileStore((s) => s.examinations);
  const examSeats = useExaminationMobileStore((s) => s.seatingAllocations);
  const examResults = useExaminationMobileStore((s) => s.results);
  const physPlans = useSeatingMobileStore((s) => s.plans);
  const physAllocs = useSeatingMobileStore((s) => s.allocations);
  const [ttDay, setTtDay] = useState('MON');

  const student = useMemo(() => students[0], [students]); // Aarav Sharma (cstu-1)
  const publishedStudentPeriods = useMemo(() => {
    const res = filterVisibleTimetablesForViewer({
      timetables: ttTimetables,
      visibility: ttVisibility,
      viewer: { role: 'STUDENT', studentClassId: 'cls-xi-sci', studentSectionId: 'A' },
    });
    return res.periods.filter((p) => p.day === ttDay);
  }, [ttTimetables, ttVisibility, ttDay]);
  const myLeaves = useMemo(
    () => leaveRequests.filter((l) => l.studentId === student?.id),
    [leaveRequests, student],
  );
  const myPasses = useMemo(
    () => gatePasses.filter((g) => g.studentId === student?.id),
    [gatePasses, student],
  );

  const [tab, setTab] = useState<'OVERVIEW' | 'HOSTEL' | 'HOMEWORK' | 'EXAM' | 'PORTFOLIO'>('OVERVIEW');
  const [uploadedHw, setUploadedHw] = useState<Record<string, string>>({});
  const [examOpen, setExamOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secsLeft, setSecsLeft] = useState(300);
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);

  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [qrPassModal, setQrPassModal] = useState<IGatePass | null>(null);

  const {
    control: leaveCtrl,
    handleSubmit: handleLeaveSubmit,
    setValue: setLeaveVal,
    watch: watchLeave,
    reset: resetLeave,
  } = useForm<LeaveForm>({
    resolver: zodResolver(LeaveRequestSchema),
    defaultValues: {
      leaveType: 'HOME_VISIT',
      reason: '',
      fromDate: '2026-11-28',
      toDate: '2026-11-30',
      destination: 'Pune, Maharashtra',
      emergencyContact: student?.parentPhone ?? '+91 8000000001',
    },
  });

  const {
    control: compCtrl,
    handleSubmit: handleCompSubmit,
    reset: resetComp,
  } = useForm<ComplaintForm>({
    resolver: zodResolver(HostelComplaintSchema),
    defaultValues: {
      category: 'ELECTRICAL',
      title: '',
      description: '',
      priority: 'MEDIUM',
    },
  });

  const leaveTypeVal = watchLeave('leaveType');

  useEffect(() => {
    if (!examOpen) return;
    const t = setInterval(() => {
      setSecsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [examOpen]);

  const handleFinishExam = () => {
    const score = CBT_QUESTIONS.reduce((acc, q) => acc + (answers[q.id] === q.correct ? 1 : 0), 0);
    setSubmittedScore(score);
    setExamOpen(false);
    showToast('CBT Submitted (Simulated)', `Scored ${score}/${CBT_QUESTIONS.length} (${Math.round((score / CBT_QUESTIONS.length) * 100)}%).`, 'success');
  };

  const onSubmitLeave = (data: LeaveForm) => {
    if (!student) return;
    submitLeaveRequest({
      studentId: student.id,
      studentName: student.name,
      rollNo: student.rollNo,
      roomNumber: student.roomNumber ?? '101',
      buildingName: student.buildingName ?? 'Vivekananda Hostel',
      parentId: student.parentId,
      parentName: student.parentName,
      parentPhone: student.parentPhone,
      leaveType: data.leaveType as LeaveType,
      reason: data.reason,
      fromDate: data.fromDate,
      toDate: data.toDate,
      destination: data.destination,
      emergencyContact: data.emergencyContact,
    });
    setLeaveModalOpen(false);
    resetLeave();
    showToast('Outing Request Sent', `Forwarded to ${student.parentName} for parent approval.`, 'success');
  };

  const onSubmitComplaint = (data: ComplaintForm) => {
    if (!student) return;
    submitComplaint({
      studentId: student.id,
      studentName: student.name,
      roomNumber: student.roomNumber ?? '101',
      buildingName: student.buildingName ?? 'Vivekananda Hostel',
      category: data.category as ComplaintCategory,
      title: data.title,
      description: data.description,
      priority: data.priority,
    });
    setComplaintModalOpen(false);
    resetComp();
    showToast('Complaint Logged', 'Hostel Warden has been notified.', 'success');
  };

  return (
    <ScreenShell
      title="Student Portal"
      subtitle={`${student?.name ?? 'Aarav Sharma'} • ${student?.rollNo ?? 'SCI-24-001'} • ${student?.buildingName ?? 'Vivekananda Hostel'}`}
      showBack
    >
      <SimulatedBanner text="Residential Scholar Companion — Outing QR Passes, Mess, CBT & Homework" />

      <View style={styles.kpiRow}>
        <View style={{ flex: 1 }}>
          <StatCard label="Attendance" value={`${student?.attendancePct ?? 94}%`} trend="Above 75% min" trendTone="success" icon="CalendarCheck" />
        </View>
        <View style={{ flex: 1 }}>
          <StatCard
            label="Campus Status"
            value={student?.movementStatus === 'INSIDE_CAMPUS' ? 'Inside' : 'Outside'}
            trend={`Room ${student?.roomNumber ?? '101'}`}
            trendTone={student?.movementStatus === 'INSIDE_CAMPUS' ? 'success' : 'warning'}
            icon="ShieldCheck"
          />
        </View>
      </View>

      <SegmentedControl
        options={[
          { key: 'OVERVIEW', label: 'Today' },
          { key: 'HOSTEL', label: 'Hostel & Pass' },
          { key: 'HOMEWORK', label: 'Tasks' },
          { key: 'EXAM', label: 'CBT' },
          { key: 'PORTFOLIO', label: 'Results' },
        ]}
        value={tab}
        onChange={(v) => setTab(v as typeof tab)}
      />

      {tab === 'OVERVIEW' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>Published Class Schedule (XI Sci A)</Text>
              <StatusBadge label={ttDay} tone="primary" showIcon={false} />
            </View>
            <SegmentedControl
              options={[
                { key: 'MON', label: 'Mon' },
                { key: 'TUE', label: 'Tue' },
                { key: 'WED', label: 'Wed' },
                { key: 'THU', label: 'Thu' },
                { key: 'FRI', label: 'Fri' },
                { key: 'SAT', label: 'Sat' },
              ]}
              value={ttDay}
              onChange={setTtDay}
            />
            {publishedStudentPeriods.map((p, idx) => (
              <View key={`${p.rowId}-${idx}`} style={{ paddingVertical: 4 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                  {formatTimeDisplay(p.startTime, ttGeneral.timeFormat)} — {p.subjectName}
                </Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {p.periodType === 'BREAK' || p.periodType === 'LUNCH' || p.periodType === 'ASSEMBLY'
                    ? 'Break / Non-Teaching'
                    : `${p.roomName || 'Assigned Room'} • ${p.teacherName || 'Faculty'}`}
                </Text>
              </View>
            ))}
          </DataCard>
          <Text style={[Typography.h3, { color: colors.text }]}>Recent LMS Study Files ({lmsResources.length})</Text>
          {lmsResources.map((r) => (
            <DataCard key={r.id} style={{ gap: 4 }}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>{r.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {r.courseCode} • {r.unit} • {r.fileType}
              </Text>
            </DataCard>
          ))}
        </View>
      )}

      {tab === 'HOSTEL' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.xs, borderLeftWidth: 4, borderLeftColor: colors.primary }}>
            <View style={styles.rowBetween}>
              <Text style={[Typography.h3, { color: colors.text }]}>Digital Hostel ID</Text>
              <StatusBadge label={`ROOM ${student?.roomNumber ?? '101'}`} tone="info" />
            </View>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              {student?.buildingName ?? 'Vivekananda Hostel'} • {student?.batch}{'\n'}
              Guardian: {student?.parentName} ({student?.parentPhone})
            </Text>
          </DataCard>

          <View style={styles.kpiRow}>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label="Request Outing Pass"
                leftIcon="QrCode"
                compact
                onPress={() => setLeaveModalOpen(true)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <SecondaryButton
                label="Report Issue"
                leftIcon="AlertTriangle"
                compact
                onPress={() => setComplaintModalOpen(true)}
              />
            </View>
          </View>

          {myPasses.length > 0 && (
            <>
              <Text style={[Typography.h3, { color: colors.text }]}>My Digital QR Gate Passes ({myPasses.length})</Text>
              {myPasses.map((gp) => (
                <DataCard key={gp.id} style={{ gap: Spacing.xs }}>
                  <View style={styles.rowBetween}>
                    <Text style={[Typography.bodyMedium, { color: colors.text }]}>{gp.destination}</Text>
                    <StatusBadge label={gp.status} tone={gp.status === 'ACTIVE' ? 'success' : 'info'} />
                  </View>
                  <Text style={[Typography.caption, { color: colors.textMuted }]}>
                    Valid {gp.validFrom.slice(0, 10)} → {gp.validUntil.slice(0, 10)}
                  </Text>
                  <SecondaryButton
                    label="Show QR Gate Pass"
                    leftIcon="QrCode"
                    compact
                    onPress={() => setQrPassModal(gp)}
                  />
                </DataCard>
              ))}
            </>
          )}

          <Text style={[Typography.h3, { color: colors.text }]}>My Outing / Leave Requests ({myLeaves.length})</Text>
          {myLeaves.map((lr) => (
            <DataCard key={lr.id} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>{lr.leaveType.replace('_', ' ')}</Text>
                <StatusBadge
                  label={lr.status.replace('_', ' ')}
                  tone={
                    lr.status === LeaveStatus.WARDEN_APPROVED
                      ? 'success'
                      : lr.status === LeaveStatus.PARENT_APPROVED
                      ? 'info'
                      : lr.status === LeaveStatus.SUBMITTED
                      ? 'warning'
                      : 'danger'
                  }
                />
              </View>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                {lr.fromDate} → {lr.toDate} • {lr.destination}
              </Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>{lr.reason}</Text>
            </DataCard>
          ))}

          {messMenus[0] && (
            <DataCard style={{ gap: 6 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>Today’s Mess Highlights ({messMenus[0].day})</Text>
              {messMenus[0].meals.map((m) => (
                <Text key={m.type} style={[Typography.caption, { color: colors.textSecondary }]}>
                  <Text style={{ fontWeight: '700', color: colors.text }}>{m.type}: </Text>
                  {m.items.slice(0, 4).join(', ')} ({m.timing})
                </Text>
              ))}
            </DataCard>
          )}
        </View>
      )}

      {tab === 'HOMEWORK' && (
        <View style={{ gap: Spacing.md }}>
          {homeworks.map((hw) => (
            <DataCard key={hw.id} style={{ gap: Spacing.sm }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text, flex: 1 }]}>{hw.title}</Text>
                <StatusBadge label={uploadedHw[hw.id] ? 'SUBMITTED' : 'DUE SOON'} tone={uploadedHw[hw.id] ? 'success' : 'warning'} />
              </View>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>{hw.instructions}</Text>
              <FileUploadField
                label="Upload Assignment Solution (Local)"
                fileName={uploadedHw[hw.id]}
                onPick={(f) => setUploadedHw((p) => ({ ...p, [hw.id]: f.name }))}
              />
            </DataCard>
          ))}
        </View>
      )}

      {tab === 'EXAM' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.xs }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Hall Seating Slip & Exam Schedule</Text>
            {physAllocs
              .filter((a) => a.studentId === (student?.id ?? 'cstu-1') && physPlans.find((p) => p.id === a.seatingPlanId)?.status === 'PUBLISHED')
              .slice(0, 1)
              .map((seat) => (
                <StatusBadge
                  key={seat.id}
                  label={`${seat.roomNumber} • Table ${seat.tableDisplayNumber} • Seat ${seat.seatLabel} (${seat.rollNo})`}
                  tone="info"
                />
              ))}
            {physAllocs.filter((a) => a.studentId === (student?.id ?? 'cstu-1')).length === 0 &&
              examSeats
                .filter((a) => a.studentId === (student?.id ?? 'cstu-1'))
                .slice(0, 1)
                .map((seat) => (
                  <StatusBadge
                    key={seat.id}
                    label={`Hall ${seat.roomNumber} • Bench ${seat.benchNumber} • Seat ${seat.seatLabel}`}
                    tone="info"
                  />
                ))}
            {(examList.find((e) => e.timetableStatus === 'PUBLISHED')?.subjects || []).map((paper) => (
              <Text key={paper.id} style={[Typography.caption, { color: colors.textSecondary }]}>
                • {paper.examDate} ({paper.startTime}–{paper.endTime}): {paper.subjectName} — Room {paper.roomName || 'TBA'}
              </Text>
            ))}
          </DataCard>

          <DataCard style={{ gap: Spacing.md }}>
          <Text style={[Typography.h3, { color: colors.text }]}>Mock Computer-Based Test (CBT)</Text>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            3 timed multiple-choice questions covering Electromagnetism & Calculus.
          </Text>
          {submittedScore !== null ? (
            <StatusBadge label={`LAST ATTEMPT: ${submittedScore}/${CBT_QUESTIONS.length} CORRECT`} tone="success" />
          ) : null}
          <PrimaryButton
            label="Launch Timed CBT Exam"
            leftIcon="Timer"
            onPress={() => {
              setSecsLeft(300);
              setExamOpen(true);
            }}
          />
          </DataCard>
        </View>
      )}

      {tab === 'PORTFOLIO' && (
        <View style={{ gap: Spacing.md }}>
          {student ? (
            <DataCard style={{ gap: 6, borderLeftWidth: 4, borderLeftColor: colors.primary }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text }]}>Fee Account & No-Dues Status (INR)</Text>
                <StatusBadge
                  label={student.feeStatus}
                  tone={student.feeStatus === 'PAID' ? 'success' : student.feeStatus === 'OVERDUE' ? 'danger' : 'warning'}
                />
              </View>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                Paid {formatINR(student.feesPaidINR)} of {formatINR(student.totalFeesINR)} • Balance {formatINR(Math.max(0, student.totalFeesINR - student.feesPaidINR))}
              </Text>
              {feeTransactions
                .filter((t) => t.studentId === student.id && t.paidAmountINR > 0)
                .slice(0, 3)
                .map((txn) => (
                  <View key={txn.id} style={styles.rowBetween}>
                    <Text style={[Typography.caption, { color: colors.textMuted }]}>
                      {txn.receiptNo ?? txn.id} • {txn.feeType}
                    </Text>
                    <Text style={[Typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                      {formatINR(txn.paidAmountINR)}
                    </Text>
                  </View>
                ))}
            </DataCard>
          ) : null}
          {examResults
            .filter((r) => r.studentId === (student?.id ?? 'cstu-1') && (r.approvalStatus === 'PUBLISHED' || r.approvalStatus === 'LOCKED'))
            .map((r) => (
              <DataCard key={r.id} style={{ gap: 6 }}>
                <View style={styles.rowBetween}>
                  <Text style={[Typography.h3, { color: colors.text }]}>{r.examName}</Text>
                  <StatusBadge label={`${r.overallPercentage.toFixed(1)}% (${r.overallGrade})`} tone="success" />
                </View>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  Total {r.totalObtained}/{r.totalMax} • Result {r.overallResult} {r.rank ? `• Rank #${r.rank}` : ''}
                </Text>
              </DataCard>
            ))}
          {generatedCards.map((c) => (
            <DataCard key={c.id} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text }]}>{c.examType}</Text>
                <StatusBadge label={`${c.percentage}% (${c.grade})`} tone="success" />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                QR Hash #{c.qrHash} • Issued {c.generatedAt}
              </Text>
            </DataCard>
          ))}
          <PrimaryButton
            label="Open Official Results Ledger"
            leftIcon="Award"
            onPress={() => router.push('/(tenant)/education/results' as never)}
          />
        </View>
      )}

      {/* Outing Request Modal */}
      <FullScreenModal visible={leaveModalOpen} title="Request Hostel Outing / Leave" onClose={() => setLeaveModalOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <Text style={[Typography.caption, { color: colors.text, fontWeight: '700' }]}>Leave Type</Text>
          <View style={styles.chipRow}>
            {(['HOME_VISIT', 'MEDICAL', 'PERSONAL', 'FESTIVAL'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                onPress={() => setLeaveVal('leaveType', t)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: leaveTypeVal === t ? colors.primary : colors.surfaceSubtle,
                    borderColor: leaveTypeVal === t ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: leaveTypeVal === t ? '#FFFFFF' : colors.text }}>
                  {t.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <FormField control={leaveCtrl} name="destination" label="Destination City" placeholder="e.g. Pune, Maharashtra" />
          <View style={styles.kpiRow}>
            <View style={{ flex: 1 }}>
              <FormField control={leaveCtrl} name="fromDate" label="From Date" placeholder="YYYY-MM-DD" />
            </View>
            <View style={{ flex: 1 }}>
              <FormField control={leaveCtrl} name="toDate" label="To Date" placeholder="YYYY-MM-DD" />
            </View>
          </View>
          <FormField control={leaveCtrl} name="reason" label="Detailed Reason" placeholder="Explain purpose of outing (min 10 chars)..." multiline />
          <FormField control={leaveCtrl} name="emergencyContact" label="Parent / Emergency Phone" placeholder="+91 8000000001" keyboardType="phone-pad" />
          <PrimaryButton label="Submit to Parent & Warden" leftIcon="Send" onPress={handleLeaveSubmit(onSubmitLeave)} />
        </View>
      </FullScreenModal>

      {/* Complaint Modal */}
      <FullScreenModal visible={complaintModalOpen} title="Report Hostel Maintenance Issue" onClose={() => setComplaintModalOpen(false)}>
        <View style={{ gap: Spacing.md }}>
          <FormField control={compCtrl} name="title" label="Issue Title" placeholder="e.g. Room fan regulator sparking" />
          <FormField control={compCtrl} name="description" label="Details" placeholder="Describe the issue and room location..." multiline />
          <PrimaryButton label="Submit Complaint to Warden" leftIcon="Check" onPress={handleCompSubmit(onSubmitComplaint)} />
        </View>
      </FullScreenModal>

      {/* QR Pass Modal */}
      <FullScreenModal visible={Boolean(qrPassModal)} title="My Digital QR Gate Pass" onClose={() => setQrPassModal(null)}>
        {qrPassModal && (
          <View style={{ gap: Spacing.md }}>
            <DataCard style={{ alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.xl }}>
              <View style={[styles.qrBox, { borderColor: colors.primary, backgroundColor: `${colors.primary}10` }]}>
                <LucideIcon name="QrCode" size={104} color={colors.primary} />
              </View>
              <Text style={[{ fontFamily: Typography.mono, fontSize: 13 }, { color: colors.text, fontWeight: '700' }]}>{qrPassModal.qrData}</Text>
              <StatusBadge label={`PASS ${qrPassModal.status}`} tone="success" />
            </DataCard>
            <DataCard style={{ gap: 4 }}>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>
                Show this QR code to the Main Gate Watchman during exit and return.{'\n'}
                Destination: {qrPassModal.destination}{'\n'}
                Approved By: {qrPassModal.approvedByWarden}
              </Text>
            </DataCard>
          </View>
        )}
      </FullScreenModal>

      {/* CBT Modal */}
      <FullScreenModal
        visible={examOpen}
        title={`Timed CBT • ${formatTimer(secsLeft)}`}
        onClose={() => setExamOpen(false)}
        rightAction={<PrimaryButton label="Submit" compact onPress={handleFinishExam} />}
      >
        <View style={{ padding: 16, gap: 16 }}>
          {CBT_QUESTIONS.map((q, idx) => (
            <DataCard key={q.id} style={{ gap: 10 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>
                Q{idx + 1}. {q.prompt}
              </Text>
              {q.options.map((opt, oIdx) => {
                const selected = answers[q.id] === oIdx;
                return (
                  <TouchableOpacity
                    key={opt}
                    onPress={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                    style={[
                      styles.optBtn,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surfaceSubtle,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={[Typography.bodyMedium, { color: selected ? colors.primary : colors.text }]}>
                      {opt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </DataCard>
          ))}
        </View>
      </FullScreenModal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  kpiRow: { flexDirection: 'row', gap: 10 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  optBtn: { padding: 12, borderRadius: 10, borderWidth: 1.5 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radii.md, borderWidth: 1 },
  qrBox: { padding: Spacing.lg, borderRadius: Radii.xl, borderWidth: 2 },
});
