import { ErrorBox, Loader, Screen } from '../components/ui';
import { useApi } from '../lib/cache';
import type { StudentDashboard } from '../lib/types';
import { Overview } from '../views/Overview';

export default function Progress() {
  const { data, error, reload, refreshing } = useApi<StudentDashboard>('/api/progress/me');
  return <Screen title="Ma progression" onRefresh={reload} refreshing={refreshing}>{error ? <ErrorBox message={error} onRetry={reload} /> : data ? <Overview d={data} /> : <Loader />}</Screen>;
}
