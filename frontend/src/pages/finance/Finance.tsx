import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/ui';
import Arrears from './Arrears';
import FeeSchedules from './FeeSchedules';
import FinanceDashboard from './FinanceDashboard';
import Payments from './Payments';
import Reconciliation from './Reconciliation';

const TABS = [
  { id: 'dashboard', label: 'Tableau de bord' },
  { id: 'payments', label: 'Paiements' },
  { id: 'reconciliation', label: 'Rapprochement bancaire' },
  { id: 'arrears', label: 'Arriérés' },
  { id: 'fees', label: 'Barèmes' },
] as const;
type Tab = typeof TABS[number]['id'];

/** Service financier : encaissements, vérification bancaire, relances et barèmes. */
export default function Finance() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'dashboard';
  return (
    <>
      <PageHeader title="Finances" subtitle="Frais de scolarité, paiements, rapprochement bancaire et arriérés."
        actions={<div className="tabs">
          {TABS.map((t) => <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => setParams({ tab: t.id }, { replace: true })}>{t.label}</button>)}
        </div>} />
      {tab === 'dashboard' && <FinanceDashboard />}
      {tab === 'payments' && <Payments />}
      {tab === 'reconciliation' && <Reconciliation />}
      {tab === 'arrears' && <Arrears />}
      {tab === 'fees' && <FeeSchedules />}
    </>
  );
}
