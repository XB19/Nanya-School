import { TabPage } from '../../components/TabPage';
import { Avatar, Card, ErrorBox, Item, Loader } from '../../components/ui';
import { useApi } from '../../lib/cache';
import { classOf } from '../../lib/search';
import type { User } from '../../lib/types';
import { NoChild } from './index';

export default function Children() {
  const { data, loading, error, reload, refreshing } = useApi<User[]>('/api/parent/children');
  return (
    <TabPage title="Mes enfants" subtitle="Progression, notes, évaluations, vie scolaire et frais." onRefresh={reload} refreshing={refreshing}>
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data?.length ? <NoChild /> : (
        <Card>{data.map((c, i) => <Item key={c.id} first={i === 0} left={<Avatar first={c.firstName} last={c.lastName} />} title={`${c.firstName} ${c.lastName}`} sub={c.schoolClassName ?? (classOf(c) || 'Classe non renseignée')} to={`/children/${c.id}`} />)}</Card>
      )}
    </TabPage>
  );
}
