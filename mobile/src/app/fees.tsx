import { Redirect, type Href } from 'expo-router';
import { Screen } from '../components/ui';
import { useUser } from '../lib/auth';
import { Fees, useAccount } from '../views/Fees';

export default function FeesScreen() {
  const user = useUser();
  const student = user.role === 'STUDENT';
  const account = useAccount(student ? user.id : null);
  if (!student) return <Redirect href={'/frais' as Href} />;
  return <Screen title="Scolarité" onRefresh={account.reload} refreshing={account.refreshing}><Fees account={account} /></Screen>;
}
