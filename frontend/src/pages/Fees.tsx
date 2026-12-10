import { Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { StudentAccount, User } from '../api/types';
import { useUser } from '../auth/AuthContext';
import AccountView from '../components/AccountView';
import DeclarePaymentModal from '../components/DeclarePaymentModal';
import { Card, Empty, ErrorBox, Loader, PageHeader } from '../components/ui';
import { useFetch } from '../utils/useFetch';

/** Scolarité (élève ou parent) : échéancier, paiements, déclaration d'un paiement à distance. */
export default function Fees() {
  const user = useUser();
  const children = useFetch(() => (user.role === 'PARENT' ? api.get<User[]>('/api/parent/children') : Promise.resolve([user])), [user.id]);
  const [studentId, setStudentId] = useState<number | null>(user.role === 'STUDENT' ? user.id : null);
  useEffect(() => { if (!studentId && children.data?.length) setStudentId(children.data[0].id); }, [children.data, studentId]);

  if (children.loading) return <Loader />;
  if (children.error) return <ErrorBox message={children.error} onRetry={children.reload} />;
  if (!children.data?.length) return <><PageHeader title="Scolarité" /><Card><Empty title="Aucun enfant rattaché" icon={<Wallet />}>L'établissement rattache vos enfants à votre compte.</Empty></Card></>;

  return (
    <>
      <PageHeader title="Scolarité" subtitle="Frais de l'année, échéances, paiements et reçus."
        actions={user.role === 'PARENT' && children.data.length > 1 ? (
          <div className="tabs">{children.data.map((c) => <button key={c.id} className={`tab ${studentId === c.id ? 'active' : ''}`} onClick={() => setStudentId(c.id)}>{c.firstName}</button>)}</div>
        ) : undefined} />
      {studentId && <StudentFees studentId={studentId} />}
    </>
  );
}

export function StudentFees({ studentId }: { studentId: number }) {
  const { data, loading, error, reload } = useFetch(() => api.get<StudentAccount>(`/api/students/${studentId}/account`), [studentId]);
  const [declaring, setDeclaring] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  return (
    <>
      {msg && <div className="alert success mb-3">{msg}</div>}
      <AccountView a={data} onDeclare={() => setDeclaring(true)} />
      {declaring && <DeclarePaymentModal account={data} onClose={() => setDeclaring(false)} onDone={() => { setDeclaring(false); setMsg('Paiement déclaré : il sera confirmé après vérification sur le relevé bancaire.'); reload(); }} />}
    </>
  );
}
