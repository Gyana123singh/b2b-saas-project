import { JobSearchConsole } from '@/components/jobs/JobSearchConsole';

export default function UrgentJobsPage() {
  return (
    <JobSearchConsole
      pageTitle="Urgent Hiring Vacancies"
      pageSubtitle="Immediate joining roles prioritized by local employers in Berhampur, Ganjam & Odisha."
      presetFilters={{ urgentOnly: true }}
    />
  );
}
