import { api } from '../api/client';
import type { StudentDashboard } from '../api/types';
import StudentOverview from '../components/StudentOverview';
import { ErrorBox, Loader, PageHeader } from '../components/ui';
import { useFetch } from '../utils/useFetch';

export default function Progress() {
  const { data, loading, error, reload } = useFetch(() => api.get<StudentDashboard>('/api/progress/me'));
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  return (
    <>
      <PageHeader title="Ma progression" subtitle="Tes cours, ton temps d'étude et tes résultats." />
      <StudentOverview d={data} gradesLink="/grades" />
    </>
  );
}
