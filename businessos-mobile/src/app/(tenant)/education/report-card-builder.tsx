import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { SimulatedBanner, StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, ListItem } from '@/components/ui/Cards';
import { ImagePickerField } from '@/components/ui/Inputs';
import { LucideIcon } from '@/components/ui/LucideIcon';
import { FullScreenModal, SegmentedControl } from '@/components/ui/Sheets';
import { useAppTheme } from '@/hooks/use-app-theme';
import { IReportCardTemplate, REPORT_CARD_COLOR_PRESETS } from '@/mocks/education';
import { useEducationStore } from '@/stores/education.store';
import { useUiStore } from '@/stores/ui.store';
import { Spacing, Typography } from '@/theme/tokens';

export default function ReportCardBuilderScreen() {
  const { colors } = useAppTheme();
  const templates = useEducationStore((s) => s.templates);
  const activeTemplateId = useEducationStore((s) => s.activeTemplateId);
  const assignments = useEducationStore((s) => s.assignments);
  const marksheets = useEducationStore((s) => s.marksheets);
  const generatedCards = useEducationStore((s) => s.generatedCards);

  const setActiveTemplateId = useEducationStore((s) => s.setActiveTemplateId);
  const updateTemplate = useEducationStore((s) => s.updateTemplate);
  const cloneTemplate = useEducationStore((s) => s.cloneTemplate);
  const assignTemplateToClass = useEducationStore((s) => s.assignTemplateToClass);
  const updateSubjectMark = useEducationStore((s) => s.updateSubjectMark);
  const updateMarksheetRemarks = useEducationStore((s) => s.updateMarksheetRemarks);
  const generateReportCards = useEducationStore((s) => s.generateReportCards);
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState<'TEMPLATES' | 'MARKS' | 'DESIGN' | 'PUBLISH'>('TEMPLATES');
  const [selectedStudentId, setSelectedStudentId] = useState(marksheets[0]?.studentId ?? '');
  const [previewOpen, setPreviewOpen] = useState(false);

  const activeTpl = useMemo(
    () => templates.find((t) => t.id === activeTemplateId) ?? templates[0],
    [templates, activeTemplateId],
  );

  const activeStudent = useMemo(
    () => marksheets.find((m) => m.studentId === selectedStudentId) ?? marksheets[0],
    [marksheets, selectedStudentId],
  );

  const computedSummary = useMemo(() => {
    if (!activeStudent) return { obtained: 0, max: 0, pct: 0, grade: 'A+', remarks: 'Excellent' };
    const obtained = activeStudent.subjects.reduce((acc, s) => acc + s.theory + s.practical + s.internal, 0);
    const max = activeStudent.subjects.reduce((acc, s) => acc + s.maxMarks, 0);
    const pct = max > 0 ? Number(((obtained / max) * 100).toFixed(1)) : 0;
    const scale =
      activeTpl.gradingScale.find((g) => pct >= g.minPct && pct <= g.maxPct) ?? activeTpl.gradingScale[0];
    return { obtained, max, pct, grade: scale.grade, remarks: scale.remarks };
  }, [activeStudent, activeTpl]);

  const applyColorPreset = (preset: (typeof REPORT_CARD_COLOR_PRESETS)[number]) => {
    updateTemplate(activeTpl.id, (tpl) => ({
      ...tpl,
      theme: {
        ...tpl.theme,
        primaryColor: preset.primary,
        secondaryColor: preset.secondary,
        accentColor: preset.accent,
        tableHeaderBg: preset.headerBg,
        borderColor: preset.border,
        cardBg: preset.cardBg,
        borderStyle: preset.borderStyle,
      },
    }));
    showToast('Theme Preset Applied', preset.name, 'success');
  };

  const renderBorderWidth = (style: IReportCardTemplate['theme']['borderStyle']) => {
    if (style === 'NONE') return 0;
    if (style === 'DOUBLE' || style === 'ORNATE') return 3;
    return 1.5;
  };

  return (
    <ScreenShell
      title="Report Card Builder"
      subtitle={`Active: ${activeTpl.name} (v${activeTpl.version})`}
      showBack
      rightSlot={
        <PrimaryButton
          label="Preview"
          leftIcon="Eye"
          compact
          onPress={() => setPreviewOpen(true)}
        />
      }
    >
      <SimulatedBanner text="Mobile WYSIWYG Marksheet Builder — Simulated Local PDF & Archive Engine" />

      <SegmentedControl
        options={[
          { key: 'TEMPLATES', label: 'Templates' },
          { key: 'MARKS', label: 'Marks' },
          { key: 'DESIGN', label: 'Design' },
          { key: 'PUBLISH', label: 'Publish' },
        ]}
        value={tab}
        onChange={(v) => setTab(v as 'TEMPLATES' | 'MARKS' | 'DESIGN' | 'PUBLISH')}
      />

      {tab === 'TEMPLATES' && (
        <View style={{ gap: Spacing.md }}>
          <Text style={[Typography.h3, { color: colors.text }]}>Template Library ({templates.length})</Text>
          {templates.map((tpl) => {
            const isSelected = tpl.id === activeTpl.id;
            return (
              <DataCard
                key={tpl.id}
                onPress={() => {
                  setActiveTemplateId(tpl.id);
                  showToast('Template Loaded', tpl.name, 'info');
                }}
                style={[
                  { gap: Spacing.xs },
                  isSelected ? { borderColor: tpl.theme.primaryColor, borderWidth: 2 } : undefined,
                ]}
              >
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[Typography.h3, { color: colors.text }]}>{tpl.name}</Text>
                    <Text style={[Typography.caption, { color: colors.textMuted }]}>
                      {tpl.category} • {tpl.pageSize} {tpl.orientation} • v{tpl.version}
                    </Text>
                  </View>
                  <StatusBadge label={isSelected ? 'ACTIVE' : 'SELECT'} tone={isSelected ? 'success' : 'neutral'} />
                </View>
                <Text style={[Typography.body, { color: colors.textSecondary }]}>{tpl.description}</Text>
                <View style={styles.btnRow}>
                  <SecondaryButton
                    label="Clone Template"
                    leftIcon="GitBranch"
                    compact
                    onPress={() => {
                      cloneTemplate(tpl.id);
                      showToast('Template Cloned', `Created editable copy of ${tpl.name}.`, 'success');
                    }}
                  />
                  <SecondaryButton
                    label="WYSIWYG"
                    leftIcon="Eye"
                    compact
                    onPress={() => {
                      setActiveTemplateId(tpl.id);
                      setPreviewOpen(true);
                    }}
                  />
                </View>
              </DataCard>
            );
          })}

          <Text style={[Typography.h3, { color: colors.text }]}>Class Assignments</Text>
          {assignments.map((asg) => {
            const bound = templates.find((t) => t.id === asg.templateId) ?? templates[0];
            return (
              <DataCard key={asg.id} style={{ gap: Spacing.xs }}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[Typography.bodyMedium, { color: colors.text }]}>{asg.className}</Text>
                    <Text style={[Typography.caption, { color: colors.textMuted }]}>
                      {asg.examType} • Template: {bound.name}
                    </Text>
                  </View>
                  <SecondaryButton
                    label="Bind Active"
                    compact
                    onPress={() => {
                      assignTemplateToClass(asg.id, activeTpl.id);
                      showToast('Assigned', `${asg.className} bound to ${activeTpl.name}.`, 'success');
                    }}
                  />
                </View>
              </DataCard>
            );
          })}
        </View>
      )}

      {tab === 'MARKS' && activeStudent && (
        <View style={{ gap: Spacing.md }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {marksheets.map((m) => {
              const active = m.studentId === activeStudent.studentId;
              return (
                <TouchableOpacity
                  key={m.studentId}
                  onPress={() => setSelectedStudentId(m.studentId)}
                  style={[
                    styles.studentChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceSubtle,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text style={[Typography.caption, { color: active ? '#FFFFFF' : colors.text, fontWeight: '700' }]}>
                    {m.studentName} ({m.rollNo})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <DataCard style={{ borderLeftWidth: 4, borderLeftColor: activeTpl.theme.primaryColor, gap: 6 }}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[Typography.h3, { color: colors.text }]}>{activeStudent.studentName}</Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {activeStudent.className} • Attendance {activeStudent.attendanceDays.attended}/{activeStudent.attendanceDays.working}
                </Text>
              </View>
              <StatusBadge label={`${computedSummary.pct}% • ${computedSummary.grade}`} tone="success" />
            </View>
            <Text style={[Typography.caption, { color: colors.textSecondary }]}>
              Live Total: {computedSummary.obtained} / {computedSummary.max} ({computedSummary.remarks})
            </Text>
          </DataCard>

          {activeStudent.subjects.map((sub) => {
            const subTotal = sub.theory + sub.practical + sub.internal;
            return (
              <DataCard key={sub.code} style={{ gap: Spacing.sm }}>
                <View style={styles.rowBetween}>
                  <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                    {sub.subjectName} ({sub.code})
                  </Text>
                  <StatusBadge label={`${subTotal}/${sub.maxMarks}`} tone="info" showIcon={false} />
                </View>

                <View style={styles.marksRow}>
                  {(['theory', 'practical', 'internal'] as const).map((field) => (
                    <View key={field} style={{ flex: 1, gap: 4 }}>
                      <Text style={[Typography.micro, { color: colors.textMuted }]}>{field.toUpperCase()}</Text>
                      <TextInput
                        value={String(sub[field])}
                        onChangeText={(txt) => {
                          const num = Number(txt.replace(/[^0-9]/g, '')) || 0;
                          updateSubjectMark(activeStudent.studentId, sub.code, field, Math.min(sub.maxMarks, num));
                        }}
                        keyboardType="numeric"
                        style={[
                          styles.markInput,
                          { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceSubtle },
                        ]}
                      />
                    </View>
                  ))}
                </View>
              </DataCard>
            );
          })}

          <DataCard style={{ gap: Spacing.xs }}>
            <Text style={[Typography.bodyMedium, { color: colors.text }]}>Class Teacher Remarks</Text>
            <TextInput
              value={activeStudent.teacherRemarks}
              onChangeText={(txt) => updateMarksheetRemarks(activeStudent.studentId, txt)}
              multiline
              style={[
                styles.remarksInput,
                { borderColor: colors.border, color: colors.text, backgroundColor: colors.surfaceSubtle },
              ]}
            />
          </DataCard>
        </View>
      )}

      {tab === 'DESIGN' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>9 Curated Academic Color Presets</Text>
            <View style={styles.presetGrid}>
              {REPORT_CARD_COLOR_PRESETS.map((preset) => {
                const active = activeTpl.theme.primaryColor === preset.primary && activeTpl.theme.borderStyle === preset.borderStyle;
                return (
                  <TouchableOpacity
                    key={preset.id}
                    onPress={() => applyColorPreset(preset)}
                    style={[
                      styles.presetTile,
                      {
                        borderColor: active ? preset.primary : colors.border,
                        backgroundColor: colors.surfaceSubtle,
                      },
                    ]}
                  >
                    <View style={[styles.swatchDot, { backgroundColor: preset.primary }]} />
                    <Text style={[Typography.caption, { color: colors.text, flex: 1 }]} numberOfLines={1}>
                      {preset.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </DataCard>

          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Paper, Orientation, Font & Border</Text>
            <SegmentedControl
              options={[
                { key: 'A4', label: 'A4' },
                { key: 'LETTER', label: 'US Letter' },
                { key: 'LEGAL', label: 'Legal' },
              ]}
              value={activeTpl.pageSize}
              onChange={(v) =>
                updateTemplate(activeTpl.id, (t) => ({ ...t, pageSize: v as 'A4' | 'LETTER' | 'LEGAL' }))
              }
            />
            <SegmentedControl
              options={[
                { key: 'PORTRAIT', label: 'Portrait' },
                { key: 'LANDSCAPE', label: 'Landscape' },
              ]}
              value={activeTpl.orientation}
              onChange={(v) =>
                updateTemplate(activeTpl.id, (t) => ({ ...t, orientation: v as 'PORTRAIT' | 'LANDSCAPE' }))
              }
            />
            <SegmentedControl
              options={[
                { key: 'System', label: 'Sans' },
                { key: 'Serif', label: 'Serif' },
                { key: 'Monospace', label: 'Mono' },
              ]}
              value={activeTpl.theme.fontFamily}
              onChange={(v) =>
                updateTemplate(activeTpl.id, (t) => ({
                  ...t,
                  theme: { ...t.theme, fontFamily: v as 'System' | 'Serif' | 'Monospace' },
                }))
              }
            />
            <View style={styles.presetGrid}>
              {(['SOLID', 'DOUBLE', 'MINIMAL', 'ORNATE', 'NONE'] as const).map((bs) => {
                const picked = activeTpl.theme.borderStyle === bs;
                return (
                  <TouchableOpacity
                    key={bs}
                    onPress={() =>
                      updateTemplate(activeTpl.id, (t) => ({ ...t, theme: { ...t.theme, borderStyle: bs } }))
                    }
                    style={[
                      styles.borderChip,
                      {
                        backgroundColor: picked ? colors.primary : colors.surfaceSubtle,
                        borderColor: picked ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={[Typography.caption, { color: picked ? '#FFFFFF' : colors.text }]}>{bs}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </DataCard>

          <DataCard style={{ gap: Spacing.md }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Institution Branding & Signatures</Text>
            <ImagePickerField
              label="Institution Crest / Logo"
              uri={activeTpl.theme.logoUri}
              onPick={(uri) => updateTemplate(activeTpl.id, (t) => ({ ...t, theme: { ...t.theme, logoUri: uri } }))}
              onClear={() => updateTemplate(activeTpl.id, (t) => ({ ...t, theme: { ...t.theme, logoUri: undefined } }))}
            />
            <ImagePickerField
              label="Class Teacher Signature"
              uri={activeTpl.theme.teacherSignatureUri}
              onPick={(uri) =>
                updateTemplate(activeTpl.id, (t) => ({ ...t, theme: { ...t.theme, teacherSignatureUri: uri } }))
              }
              onClear={() =>
                updateTemplate(activeTpl.id, (t) => ({ ...t, theme: { ...t.theme, teacherSignatureUri: undefined } }))
              }
            />
            <ImagePickerField
              label="Principal Signature & Seal"
              uri={activeTpl.theme.principalSignatureUri}
              onPick={(uri) =>
                updateTemplate(activeTpl.id, (t) => ({ ...t, theme: { ...t.theme, principalSignatureUri: uri } }))
              }
              onClear={() =>
                updateTemplate(activeTpl.id, (t) => ({ ...t, theme: { ...t.theme, principalSignatureUri: undefined } }))
              }
            />
            <View style={styles.rowBetween}>
              <Text style={[Typography.bodyMedium, { color: colors.text }]}>Background Watermark</Text>
              <Switch
                value={activeTpl.theme.showWatermark}
                onValueChange={(val) =>
                  updateTemplate(activeTpl.id, (t) => ({ ...t, theme: { ...t.theme, showWatermark: val } }))
                }
                trackColor={{ false: colors.border, true: colors.primary }}
              />
            </View>
          </DataCard>

          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Sections Visibility</Text>
            {activeTpl.sections.map((sec) => (
              <View key={sec.id} style={[styles.rowBetween, { paddingVertical: 4 }]}>
                <Text style={[Typography.body, { color: colors.textSecondary, flex: 1 }]}>{sec.title}</Text>
                <Switch
                  value={sec.isVisible}
                  onValueChange={(next) =>
                    updateTemplate(activeTpl.id, (t) => ({
                      ...t,
                      sections: t.sections.map((s) => (s.id === sec.id ? { ...s, isVisible: next } : s)),
                    }))
                  }
                  trackColor={{ false: colors.border, true: colors.primary }}
                />
              </View>
            ))}
          </DataCard>
        </View>
      )}

      {tab === 'PUBLISH' && (
        <View style={{ gap: Spacing.md }}>
          <DataCard style={{ gap: Spacing.sm }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Batch Generation & Verification</Text>
            <Text style={[Typography.body, { color: colors.textSecondary }]}>
              Generates signed QR-hashed report card snapshots for {marksheets.length} students using {activeTpl.name}.
            </Text>
            <PrimaryButton
              label={`Generate All (${marksheets.length} Students)`}
              leftIcon="Sparkles"
              onPress={() => {
                const count = generateReportCards('ALL', 'Term 2 Mid-Term Examination');
                showToast('Batch Generated', `Published ${count} QR-verified report cards.`, 'success');
              }}
            />
          </DataCard>

          <Text style={[Typography.h3, { color: colors.text }]}>Grading Scale Mapping</Text>
          <DataCard style={{ gap: 6 }}>
            {activeTpl.gradingScale.map((g) => (
              <View key={g.grade} style={styles.rowBetween}>
                <Text style={[Typography.bodyMedium, { color: colors.text }]}>
                  {g.grade} ({g.minPct}% – {g.maxPct}%)
                </Text>
                <Text style={[Typography.caption, { color: colors.textMuted }]}>
                  {g.gradePoint.toFixed(1)} GP • {g.remarks}
                </Text>
              </View>
            ))}
          </DataCard>

          <Text style={[Typography.h3, { color: colors.text }]}>
            Generated Archive ({generatedCards.length})
          </Text>
          {generatedCards.map((card) => (
            <ListItem
              key={card.id}
              title={card.studentName}
              subtitle={`${card.className} • ${card.examType} • QR #${card.qrHash}`}
              meta={`${card.templateName} • ${card.generatedAt}`}
              badge={`${card.percentage}% (${card.grade})`}
              badgeTone="success"
              onPress={() => {
                setSelectedStudentId(card.studentId);
                setPreviewOpen(true);
              }}
            />
          ))}
        </View>
      )}

      {/* Full-Screen Interactive WYSIWYG Report Card Preview */}
      <FullScreenModal
        visible={previewOpen}
        title="WYSIWYG Report Card Preview"
        onClose={() => setPreviewOpen(false)}
        rightAction={
          <SecondaryButton
            label="Export PDF"
            leftIcon="Printer"
            compact
            onPress={() =>
              showToast('PDF Print Preview Ready', `Simulated export of ${activeStudent?.studentName} card.`, 'success')
            }
          />
        }
      >
        {activeStudent ? (
          <ScrollView contentContainerStyle={{ padding: 16 }}>
            <View
              style={[
                styles.sheetPreview,
                {
                  backgroundColor: activeTpl.theme.cardBg,
                  borderColor: activeTpl.theme.borderColor,
                  borderWidth: renderBorderWidth(activeTpl.theme.borderStyle),
                },
              ]}
            >
              {/* Banner Header */}
              <View style={[styles.previewBanner, { backgroundColor: activeTpl.theme.tableHeaderBg }]}>
                {activeTpl.theme.logoUri ? (
                  <Image source={{ uri: activeTpl.theme.logoUri }} style={styles.logoThumb} contentFit="cover" />
                ) : (
                  <View style={styles.crestBox}>
                    <LucideIcon name="GraduationCap" size={24} color="#FFFFFF" />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.schoolTitle}>BEACON ACADEMY & INSTITUTE</Text>
                  <Text style={styles.reportSubtitle}>
                    OFFICIAL ACADEMIC TRANSCRIPT • {activeTpl.pageSize} {activeTpl.orientation}
                  </Text>
                </View>
              </View>

              {/* Student Particulars */}
              <View style={[styles.infoBox, { backgroundColor: activeTpl.theme.accentColor }]}>
                <Text style={[Typography.bodyMedium, { color: '#0F172A' }]}>
                  {activeStudent.studentName} ({activeStudent.rollNo})
                </Text>
                <Text style={[Typography.caption, { color: '#334155' }]}>
                  Class: {activeStudent.className} • Attendance: {activeStudent.attendanceDays.attended}/
                  {activeStudent.attendanceDays.working} days
                </Text>
              </View>

              {/* Marks Table */}
              <View style={[styles.tableWrap, { borderColor: activeTpl.theme.borderColor }]}>
                <View style={[styles.tableHead, { backgroundColor: activeTpl.theme.tableHeaderBg }]}>
                  <Text style={[styles.th, { flex: 2 }]}>Subject</Text>
                  <Text style={styles.th}>Th</Text>
                  <Text style={styles.th}>Pr</Text>
                  <Text style={styles.th}>Tot</Text>
                </View>
                {activeStudent.subjects.map((sub) => {
                  const tot = sub.theory + sub.practical + sub.internal;
                  return (
                    <View key={sub.code} style={[styles.tableRow, { borderTopColor: '#E2E8F0' }]}>
                      <Text style={[styles.td, { flex: 2 }]} numberOfLines={1}>
                        {sub.subjectName}
                      </Text>
                      <Text style={styles.td}>{sub.theory}</Text>
                      <Text style={styles.td}>{sub.practical + sub.internal}</Text>
                      <Text style={[styles.td, { fontWeight: '700' }]}>
                        {tot}/{sub.maxMarks}
                      </Text>
                    </View>
                  );
                })}
              </View>

              {/* Summary + QR Verification */}
              <View style={styles.summaryStrip}>
                <View>
                  <Text style={{ fontSize: 12, color: '#475569', fontWeight: '700' }}>OVERALL RESULT</Text>
                  <Text style={{ fontSize: 20, color: activeTpl.theme.primaryColor, fontWeight: '800' }}>
                    {computedSummary.pct}% • Grade {computedSummary.grade}
                  </Text>
                  <Text style={{ fontSize: 11, color: '#64748B' }}>{activeStudent.teacherRemarks}</Text>
                </View>
                <View style={styles.qrBox}>
                  <LucideIcon name="QrCode" size={32} color={activeTpl.theme.primaryColor} />
                  <Text style={{ fontSize: 9, color: '#475569', fontWeight: '700' }}>VERIFIED</Text>
                </View>
              </View>

              {/* Signatures */}
              <View style={styles.sigRow}>
                <View style={styles.sigCol}>
                  {activeTpl.theme.teacherSignatureUri ? (
                    <Image source={{ uri: activeTpl.theme.teacherSignatureUri }} style={styles.sigImg} contentFit="contain" />
                  ) : null}
                  <View style={styles.sigLine} />
                  <Text style={styles.sigLabel}>Class Teacher</Text>
                </View>
                <View style={styles.sigCol}>
                  {activeTpl.theme.principalSignatureUri ? (
                    <Image source={{ uri: activeTpl.theme.principalSignatureUri }} style={styles.sigImg} contentFit="contain" />
                  ) : null}
                  <View style={styles.sigLine} />
                  <Text style={styles.sigLabel}>Principal Seal</Text>
                </View>
              </View>
            </View>
          </ScrollView>
        ) : null}
      </FullScreenModal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  studentChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  marksRow: { flexDirection: 'row', gap: 8 },
  markInput: { minHeight: 42, borderRadius: 10, borderWidth: 1, textAlign: 'center', fontWeight: '700', fontSize: 15 },
  remarksInput: { minHeight: 74, borderRadius: 10, borderWidth: 1, padding: 10, textAlignVertical: 'top', fontSize: 13 },
  presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetTile: { width: '48%', flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, borderWidth: 1 },
  swatchDot: { width: 16, height: 16, borderRadius: 8 },
  borderChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  sheetPreview: { borderRadius: 14, overflow: 'hidden', paddingBottom: 18 },
  previewBanner: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 },
  crestBox: { width: 44, height: 44, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  logoThumb: { width: 44, height: 44, borderRadius: 10 },
  schoolTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  reportSubtitle: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600', marginTop: 2 },
  infoBox: { margin: 14, padding: 12, borderRadius: 10, gap: 2 },
  tableWrap: { marginHorizontal: 14, borderWidth: 1, borderRadius: 10, overflow: 'hidden' },
  tableHead: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 10 },
  th: { flex: 1, color: '#FFFFFF', fontSize: 11, fontWeight: '700', textAlign: 'center' },
  tableRow: { flexDirection: 'row', paddingVertical: 8, paddingHorizontal: 10, borderTopWidth: 1, backgroundColor: '#FFFFFF' },
  td: { flex: 1, color: '#0F172A', fontSize: 12, textAlign: 'center' },
  summaryStrip: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, gap: 12 },
  qrBox: { alignItems: 'center', padding: 8, borderRadius: 10, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  sigRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, marginTop: 12, gap: 24 },
  sigCol: { flex: 1, alignItems: 'center' },
  sigImg: { width: 80, height: 32, marginBottom: 4 },
  sigLine: { width: '100%', height: 1, backgroundColor: '#94A3B8', marginBottom: 4 },
  sigLabel: { fontSize: 11, color: '#475569', fontWeight: '600' },
});
