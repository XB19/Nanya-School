import { AlertTriangle, Banknote, Clock, Landmark, Printer, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api/client';
import type { FinanceReport, PaymentMethod } from '../../api/types';
import { Card, Empty, ErrorBox, Loader, ProgressBar, StatCard, Table } from '../../components/ui';
import { fmtDate, fmtMoney, isoDate, methodLabel } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

/** Rapport financier d'une période + indicateurs de l'année (recouvrement, arriérés, éléments à vérifier). */
export default function FinanceDashboard() {
  const now = new Date();
  const [range, setRange] = useState({ from: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)), to: isoDate(now) });
  const { data: r, loading, error, reload } = useFetch(() => api.get<FinanceReport>(`/api/finance/report${qs(range)}`), [range.from, range.to]);

  if (loading) return <Loader />;
  if (error || !r) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  const c = r.currency;
  const methods = Object.entries(r.byMethod) as [PaymentMethod, number][];

  return (
    <div className="printable">
      <div className="filters mb-3 no-print">
        <label className="row period"><span className="small muted">Période du</span><input className="input" type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
        <label className="row period"><span className="small muted">au</span><input className="input" type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
        <button className="btn btn-outline" onClick={() => window.print()}><Printer /> Imprimer le rapport</button>
      </div>
      <h2 className="section-title print-only mb-2">Rapport financier du {fmtDate(r.from)} au {fmtDate(r.to)}</h2>

      <div className="grid grid-4">
        <StatCard icon={<Banknote />} value={fmtMoney(r.collected)} label={`encaissé sur la période (${c}) · ${r.paymentCount} paiement(s)`} tone="green" />
        <StatCard icon={<Clock />} value={fmtMoney(r.pendingAmount)} label={`en attente de vérification (${c}) · ${r.pendingCount}`} tone="warning" />
        <StatCard icon={<AlertTriangle />} value={fmtMoney(r.arrearsTotal)} label={`arriérés échus (${c}) · ${r.studentsInArrears} élève(s)`} tone="danger" />
        <StatCard icon={<Landmark />} value={r.unmatchedBankLines} label="mouvements bancaires non rapprochés" tone="cyan" />
      </div>

      {(r.pendingCount > 0 || r.unmatchedBankLines > 0) && (
        <div className="alert warning mt-3 no-print"><AlertTriangle />
          <div>{r.pendingCount} paiement(s) déclaré(s) attendent leur confirmation bancaire et {r.unmatchedBankLines} mouvement(s) du relevé ne sont pas rapprochés.{' '}
            <Link className="link" to="/finance?tab=reconciliation">Faire le rapprochement</Link></div>
        </div>
      )}

      <div className="grid grid-main mt-3">
        <Card title={`Recouvrement de l'année ${r.academicYear}`}>
          <div className="row between mb-2">
            <div><div className="big-number" style={{ fontSize: 44 }}>{r.recoveryRate.toLocaleString('fr-FR')}<small> %</small></div><div className="small muted">des frais attendus sont encaissés</div></div>
            <TrendingUp size={36} color="var(--green)" />
          </div>
          <ProgressBar value={r.recoveryRate} green large />
          <div className="row between small mt-2"><span>Encaissé : <span className="strong">{fmtMoney(r.yearCollected, c)}</span></span><span>Attendu : <span className="strong">{fmtMoney(r.yearExpected, c)}</span></span></div>
          <Table className="mt-3" compact>
            <thead><tr><th>Par niveau (période)</th><th className="num">Paiements</th><th className="num">Montant</th></tr></thead>
            <tbody>
              {r.byLevel.length === 0 ? <tr><td colSpan={3} className="muted">Aucun encaissement sur la période</td></tr> : r.byLevel.map((l) => (
                <tr key={l.label}><td className="strong">{l.label}</td><td className="num">{l.count}</td><td className="num">{fmtMoney(l.amount, c)}</td></tr>
              ))}
            </tbody>
          </Table>
        </Card>
        <Card title="Par mode de paiement">
          <Table compact>
            <tbody>
              {methods.map(([m, v]) => (
                <tr key={m}><td>{methodLabel[m]}</td><td className="num strong">{fmtMoney(v, c)}</td><td className="num muted small">{r.collected ? Math.round((100 * v) / r.collected) : 0} %</td></tr>
              ))}
            </tbody>
          </Table>
          {r.rejectedCount > 0 && <p className="small muted mt-2">{r.rejectedCount} paiement(s) rejeté(s) cette année (références introuvables ou en double).</p>}
        </Card>
      </div>

      <Card title="Encaissements par jour" className="mt-3">
        {r.daily.length === 0 ? <Empty title="Aucun encaissement sur la période" /> : (
          <Table compact>
            <thead><tr><th>Date</th><th className="num">Paiements</th><th className="num">Montant</th></tr></thead>
            <tbody>{r.daily.map((d) => <tr key={d.label}><td>{fmtDate(d.label)}</td><td className="num">{d.count}</td><td className="num strong">{fmtMoney(d.amount, c)}</td></tr>)}</tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
