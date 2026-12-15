import {
  ApplicationStatus,
  EmployerVerificationStatus,
  JobEmploymentType,
  JobLanguageCode,
  JobListingStatus,
  SalaryVisibility,
} from '@businessos/shared';

export const JOBS_LOCALE_LABELS: Record<
  JobLanguageCode,
  {
    brandTag: string;
    heroTitle: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    locationPlaceholder: string;
    searchBtn: string;
    urgentTab: string;
    walkInTab: string;
    internshipTab: string;
    remoteTab: string;
    browseCategories: string;
    featuredJobs: string;
    latestJobs: string;
    applyNow: string;
    saveJob: string;
    savedLabel: string;
    verifiedEmployer: string;
    emptyJobsTitle: string;
    emptyJobsDesc: string;
    postAJob: string;
    candidatePortal: string;
  }
> = {
  en: {
    brandTag: 'Barina Jobs • Berhampur & Ganjam, Odisha',
    heroTitle: 'Find Genuine Local & Professional Jobs Across Odisha',
    heroSubtitle:
      'Verified employers, transparent pay, walk-in drives, and direct hiring starting from Berhampur & Ganjam.',
    searchPlaceholder: 'Job title, skill, or company (e.g. Accountant, Driver, Developer)',
    locationPlaceholder: 'City / Locality (e.g. Berhampur, Gopalpur)',
    searchBtn: 'Search Jobs',
    urgentTab: 'Urgent Hiring',
    walkInTab: 'Walk-In Interviews',
    internshipTab: 'Internships',
    remoteTab: 'Work From Home',
    browseCategories: 'Browse Job Categories',
    featuredJobs: 'Featured Openings',
    latestJobs: 'Published Local & Regional Vacancies',
    applyNow: 'Apply Now',
    saveJob: 'Save',
    savedLabel: 'Saved',
    verifiedEmployer: 'Verified Employer',
    emptyJobsTitle: 'No published vacancies match your filters yet',
    emptyJobsDesc:
      'Employers in Berhampur and Ganjam can post new openings from the Employer Portal once approved by moderation.',
    postAJob: 'For Employers',
    candidatePortal: 'Job Seeker Portal',
  },
  or: {
    brandTag: 'ବାରିଣା ଜବ୍ସ୍ • ବ୍ରହ୍ମପୁର ଓ ଗଞ୍ଜାମ, ଓଡ଼ିଶା',
    heroTitle: 'ଓଡ଼ିଶାରେ ବିଶ୍ୱସ୍ତ ସ୍ଥାନୀୟ ଓ ବୃତ୍ତିଗତ ଚାକିରି ଖୋଜନ୍ତୁ',
    heroSubtitle:
      'ଯାଞ୍ଚିତ ନିଯୁକ୍ତିଦାତା, ସ୍ୱଚ୍ଛ ଦରମା, ୱାକ୍-ଇନ୍ ସାକ୍ଷାତକାର ଏବଂ ବ୍ରହ୍ମପୁର-ଗଞ୍ଜାମରୁ ସିଧାସଳଖ ନିଯୁକ୍ତି।',
    searchPlaceholder: 'ପଦବୀ, ଦକ୍ଷତା କିମ୍ବା କମ୍ପାନୀ ଖୋଜନ୍ତୁ',
    locationPlaceholder: 'ସହର / ଅଞ୍ଚଳ (ଉଦା. ବ୍ରହ୍ମପୁର, ଗୋପାଳପୁର)',
    searchBtn: 'ଚାକିରି ଖୋଜନ୍ତୁ',
    urgentTab: 'ଜରୁରୀ ନିଯୁକ୍ତି',
    walkInTab: 'ୱାକ୍-ଇନ୍ ସାକ୍ଷାତକାର',
    internshipTab: 'ଇଣ୍ଟର୍ନଶିପ୍',
    remoteTab: 'ଘରୁ କାମ',
    browseCategories: 'ଚାକିରି ବର୍ଗ ଦେଖନ୍ତୁ',
    featuredJobs: 'ବିଶେଷ ନିଯୁକ୍ତି',
    latestJobs: 'ପ୍ରକାଶିତ ସ୍ଥାନୀୟ ଓ ଆଞ୍ଚଳିକ ଚାକିରି',
    applyNow: 'ଆବେଦନ କରନ୍ତୁ',
    saveJob: 'ସେଭ୍ କରନ୍ତୁ',
    savedLabel: 'ସେଭ୍ ହୋଇଛି',
    verifiedEmployer: 'ଯାଞ୍ଚିତ ନିଯୁକ୍ତିଦାତା',
    emptyJobsTitle: 'ଏହି ଫିଲ୍ଟରରେ କୌଣସି ଚାକିରି ମିଳିଲା ନାହିଁ',
    emptyJobsDesc:
      'ନିଯୁକ୍ତିଦାତାମାନେ ଏମ୍ପ୍ଲୟର ପୋର୍ଟାଲରୁ ନୂତନ ଚାକିରି ପୋଷ୍ଟ କରିପାରିବେ।',
    postAJob: 'ନିଯୁକ୍ତିଦାତା ପୋର୍ଟାଲ',
    candidatePortal: 'ଚାକିରି ଖୋଜୁଥିବା ପୋର୍ଟାଲ',
  },
  hi: {
    brandTag: 'बरिना जॉब्स • बरहामपुर और गंजाम, ओडिशा',
    heroTitle: 'ओडिशा में सत्यापित स्थानीय और पेशेवर नौकरियाँ खोजें',
    heroSubtitle:
      'सत्यापित नियोक्ता, पारदर्शी वेतन, वॉक-इन इंटरव्यू और बरहामपुर व गंजाम से सीधी भर्ती।',
    searchPlaceholder: 'पद, कौशल या कंपनी खोजें (जैसे अकाउंटेंट, ड्राइवर, डेवलपर)',
    locationPlaceholder: 'शहर / क्षेत्र (जैसे बरहामपुर, गोपालपुर)',
    searchBtn: 'नौकरी खोजें',
    urgentTab: 'तत्काल भर्ती',
    walkInTab: 'वॉक-इन इंटरव्यू',
    internshipTab: 'इंटर्नशिप',
    remoteTab: 'वर्क फ्रॉम होम',
    browseCategories: 'नौकरी श्रेणियाँ',
    featuredJobs: 'प्रमुख भर्तियाँ',
    latestJobs: 'प्रकाशित स्थानीय व क्षेत्रीय नौकरियाँ',
    applyNow: 'आवेदन करें',
    saveJob: 'सेव करें',
    savedLabel: 'सेव किया गया',
    verifiedEmployer: 'सत्यापित नियोक्ता',
    emptyJobsTitle: 'इस फ़िल्टर में अभी कोई सक्रिय नौकरी नहीं है',
    emptyJobsDesc: 'नियोक्ता एम्प्लॉयर पोर्टल से नई रिक्तियाँ पोस्ट कर सकते हैं।',
    postAJob: 'नियोक्ता पोर्टल',
    candidatePortal: 'जॉब सीकर पोर्टल',
  },
};

