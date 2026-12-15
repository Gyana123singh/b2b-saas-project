import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {
  Bookmark,
  Briefcase,
  Building2,
  Home,
  Search,
  User,
} from 'lucide-react-native';
import { ScreenShell } from '@/components/navigation/ScreenShell';
import { StatusBadge } from '@/components/ui/Badges';
import { PrimaryButton, SecondaryButton } from '@/components/ui/Buttons';
import { DataCard, StatCard } from '@/components/ui/Cards';
import { SearchBar } from '@/components/ui/Inputs';
import { useAppTheme } from '@/hooks/use-app-theme';
import { useUiStore } from '@/stores/ui.store';
import { Radii, Spacing, Typography } from '@/theme/tokens';
import {
  getJobsAuthToken,
  mobileJobsApi,
  setJobsAuthToken,
} from '@/utils/jobs-api';

type JobsTab = 'HOME' | 'SEARCH' | 'SAVED' | 'APPLICATIONS' | 'PROFILE' | 'EMPLOYER';

export default function BarinaJobsMobileScreen() {
  const { colors } = useAppTheme();
  const showToast = useUiStore((s) => s.showToast);

  const [tab, setTab] = useState<JobsTab>('HOME');
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState('');
  const [city, setCity] = useState('Berhampur');
  const [jobs, setJobs] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [savedJobs, setSavedJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [seekerMe, setSeekerMe] = useState<any>(null);
  const [employerMe, setEmployerMe] = useState<any>(null);
  const [employerJobs, setEmployerJobs] = useState<any[]>([]);

  const [selectedJob, setSelectedJob] = useState<any>(null);
  const [coverNote, setCoverNote] = useState('');

  // Auth form
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');

  // Quick Employer vacancy create
  const [empTitle, setEmpTitle] = useState('');
  const [empAddress, setEmpAddress] = useState('');
  const [empDesc, setEmpDesc] = useState('');

  const loadMarketplace = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (city.trim()) params.set('city', city.trim());
      const [jobsRes, catsRes] = await Promise.all([
        mobileJobsApi.searchJobs(params.toString() ? `?${params.toString()}` : '').catch(() => ({ items: [] })),
        mobileJobsApi.getCategories().catch(() => []),
      ]);
      setJobs(jobsRes.items || []);
      setCategories(catsRes || []);

      const savedTok = await getJobsAuthToken();
      setToken(savedTok);
      if (savedTok) {
        const [me, apps, saved, ivs] = await Promise.all([
          mobileJobsApi.getSeekerMe().catch(() => null),
          mobileJobsApi.getMyApplications().catch(() => []),
          mobileJobsApi.getSavedJobs().catch(() => []),
          mobileJobsApi.getInterviews('candidate').catch(() => []),
        ]);
        setSeekerMe(me);
        setApplications(apps || []);
        setSavedJobs(saved || []);
        setInterviews(ivs || []);

        const emp = await mobileJobsApi.getEmployerMe().catch(() => null);
        setEmployerMe(emp);
        if (emp?.employer) {
          setEmployerJobs((await mobileJobsApi.getEmployerJobs().catch(() => [])) || []);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [query, city]);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  const handleAuth = async () => {
    try {
      if (authMode === 'register') {
        const res = await mobileJobsApi.registerSeeker({
          email,
          password,
          firstName,
          lastName,
          phone: phone || undefined,
          city: city || 'Berhampur',
        });
        await setJobsAuthToken(res.tokens.accessToken);
      } else {
        const res = await mobileJobsApi.login({ email, password });
        await setJobsAuthToken(res.tokens.accessToken);
      }
      showToast('Signed in to Barina Jobs', 'success');
      loadMarketplace();
    } catch (e: any) {
      showToast(e?.message || 'Authentication failed', 'error');
    }
  };

  const handleApply = async (jobId: string) => {
    if (!token) {
      setTab('PROFILE');
      showToast('Please sign in first to apply', 'info');
      return;
    }
    try {
      await mobileJobsApi.applyForJob({ jobId, coverNote: coverNote.trim() || undefined });
      showToast('Application submitted!', 'success');
      setSelectedJob(null);
      setCoverNote('');
      loadMarketplace();
    } catch (e: any) {
      showToast(e?.message || 'Could not apply', 'error');
    }
  };

  const handlePickResume = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/msword'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]) return;
      showToast(`Selected ${res.assets[0].name}`, 'info');
    } catch {
      showToast('Could not open file picker', 'error');
    }
  };

  return (
    <ScreenShell
      title="Barina Jobs"
      subtitle="Berhampur • Ganjam • Odisha"
      showBack
      showBottomNav={false}
      showContextPills={false}
    >
      {/* ROLE-AWARE TOP TABS */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 4 }}>
        <View style={styles.tabRow}>
          {[
            { key: 'HOME', label: 'Home', icon: Home },
            { key: 'SEARCH', label: 'Search', icon: Search },
            { key: 'SAVED', label: 'Saved', icon: Bookmark },
            { key: 'APPLICATIONS', label: 'Applications', icon: Briefcase },
            { key: 'PROFILE', label: 'Profile', icon: User },
            ...(employerMe?.employer ? [{ key: 'EMPLOYER', label: 'Employer', icon: Building2 }] : []),
          ].map((item) => {
            const active = tab === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setTab(item.key as JobsTab)}
                style={[
                  styles.tabPill,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <item.icon size={14} color={active ? '#fff' : colors.textSecondary} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#fff' : colors.text }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {(tab === 'HOME' || tab === 'SEARCH') && (
        <View style={{ gap: Spacing.md }}>
          <SearchBar
            value={query}
            onChangeText={setQuery}
            placeholder="Job title, skill, or company..."
          />
          <TextInput
            value={city}
            onChangeText={setCity}
            placeholder="City (e.g. Berhampur)"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          />

          {tab === 'HOME' && categories.length > 0 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.tabRow}>
                {categories.slice(0, 8).map((c) => (
                  <Pressable
                    key={c._id}
                    onPress={() => {
                      setQuery(c.name.split(' ')[0]);
                      setTab('SEARCH');
                    }}
                    style={[styles.catChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: colors.text }}>{c.name}</Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>
          )}

          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : jobs.length === 0 ? (
            <DataCard>
              <Text style={[Typography.h3, { color: colors.text }]}>No published vacancies yet</Text>
              <Text style={[Typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
                Employers can submit local jobs in Berhampur &amp; Ganjam via the Employer Portal.
              </Text>
            </DataCard>
          ) : (
            jobs.map((job) => (
              <DataCard key={job._id} style={{ gap: 8 }}>
                <View style={styles.rowBetween}>
                  <Text style={[Typography.h3, { color: colors.text, flex: 1 }]}>{job.title}</Text>
                  <StatusBadge
                    label={job.employerVerified ? 'Verified' : job.employmentType}
                    tone={job.employerVerified ? 'success' : 'info'}
                  />
                </View>
                <Text style={[Typography.caption, { color: colors.textSecondary }]}>
                  {job.companyName} • {job.location?.city}, {job.location?.district}
                </Text>
                <View style={styles.rowBetween}>
                  <SecondaryButton
                    label="Save"
                    compact
                    onPress={() =>
                      token
                        ? mobileJobsApi.saveJob(job._id).then(() => showToast('Saved', 'success'))
                        : setTab('PROFILE')
                    }
                  />
                  <PrimaryButton label="View & Apply" compact onPress={() => setSelectedJob(job)} />
                </View>
              </DataCard>
            ))
          )}
        </View>
      )}

      {tab === 'SAVED' && (
        <View style={{ gap: Spacing.sm }}>
          <Text style={[Typography.h3, { color: colors.text }]}>Saved Jobs ({savedJobs.length})</Text>
          {savedJobs.map((s) => (
            <DataCard key={s._id} style={{ gap: 6 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{s.jobId?.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>{s.jobId?.companyName}</Text>
              <PrimaryButton label="Open" compact onPress={() => setSelectedJob(s.jobId)} />
            </DataCard>
          ))}
        </View>
      )}

      {tab === 'APPLICATIONS' && (
        <View style={{ gap: Spacing.sm }}>
          <Text style={[Typography.h3, { color: colors.text }]}>Applications ({applications.length})</Text>
          {applications.map((a) => (
            <DataCard key={a._id} style={{ gap: 6 }}>
              <View style={styles.rowBetween}>
                <Text style={[Typography.h3, { color: colors.text }]}>{a.jobId?.title}</Text>
                <StatusBadge label={a.status} tone="info" />
              </View>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>{a.jobId?.companyName}</Text>
            </DataCard>
          ))}
          <Text style={[Typography.h3, { color: colors.text, marginTop: 8 }]}>Interviews (IST: {interviews.length})</Text>
          {interviews.map((iv) => (
            <DataCard key={iv._id} style={{ gap: 4 }}>
              <Text style={[Typography.h3, { color: colors.text }]}>{iv.jobId?.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>
                {iv.interviewType} • {iv.interviewDate} ({iv.startTime} {iv.timezone})
              </Text>
            </DataCard>
          ))}
        </View>
      )}

      {tab === 'PROFILE' && (
        <View style={{ gap: Spacing.md }}>
          {!token ? (
            <DataCard style={{ gap: 10 }}>
              <Text style={[Typography.h2, { color: colors.text }]}>Candidate Account</Text>
              <View style={styles.tabRow}>
                <SecondaryButton label="Sign Up" compact onPress={() => setAuthMode('register')} />
                <SecondaryButton label="Sign In" compact onPress={() => setAuthMode('login')} />
              </View>
              {authMode === 'register' && (
                <>
                  <TextInput value={firstName} onChangeText={setFirstName} placeholder="First Name" placeholderTextColor={colors.textMuted} style={[styles.input, { borderColor: colors.border, color: colors.text }]} />
                  <TextInput value={lastName} onChangeText={setLastName} placeholder="Last Name" placeholderTextColor={colors.textMuted} style={[styles.input, { borderColor: colors.border, color: colors.text }]} />
                  <TextInput value={phone} onChangeText={setPhone} placeholder="Mobile (+91)" placeholderTextColor={colors.textMuted} style={[styles.input, { borderColor: colors.border, color: colors.text }]} />
                </>
              )}
              <TextInput value={email} onChangeText={setEmail} placeholder="Email" autoCapitalize="none" placeholderTextColor={colors.textMuted} style={[styles.input, { borderColor: colors.border, color: colors.text }]} />
              <TextInput value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry placeholderTextColor={colors.textMuted} style={[styles.input, { borderColor: colors.border, color: colors.text }]} />
              <PrimaryButton label={authMode === 'register' ? 'Create Account' : 'Sign In'} onPress={handleAuth} />
            </DataCard>
          ) : (
            <DataCard style={{ gap: 10 }}>
              <Text style={[Typography.h2, { color: colors.text }]}>
                {seekerMe?.user?.firstName} {seekerMe?.user?.lastName}
              </Text>
              <StatCard label="Profile Completion" value={`${seekerMe?.stats?.profileCompletionPct ?? 15}%`} icon="Award" />
              <PrimaryButton label="Select Resume (PDF/DOC)" onPress={handlePickResume} />
              <SecondaryButton
                label="Sign Out from Jobs"
                onPress={async () => {
                  await setJobsAuthToken(null);
                  setToken(null);
                  setSeekerMe(null);
                }}
              />
            </DataCard>
          )}
        </View>
      )}

      {tab === 'EMPLOYER' && employerMe?.employer && (
        <View style={{ gap: Spacing.md }}>
          <StatCard label="Active Vacancies" value={`${employerMe.stats?.activeVacancies ?? 0}`} icon="Briefcase" />
          <DataCard style={{ gap: 10 }}>
            <Text style={[Typography.h3, { color: colors.text }]}>Quick Post Vacancy ({employerMe.employer.companyName})</Text>
            <TextInput value={empTitle} onChangeText={setEmpTitle} placeholder="Job Title" placeholderTextColor={colors.textMuted} style={[styles.input, { borderColor: colors.border, color: colors.text }]} />
            <TextInput value={empAddress} onChangeText={setEmpAddress} placeholder="Address in Berhampur" placeholderTextColor={colors.textMuted} style={[styles.input, { borderColor: colors.border, color: colors.text }]} />
            <TextInput value={empDesc} onChangeText={setEmpDesc} placeholder="Description (min 20 chars)" multiline placeholderTextColor={colors.textMuted} style={[styles.input, { borderColor: colors.border, color: colors.text }]} />
            <PrimaryButton
              label="Submit Vacancy"
              onPress={async () => {
                if (!categories[0]?._id) return;
                try {
                  await mobileJobsApi.createEmployerJob({
                    title: empTitle,
                    categoryId: categories[0]._id,
                    description: empDesc,
                    employmentType: 'FULL_TIME',
                    location: { state: 'Odisha', district: 'Ganjam', city: 'Berhampur', address: empAddress },
                    submitForApproval: true,
                  });
                  setEmpTitle('');
                  setEmpAddress('');
                  setEmpDesc('');
                  showToast('Submitted for approval!', 'success');
                  loadMarketplace();
                } catch (e: any) {
                  showToast(e?.message || 'Could not post vacancy', 'error');
                }
              }}
            />
          </DataCard>
          {employerJobs.map((j) => (
            <DataCard key={j._id}>
              <Text style={[Typography.h3, { color: colors.text }]}>{j.title}</Text>
              <Text style={[Typography.caption, { color: colors.textMuted }]}>{j.status} • Applicants: {j.applicationsCount}</Text>
            </DataCard>
          ))}
        </View>
      )}

      {/* JOB DETAIL MODAL */}
      <Modal visible={Boolean(selectedJob)} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <Text style={[Typography.h2, { color: colors.text }]}>{selectedJob?.title}</Text>
            <Text style={[Typography.caption, { color: colors.textSecondary, marginTop: 4 }]}>
              {selectedJob?.companyName} • {selectedJob?.location?.city}
            </Text>
            <ScrollView style={{ maxHeight: 220, marginVertical: 10 }}>
              <Text style={[Typography.body, { color: colors.text }]}>{selectedJob?.description}</Text>
            </ScrollView>
            <TextInput
              value={coverNote}
              onChangeText={setCoverNote}
              placeholder="Optional cover note..."
              placeholderTextColor={colors.textMuted}
              style={[styles.input, { borderColor: colors.border, color: colors.text, marginBottom: 10 }]}
            />
            <View style={styles.rowBetween}>
              <SecondaryButton label="Close" compact onPress={() => setSelectedJob(null)} />
              <PrimaryButton label="Apply Now" compact onPress={() => handleApply(selectedJob._id)} />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  tabRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  catChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radii.md, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  input: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: { borderRadius: Radii.lg, padding: 18 },
});
