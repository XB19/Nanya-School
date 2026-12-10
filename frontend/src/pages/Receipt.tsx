import { ArrowLeft, Printer } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Payment } from '../api/types';
import { ErrorBox, Loader } from '../components/ui';
import { fmtDate, fmtDateTime, fmtMoney, methodLabel } from '../utils/format';
import { useFinanceSettings } from '../utils/useCurrency';
import { useFetch } from '../utils/useFetch';

/** Reçu de paiement imprimable. */
export default function Receipt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currency } = useFinanceSettings();
  const { data: p, loading, error, reload } = useFetch(() => api.get<Payment>(`/api/payments/${id}`), [id]);
  if (loading) return <Loader />;
  if (error || !p) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  if (p.status !== 'VALIDE') return <ErrorBox message="Ce paiement n'est pas encore confirmé : le reçu sera disponible après vérification." />;
  return (
    <>
      <div className="row between mb-3 no-print">
        <button className="link row" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Retour</button>
        <button className="btn btn-primary" onClick={() => window.print()}><Printer /> Imprimer</button>
      </div>
      <div className="receipt printable">
        <div className="row between">
          <div className="row"><img src="/logo.jpeg" alt="" style={{ width: 48, height: 48, objectFit: 'contain' }} /><div><div className="strong" style={{ fontSize: 18 }}>NANYA SCHOOL</div><div className="tiny muted">Service financier</div></div></div>
          <div style={{ textAlign: 'right' }}><div className="eyebrow">Reçu de paiement</div><div className="strong" style={{ fontSize: 18 }}>{p.receiptNumber}</div></div>
        </div>
        <div className="receipt-amount">{fmtMoney(p.amount, currency)}</div>
        <table className="table">
          <tbody>
            <tr><td className="muted">Élève</td><td className="strong">{p.studentName}</td></tr>
            <tr><td className="muted">Classe</td><td>{p.schoolClassName ?? p.levelName ?? '—'}</td></tr>
            <tr><td className="muted">Année scolaire</td><td>{p.academicYear}</td></tr>
            <tr><td className="muted">Objet</td><td>Frais de scolarité</td></tr>
            <tr><td className="muted">Mode de paiement</td><td>{methodLabel[p.method]}{p.reference ? ` · réf. ${p.reference}` : ''}</td></tr>
            <tr><td className="muted">Date du paiement</td><td>{fmtDate(p.paymentDate)}</td></tr>
            {p.payerName && <tr><td className="muted">Payé par</td><td>{p.payerName}</td></tr>}
            <tr><td className="muted">Confirmé le</td><td>{fmtDateTime(p.validatedAt)}{p.validatedByName ? ` par ${p.validatedByName}` : ''}</td></tr>
          </tbody>
        </table>
        <p className="tiny muted mt-3">Reçu généré par NANYA SCHOOL. Paiement vérifié par le service financier. <Link to="/fees" className="no-print link">Voir la scolarité</Link></p>
      </div>
    </>
  );
}
