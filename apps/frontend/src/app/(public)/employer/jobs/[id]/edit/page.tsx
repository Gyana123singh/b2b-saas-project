'use client';
import { useParams } from 'next/navigation';
import { EmployerView } from '@/components/jobs/EmployerView';
export default function EmployerEditJobPage() {
  const params = useParams<{ id: string }>();
  return <EmployerView section="jobs-edit" editJobId={params?.id} />;
}
