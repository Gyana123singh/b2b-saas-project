import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { FileUploadField, FormField } from '@/components/ui/Inputs';
import { FullScreenModal, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IAdmissionApp } from '@/mocks/education';
import { CampusAdmissionSchema } from '@/schemas/campus';
import { useAuthStore } from '@/stores/auth.store';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { IndustryType } from '@/types/domain';
import { Spacing, Typography } from '@/theme/tokens';

type AdmissionWizardForm = z.infer<typeof CampusAdmissionSchema>;

const ADMISSION_STEPS = [
  '1. Basic Student Info',
  '2. Contact & Address',
  '3. Parent & Guardian',
  '4. Previous Academics',
  '5. +2 Course & Stream',
  '6. Residential & Medical',
  '7. Document Upload',
  '8. Declaration & Submit',
];

export default function EducationAdmissionsScreen() {
  const { colors } = useAppTheme();
  const activeIndustry = useAuthStore((s) => s.activeIndustry);
  const admissions = useEducationStore((s) => s.admissions);
  const updateAdmissionStatus = useEducationStore((s) => s.updateAdmissionStatus);
  const showToast = useUiStore((s) => s.showToast);

  const isCollege = activeIndustry === IndustryType.RESIDENTIAL_COLLEGE;
  const [filter, setFilter] = useState<'ALL' | IAdmissionApp['status']>('ALL');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [docName, setDocName] = useState<string | undefined>(undefined);
  const [declared, setDeclared] = useState(false);

  const { control, handleSubmit, watch, setValue, reset } = useForm<AdmissionWizardForm>({
    resolver: zodResolver(CampusAdmissionSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      dateOfBirth: '2010-05-14',
      gender: 'MALE',
      bloodGroup: 'O+',
      stream: 'SCIENCE',
      parentName: '',
      parentPhone: '',
      parentEmail: '',
      address: '',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      isHosteller: true,
    },
  });

  const isHosteller = watch('isHosteller');
  const candidateName = watch('name');
  const stream = watch('stream');

  const filtered = useMemo(
    () => (filter === 'ALL' ? admissions : admissions.filter((a) => a.status === filter)),
    [admissions, filter],
  );

  const onSubmitWizard = handleSubmit((vals) => {
    if (!declared) {
      showToast('Declaration Required', 'Confirm Student & Parent declaration in Step 8.', 'warning');
      return;
    }
    const appNo = `APP-2026-${Math.floor(1000 + Math.random() * 8999)}`;
    setWizardOpen(false);
    setStep(0);
    setDeclared(false);
    reset();
    showToast(
      `Application ${appNo} Submitted`,
      `${vals.name} (${vals.stream}) queued for Document Verification & Eligibility Check.`,
      'success',
    );
  });

  return (
    <ScreenShell
      title={isCollege ? 'College Admissions ERP' : 'Admissions Pipeline'}
      subtitle={isCollege ? '+2 Sessions, 8-Step Application & Document Verification' : 'Applications, Entrance Scores & Enrollment'}
      showBack
    >
      <SimulatedBanner text="8-Step Configurable Admission → Doc Verification → Payment → Final ID" />

      {isCollege && (
        <View style={styles.btnRow}>
          <View style={{ flex: 1 }}>
            <StatCard label="Science Seats" value="112/180" trend="Cutoff 75%" trendTone="success" icon="GraduationCap" />
          </View>
          <View style={{ flex: 1 }}>
            <StatCard label="Hostel Quota" value="212/350" trend="Residential" trendTone="info" icon="BedDouble" />
          </View>
        </View>
      )}

      <PrimaryButton label="Launch 8-Step Student Application" leftIcon="UserPlus" onPress={() => setWizardOpen(true)} />

      <SegmentedControl
        options={[
          { key: 'ALL', label: 'All' },
          { key: 'APPLIED', label: 'Submitted' },
          { key: 'INTERVIEW', label: 'Review' },
          { key: 'APPROVED', label: 'Approved' },
        ]}
        value={filter}
        onChange={(v) => setFilter(v as 'ALL' | IAdmissionApp['status'])}
      />

      {filtered.map((app) => (
        <DataCard key={app.id} style={{ gap: Spacing.sm }}>
          <View style={styles.rowBetween}>
            <View style={{ flex: 1 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{app.candidateName}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {app.program} • Applied {app.appliedDate}
              </Text>
            </View>
            <StatusBadge
              label={app.status}
              tone={
                app.status === 'ENROLLED' || app.status === 'APPROVED'
                  ? 'success'
                  : app.status === 'DECLINED'
                    ? 'danger'
                    : 'warning'
              }
            />
          </View>
          <Text style={[Typography.body, { color: colors.textSecondary }]}>
            Entrance Score: {app.entranceScore}/100 • Guardian {app.guardianPhone}
          </Text>
          {app.status !== 'ENROLLED' && app.status !== 'DECLINED' ? (
            <View style={styles.btnRow}>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label={app.status === 'APPROVED' ? 'Confirm & Issue Student ID' : 'Approve & Send Offer'}
                  compact
                  leftIcon="Check"
                  onPress={() => {
                    const next = app.status === 'APPROVED' ? 'ENROLLED' : 'APPROVED';
                    updateAdmissionStatus(app.id, next);
                    showToast(
                      next === 'ENROLLED' ? 'Admission Confirmed' : 'Offer Sent',
                      next === 'ENROLLED'
                        ? `${app.candidateName} assigned ADM-2026 ID & hostel bed.`
                        : `${app.candidateName} marked ${next}.`,
                      'success',
                    );
                  }}
                />
              </View>
              <SecondaryButton
                label="Decline"
                compact
                onPress={() => {
                  updateAdmissionStatus(app.id, 'DECLINED');
                  showToast('Application Declined', app.candidateName, 'warning');
                }}
              />
            </View>
          ) : null}
        </DataCard>
      ))}

      <FullScreenModal
        visible={wizardOpen}
        title={`Admission • ${ADMISSION_STEPS[step]}`}
        onClose={() => setWizardOpen(false)}
      >
        <View style={{ gap: Spacing.md }}>
          <StatusBadge label={`STEP ${step + 1} OF ${ADMISSION_STEPS.length}`} tone="info" />

          {step === 0 && (
            <>
              <FormField control={control} name="name" label="Student Full Name" placeholder="e.g. Rohan Deshmukh" />
              <FormField control={control} name="dateOfBirth" label="Date of Birth" placeholder="YYYY-MM-DD" />
              <FormField control={control} name="bloodGroup" label="Blood Group" placeholder="O+" />
            </>
          )}

          {step === 1 && (
            <>
              <FormField control={control} name="email" label="Student Email" placeholder="rohan@student.in" keyboardType="email-address" />
              <FormField control={control} name="phone" label="Primary Mobile" placeholder="+91 9876543210" keyboardType="phone-pad" />
              <FormField control={control} name="address" label="Current & Permanent Address" placeholder="Street, District, Block" />
              <View style={styles.btnRow}>
                <View style={{ flex: 1 }}>
                  <FormField control={control} name="city" label="District / City" placeholder="Pune" />
                </View>
                <View style={{ flex: 1 }}>
                  <FormField control={control} name="pincode" label="PIN Code" placeholder="411001" keyboardType="numeric" />
                </View>
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <FormField control={control} name="parentName" label="Primary Parent / Guardian Name" placeholder="e.g. Rajesh Deshmukh" />
              <FormField control={control} name="parentPhone" label="Guardian Mobile (WhatsApp / SMS)" placeholder="+91 9876543211" keyboardType="phone-pad" />
              <FormField control={control} name="parentEmail" label="Guardian Email" placeholder="parent@mail.in" keyboardType="email-address" />
            </>
          )}

          {step === 3 && (
            <DataCard style={{ gap: 6 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>Previous Class 10 Academic Record</Text>
              <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                Board: CBSE / CHSE / ICSE • Passing Year: 2026 • Result: PASS (88.4%)
              </Text>
              <FormField control={control} name="state" label="Board / State" placeholder="CBSE — Maharashtra" />
            </DataCard>
          )}

          {step === 4 && (
            <>
              <Text style={[Typography.caption, { color: colors.textSecondary, fontWeight: '700' }]}>Select +2 Stream (Configurable)</Text>
              <View style={styles.btnRow}>
                {(['SCIENCE', 'COMMERCE', 'ARTS'] as const).map((s) => (
                  <PrimaryButton
                    key={s}
                    label={s}
                    compact
                    variant={stream === s ? 'primary' : 'success'}
                    style={{ flex: 1, opacity: stream === s ? 1 : 0.65 }}
                    onPress={() => setValue('stream', s)}
                  />
                ))}
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                Core + Optional Subjects dynamically loaded from Session Form Configuration.
              </Text>
            </>
          )}

          {step === 5 && (
            <>
              <SecondaryButton
                label={`Mode: ${isHosteller ? 'RESIDENTIAL HOSTELLER' : 'DAY SCHOLAR'}`}
                leftIcon="BedDouble"
                onPress={() => setValue('isHosteller', !isHosteller)}
              />
              <DataCard style={{ gap: 4 }}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>Safety & Medical Declaration</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  Medical conditions & allergies are visible only to authorized Hostel Warden & Infirmary staff.
                </Text>
              </DataCard>
            </>
          )}

          {step === 6 && (
            <FileUploadField
              label="Upload Marksheet / TC / Address Proof (PDF/JPG/PNG)"
              fileName={docName}
              onPick={(f) => setDocName(f.name)}
            />
          )}

          {step === 7 && (
            <DataCard style={{ gap: 8 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>Declaration & Final Submission</Text>
              <Text style={[Typography.body, { color: colors.textSecondary }]}>
                Candidate: {candidateName || 'Not entered'}{'\n'}
                +2 Stream: {stream} • {isHosteller ? 'Hosteller (₹74,500 incl. Hostel)' : 'Day Scholar'}{'\n'}
                Submission creates a unique Application No. Final Admission No is generated only after confirmation.
              </Text>
              <SecondaryButton
                label={declared ? 'Digital Declarations Confirmed ✓' : 'Tap to Accept Student & Parent Declarations'}
                leftIcon="CheckCircle2"
                onPress={() => setDeclared(true)}
              />
            </DataCard>
          )}

          <View style={styles.btnRow}>
            {step > 0 && (
              <View style={{ flex: 1 }}>
                <SecondaryButton label="Back" compact onPress={() => setStep((s) => s - 1)} />
              </View>
            )}
            <View style={{ flex: 1 }}>
              {step < ADMISSION_STEPS.length - 1 ? (
                <PrimaryButton label="Next Step" compact onPress={() => setStep((s) => s + 1)} />
              ) : (
                <PrimaryButton label="Submit Final Application" leftIcon="Check" compact onPress={onSubmitWizard} />
              )}
            </View>
          </View>
        </View>
      </FullScreenModal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  btnRow: { flexDirection: 'row', gap: 8 },
});
