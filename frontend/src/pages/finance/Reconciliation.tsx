import { AlertTriangle, Ban, CheckCircle2, FileUp, Link2, Upload, XCircle } from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { api, qs } from '../../api/client';
import type { BankLine, ImportResult, Payment } from '../../api/types';
import { Badge, Card, Empty, ErrorBox, Field, Loader, Modal } from '../../components/ui';
import { daysSince, fmtDate, fmtMoney, methodLabel } from '../../utils/format';
import { useFinanceSettings } from '../../utils/useCurrency';
import { useFetch } from '../../utils/useFetch';
import { RejectPaymentModal, SUSPICIOUS_DAYS } from './Payments';

const SAMPLE = 'date;reference;montant;libelle\n2026-12-09;BRD-12001;30000;VERSEMENT ESPECES AGENCE';

/**
 * Rapprochement bancaire : on importe le relevé, les paiements déclarés dont la référence et le montant
 * correspondent sont confirmés automatiquement ; le reste est traité à la main.
 */
export default function Reconciliation() {
  const { currency } = useFinanceSettings();
  const lines = useFetch(() => api.get<BankLine[]>('/api/finance/bank-lines'));
  const pending = useFetch(() => api.get<Payment[]>(`/api/finance/payments${qs({ status: 'EN_ATTENTE' })}`));
  const [csv, setCsv] = useState('');
  const [batch, setBatch] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [matching, setMatching] = useState<BankLine | null>(null);
  const [rejecting, setRejecting] = useState<Payment | null>(null);

  const reloadAll = () => { lines.reload(); pending.reload(); };
  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setCsv(await f.text());
    if (!batch) setBatch(f.name.replace(/\.[^.]+$/, ''));
  };
  const doImport = async () => {
    setError(null); setResult(null);
    try { setResult(await api.post<ImportResult>('/api/finance/bank-lines/import', { csv, batch: batch || undefined })); setCsv(''); reloadAll(); } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };
  const ignore = async (l: BankLine) => { await api.post(`/api/finance/bank-lines/${l.id}/ignore`); lines.reload(); };

  const open = (lines.data ?? []).filter((l) => l.status === 'NON_RAPPROCHE');
  const done = (lines.data ?? []).filter((l) => l.status !== 'NON_RAPPROCHE');

  return (
    <>
      <Card title="Importer un relevé bancaire" blue>
        <p className="small muted mb-2">Exportez le relevé depuis la banque au format CSV (colonnes : <code>date ; référence ; montant ; libellé</code>). Les débits et les lignes déjà importées sont ignorés.</p>
        <div className="grid grid-main">
          <Field label="Contenu du relevé">
            <textarea className="textarea mono" rows={5} placeholder={SAMPLE} value={csv} onChange={(e) => setCsv(e.target.value)} />
          </Field>
          <div className="stack">
            <label className="btn btn-outline" style={{ cursor: 'pointer' }}><FileUp /> Choisir un fichier CSV<input type="file" accept=".csv,.txt" hidden onChange={onFile} /></label>
            <Field label="Nom du relevé (facultatif)"><input className="input" placeholder="Ex. Banque X - novembre" value={batch} onChange={(e) => setBatch(e.target.value)} /></Field>
            <button className="btn btn-primary" disabled={!csv.trim()} onClick={doImport}><Upload /> Importer et rapprocher</button>
          </div>
        </div>
        {error && <div className="mt-2"><ErrorBox message={error} /></div>}
        {result && (
          <div className="alert success mt-3" style={{ display: 'block' }}>
            <div className="strong"><CheckCircle2 size={16} /> {result.batch} : {result.imported} ligne(s) importée(s), {result.matched} paiement(s) confirmé(s) automatiquement, {result.unmatched} à traiter{result.duplicates ? `, ${result.duplicates} déjà importée(s)` : ''}.</div>
            {result.errors.length > 0 && <ul className="small mt-1" style={{ margin: 0 }}>{result.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
          </div>
        )}
      </Card>

      <div className="grid grid-2 mt-3">
        <Card title={`Mouvements bancaires à rapprocher (${open.length})`}>
          {lines.loading ? <Loader /> : !open.length ? <Empty title="Tous les mouvements sont rapprochés" icon={<CheckCircle2 />} /> : (
            <div className="stack" style={{ gap: 10 }}>
              {open.map((l) => (
                <div key={l.id} className="recon-item">
                  <div className="row between"><span className="strong">{fmtMoney(l.amount, currency)}</span><span className="small muted">{fmtDate(l.operationDate)}</span></div>
                  <div className="small">{l.reference ?? 'Sans référence'} · <span className="muted">{l.label ?? ''}</span></div>
                  {l.issue && <div className="tiny mt-1" style={{ color: '#a96a06' }}><AlertTriangle size={12} /> {l.issue}</div>}
                  <div className="row mt-2" style={{ gap: 6 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => setMatching(l)}><Link2 /> Rapprocher</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => ignore(l)}><Ban /> Hors scolarité</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card title={`Paiements déclarés en attente (${pending.data?.length ?? 0})`}>
          {pending.loading ? <Loader /> : !pending.data?.length ? <Empty title="Aucun paiement en attente" icon={<CheckCircle2 />} /> : (
            <div className="stack" style={{ gap: 10 }}>
              {pending.data.map((p) => {
                const late = daysSince(p.paymentDate) > SUSPICIOUS_DAYS;
                return (
                  <div key={p.id} className={`recon-item ${late ? 'late' : ''}`}>
                    <div className="row between"><span className="strong">{fmtMoney(p.amount, currency)} · {p.studentName}</span><span className="small muted">{fmtDate(p.paymentDate)}</span></div>
                    <div className="small">{methodLabel[p.method]} · réf. {p.reference ?? '—'}{p.payerName ? ` · ${p.payerName}` : ''}</div>
                    {late && <div className="tiny mt-1" style={{ color: 'var(--danger)' }}><AlertTriangle size={12} /> Toujours aucun mouvement bancaire après {daysSince(p.paymentDate)} jours : bordereau à vérifier.</div>}
                    <div className="row mt-2"><button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => setRejecting(p)}><XCircle /> Rejeter</button></div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card title="Historique du rapprochement" className="mt-3">
        {!done.length ? <Empty title="Aucune ligne traitée" /> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Relevé</th><th>Référence</th><th className="num">Montant</th><th>Statut</th><th>Élève · reçu</th></tr></thead>
            <tbody>
              {done.map((l) => (
                <tr key={l.id}>
                  <td>{fmtDate(l.operationDate)}</td>
                  <td className="small muted">{l.batch}</td>
                  <td>{l.reference ?? '—'}</td>
                  <td className="num strong">{fmtMoney(l.amount, currency)}</td>
                  <td>{l.status === 'RAPPROCHE' ? <Badge tone="success">Rapproché</Badge> : <Badge tone="neutral">Hors scolarité</Badge>}</td>
                  <td className="small">{l.studentName ? `${l.studentName} · ${l.receiptNumber ?? ''}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {matching && <MatchModal line={matching} payments={pending.data ?? []} currency={currency} onClose={() => setMatching(null)} onDone={() => { setMatching(null); reloadAll(); }} />}
      {rejecting && <RejectPaymentModal p={rejecting} onClose={() => setRejecting(null)} onDone={() => { setRejecting(null); pending.reload(); }} />}
    </>
  );
}

function MatchModal({ line, payments, currency, onClose, onDone }: { line: BankLine; payments: Payment[]; currency: string; onClose: () => void; onDone: () => void }) {
  const candidates = payments.filter((p) => p.amount === line.amount);
  const [paymentId, setPaymentId] = useState(candidates.length === 1 ? String(candidates[0].id) : '');
  const [error, setError] = useState<string | null>(null);
  const match = async () => {
    try { await api.post(`/api/finance/bank-lines/${line.id}/match`, { paymentId: Number(paymentId) }); onDone(); } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };
  return (
    <Modal title="Rapprocher un mouvement" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={!paymentId} onClick={match}><Link2 /> Rapprocher et confirmer</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="alert info small mb-2">Relevé du {fmtDate(line.operationDate)} · {line.reference ?? 'sans référence'} · <span className="strong">{fmtMoney(line.amount, currency)}</span></div>
      {candidates.length === 0 ? <Empty title="Aucun paiement en attente de ce montant">Enregistrez d'abord le paiement (onglet Paiements), puis revenez le rapprocher.</Empty> : (
        <Field label="Paiement déclaré correspondant (même montant)">
          <select className="select" value={paymentId} onChange={(e) => setPaymentId(e.target.value)}>
            <option value="">Choisir…</option>
            {candidates.map((p) => <option key={p.id} value={p.id}>{p.studentName} · {fmtDate(p.paymentDate)} · réf. {p.reference ?? '—'}</option>)}
          </select>
        </Field>
      )}
    </Modal>
  );
}
