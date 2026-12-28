import { useState } from 'react';
import { TabPage } from '../../components/TabPage';
import { Chips, ErrorBox, Loader } from '../../components/ui';
import { useApi } from '../../lib/cache';
import type { User } from '../../lib/types';
import { Fees, useAccount } from '../../views/Fees';
import { NoChild } from './index';

export default function ParentFees() {
  const children = useApi<User[]>('/api/parent/children');
  const [id, setId] = useState('');
  const list = children.data ?? [];
  const child = list.find((c) => String(c.id) === id) ?? list[0];
  const account = useAccount(child?.id ?? null);
  return (
    <TabPage title="Scolarité" subtitle="Frais de l'année, échéances, paiements et reçus." onRefresh={account.reload} refreshing={account.refreshing}>
      {children.error ? <ErrorBox message={children.error} onRetry={children.reload} /> : children.loading ? <Loader /> : !child ? <NoChild /> : (
        <>
          {list.length > 1 && <Chips value={String(child.id)} onChange={setId} options={list.map((c) => ({ value: String(c.id), label: c.firstName }))} />}
          <Fees key={child.id} account={account} />
        </>
      )}
    </TabPage>
  );
}
