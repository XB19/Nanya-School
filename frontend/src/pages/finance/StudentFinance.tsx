import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { StudentAccount } from '../../api/types';
import AccountView from '../../components/AccountView';
import { ErrorBox, Loader, PageHeader } from '../../components/ui';
import { useFetch } from '../../utils/useFetch';

/** Situation financière d'un élève vue par le service financier. */
export default function StudentFinance() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => api.get<StudentAccount>(`/api/students/${id}/account`), [id]);
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  return (
    <>
      <Link to="/finance?tab=arrears" className="link row mb-2"><ArrowLeft size={16} /> Finances</Link>
      <PageHeader title={data.studentName} subtitle={`${data.schoolClassName ?? data.levelName ?? ''} · situation ${data.academicYear}`} />
      <AccountView a={data} />
    </>
  );
}
