import { JobEmploymentType } from '@businessos/shared';
import { JobSearchConsole } from '@/components/jobs/JobSearchConsole';

export default function InternshipJobsPage() {
  return (
    <JobSearchConsole
      pageTitle="Internships & Fresher Training"
      pageSubtitle="Structured internships and apprenticeships for students and fresh graduates."
      presetFilters={{ employmentType: JobEmploymentType.INTERNSHIP }}
    />
  );
}
