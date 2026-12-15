import { WorkMode } from '@businessos/shared';
import { JobSearchConsole } from '@/components/jobs/JobSearchConsole';

export default function RemoteJobsPage() {
  return (
    <JobSearchConsole
      pageTitle="Work From Home & Remote Jobs"
      pageSubtitle="Verified remote and tele-commute employment opportunities."
      presetFilters={{ workMode: WorkMode.REMOTE }}
    />
  );
}
