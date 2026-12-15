import { JobSearchConsole } from '@/components/jobs/JobSearchConsole';

export default function WalkInJobsPage() {
  return (
    <JobSearchConsole
      pageTitle="Walk-In Interview Drives"
      pageSubtitle="Direct in-person interviews and local hiring events across Berhampur and nearby towns."
      presetFilters={{ walkInOnly: true }}
    />
  );
}
