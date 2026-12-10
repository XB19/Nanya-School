import { AlertTriangle, CheckCircle2, Clock, Receipt, Send, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { StudentAccount } from '../api/types';
import {
  accountLabel, accountTone, fmtDate, fmtMoney, installmentLabel, installmentTone, methodLabel, paymentStatusLabel,
  paymentStatusTone,
} from '../utils/format';
import { Badge, Card, Empty, ProgressBar, StatCard } from './ui';

/** Situation financière d'un élève : tranches, paiements, reste à payer. */
export default function AccountView({ a, onDeclare }: { a: StudentAccount; onDeclare?: () => void }) {
  const c = a.currency;
  if (a.status === 'SANS_BAREME') {
    return <Card><Empty title="Aucun barème de frais pour ce niveau" icon={<Wallet />}>Le service financier n'a pas encore fixé les frais de {a.levelName ?? 'ce niveau'} pour {a.academicYear}.</Empty></Card>;
  }
  const pct = a.totalDue ? Math.round((100 * a.paid) / a.totalDue) : 0;
  return (
    <>
      {a.overdue > 0 && (
        <div className="alert error mb-3"><AlertTriangle />
          <div><span className="strong">{fmtMoney(a.overdue, c)} échu(s) non réglé(s).</span> Merci de régulariser au plus vite
            {a.pending > 0 ? ` (${fmtMoney(a.pending, c)} déjà déclaré(s), en cours de vérification).` : '.'}</div>
        </div>
      )}
      <div className="grid grid-4">
        <StatCard icon={<Wallet />} value={fmtMoney(a.totalDue)} label={`frais ${a.academicYear} (${c})`} />
        <StatCard icon={<CheckCircle2 />} value={fmtMoney(a.paid)} label={`payé et confirmé (${c})`} tone="green" />
        <StatCard icon={<Clock />} value={fmtMoney(a.pending)} label={`en cours de vérification (${c})`} tone="warning" />
        <StatCard icon={<AlertTriangle />} value={fmtMoney(a.balance)} label={`reste à payer (${c})`} tone={a.overdue > 0 ? 'danger' : 'cyan'} />
      </div>

      <div className="grid grid-main mt-3">
        <Card title="Échéancier" action={<Badge tone={accountTone[a.status]}>{accountLabel[a.status]}</Badge>}>
          <div className="row between small mb-2"><span className="muted">{a.schedule?.label}</span><span className="strong">{pct} % réglé</span></div>
          <ProgressBar value={pct} green large />
          <table className="table mt-3">
            <thead><tr><th>Tranche</th><th>Date limite</th><th className="num">Montant</th><th className="num">Couvert</th><th>État</th></tr></thead>
            <tbody>
              {a.installments.map((i) => (
                <tr key={i.position}>
                  <td className="strong">{i.label}</td>
                  <td>{fmtDate(i.dueDate)}</td>
                  <td className="num">{fmtMoney(i.amount, c)}</td>
                  <td className="num">{fmtMoney(i.covered, c)}</td>
                  <td><Badge tone={installmentTone[i.state]}>{installmentLabel[i.state]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          {a.schedule?.decisionReference && <p className="tiny muted mt-2">Frais fixés par : {a.schedule.decisionReference}</p>}
        </Card>

        <Card title="Payer à distance" blue>
          <div className="stack small">
            <p className="muted">Ne confiez pas d'espèces à l'élève : versez directement sur le compte de l'établissement
              (banque, virement ou mobile money), puis déclarez le paiement ici avec la référence du reçu.</p>
            <p className="muted">Le paiement est confirmé dès son rapprochement avec le relevé bancaire, et vous recevez une notification avec le reçu.</p>
            {onDeclare && a.balance > 0 && <button className="btn btn-primary" onClick={onDeclare}><Send /> Déclarer un paiement</button>}
            {a.balance === 0 && <div className="alert success"><CheckCircle2 /> Scolarité entièrement réglée. Merci !</div>}
          </div>
        </Card>
      </div>

      <Card title="Historique des paiements" className="mt-3">
        {a.payments.length === 0 ? <Empty title="Aucun paiement enregistré" icon={<Receipt />} /> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Mode</th><th>Référence</th><th className="num">Montant</th><th>Statut</th><th /></tr></thead>
            <tbody>
              {a.payments.map((p) => (
                <tr key={p.id}>
                  <td>{fmtDate(p.paymentDate)}</td>
                  <td>{methodLabel[p.method]}</td>
                  <td className="muted">{p.reference ?? '—'}</td>
                  <td className="num strong">{fmtMoney(p.amount, c)}</td>
                  <td>
                    <Badge tone={paymentStatusTone[p.status]}>{paymentStatusLabel[p.status]}</Badge>
                    {p.rejectionReason && <div className="tiny muted mt-1">{p.rejectionReason}</div>}
                  </td>
                  <td className="num">{p.receiptNumber && <Link className="link small" to={`/receipts/${p.id}`}><Receipt size={14} /> Reçu</Link>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