export function formatJobSalary(job: {
  salaryMin?: number;
  salaryMax?: number;
  salaryType?: string;
  salaryVisibility?: SalaryVisibility | string;
  salaryNegotiable?: boolean;
}): string {
  if (job.salaryVisibility === SalaryVisibility.HIDDEN_NEGOTIABLE) {
    return job.salaryNegotiable ? 'Negotiable' : 'As per norms';
  }
  const suffix =
    job.salaryType === 'YEARLY'
      ? '/yr'
      : job.salaryType === 'DAILY'
      ? '/day'
      : job.salaryType === 'HOURLY'
      ? '/hr'
      : '/mo';

  if (job.salaryVisibility === SalaryVisibility.MINIMUM_ONLY && job.salaryMin) {
    return `₹${job.salaryMin.toLocaleString('en-IN')}+${suffix}`;
  }
  if (job.salaryMin && job.salaryMax) {
    return `₹${job.salaryMin.toLocaleString('en-IN')} – ₹${job.salaryMax.toLocaleString('en-IN')}${suffix}`;
  }
  if (job.salaryMin) {
    return `From ₹${job.salaryMin.toLocaleString('en-IN')}${suffix}`;
  }
  if (job.salaryMax) {
    return `Up to ₹${job.salaryMax.toLocaleString('en-IN')}${suffix}`;
  }
  return job.salaryNegotiable ? 'Salary Negotiable' : 'Competitive Pay';
}

export function formatEmploymentType(type: JobEmploymentType | string): string {
  return String(type || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatIstDate(dateInput?: string | Date): string {
  if (!dateInput) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(dateInput));
  } catch {
    return String(dateInput);
  }
}

export function statusBadgeClass(
  status: ApplicationStatus | JobListingStatus | EmployerVerificationStatus | string
): string {
  switch (status) {
    case 'PUBLISHED':
    case 'SELECTED':
    case 'VERIFIED':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'SHORTLISTED':
    case 'INTERVIEW_SCHEDULED':
    case 'INTERVIEW_COMPLETED':
    case 'VIEWED':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'PENDING_APPROVAL':
    case 'PENDING_REVIEW':
    case 'APPLIED':
    case 'PAUSED':
    case 'ADDITIONAL_INFO_REQUIRED':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'REJECTED':
    case 'SUSPENDED':
    case 'EXPIRED':
    case 'WITHDRAWN':
    case 'CLOSED':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
