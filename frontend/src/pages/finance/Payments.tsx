import { AlertTriangle, CheckCircle2, PlusCircle, Receipt, Search, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../api/client';
import type { Payment, PaymentMethod, PaymentStatus, StudentAccount, User } from '../../api/types';
import { Badge, Card, Empty, ErrorBox, Field, Loader, Modal } from '../../components/ui';
import { daysSince, fmtDate, fmtMoney, isoDate, methodLabel, paymentStatusLabel, paymentStatusTone } from '../../utils/format';
import { useFinanceSettings } from '../../utils/useCurrency';
import { useFetch } from '../../utils/useFetch';

const SOURCE: Record<string, string> = { GUICHET: 'Guichet', EN_LIGNE: 'Déclaré en ligne', PASSERELLE: 'Passerelle' };
/** Au-delà, un paiement déclaré sans mouvement bancaire correspondant est suspect. */
export const SUSPICIOUS_DAYS = 7;

export default function Payments() {
  const { currency } = useFinanceSettings();
  const [status, setStatus] = useState<PaymentStatus | ''>('EN_ATTENTE');
  const [q, setQ] = useState('');
  const [creating, setCreating] = useState(false);
  const [rejecting, setRejecting] = useState<Payment | null>(null);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  const { data, loading, error, reload, setData } = useFetch(() => api.get<Payment[]>(`/api/finance/payments${qs({ status })}`), [status]);
  const list = (data ?? []).filter((p) => !q || `${p.studentName} ${p.reference ?? ''} ${p.receiptNumber ?? ''} ${p.payerName ?? ''}`.toLowerCase().includes(q.toLowerCase()));

  const validate = async (p: Payment) => {
    if (!window.confirm(`Confirmer l'encaissement de ${fmtMoney(p.amount, currency)} (réf. ${p.reference ?? '—'}) ? Vérifiez d'abord le mouvement sur le relevé de la banque.`)) return;
    try {
      const u = await api.post<Payment>(`/api/finance/payments/${p.id}/validate`);
      setData(data?.map((x) => (x.id === p.id ? u : x)).filter((x) => !status || x.status === status));
      setMsg({ tone: 'success', text: `Paiement confirmé, reçu ${u.receiptNumber}. La famille est notifiée.` });
    } catch (e) { setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Erreur' }); }
  };

  return (
    <>
      <div className="row between wrap mb-3">
        <div className="filters">
          <div className="tabs">
            {(['EN_ATTENTE', 'VALIDE', 'REJETE', ''] as const).map((s) => (
              <button key={s} className={`tab ${status === s ? 'active' : ''}`} onClick={() => setStatus(s)}>{s ? (s === 'EN_ATTENTE' ? 'À vérifier' : s === 'VALIDE' ? 'Confirmés' : 'Rejetés') : 'Tous'}</button>
            ))}
          </div>
          <div className="search" style={{ minWidth: 260 }}><Search size={16} /><input placeholder="Élève, référence, reçu…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}><PlusCircle /> Enregistrer un paiement</button>
      </div>
      {msg && <div className={`alert ${msg.tone} mb-3`}>{msg.text}</div>}
      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !list.length ? <Empty title="Aucun paiement" icon={<Receipt />} /> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Élève</th><th className="num">Montant</th><th>Mode · référence</th><th>Origine</th><th>Statut</th><th /></tr></thead>
            <tbody>
              {list.map((p) => {
                const suspicious = p.status === 'EN_ATTENTE' && daysSince(p.paymentDate) > SUSPICIOUS_DAYS;
                return (
                  <tr key={p.id}>
                    <td>{fmtDate(p.paymentDate)}</td>
                    <td><Link className="strong" to={`/finance/students/${p.studentId}`}>{p.studentName}</Link><div className="tiny muted">{p.schoolClassName ?? p.levelName}</div></td>
                    <td className="num strong">{fmtMoney(p.amount, currency)}</td>
                    <td>{methodLabel[p.method]}<div className="tiny muted">{p.reference ?? '—'}{p.payerName ? ` · ${p.payerName}` : ''}</div></td>
                    <td className="small">{SOURCE[p.source]}{p.declaredByName && <div className="tiny muted">{p.declaredByName}</div>}</td>
                    <td>
                      <Badge tone={paymentStatusTone[p.status]}>{paymentStatusLabel[p.status]}</Badge>
                      {suspicious && <div className="tiny mt-1" style={{ color: 'var(--danger)' }}><AlertTriangle size={12} /> Aucun mouvement bancaire depuis {daysSince(p.paymentDate)} j</div>}
                      {p.rejectionReason && <div className="tiny muted mt-1">{p.rejectionReason}</div>}
                    </td>
                    <td className="num">
                      {p.status === 'EN_ATTENTE' && (
                        <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                          <button className="btn btn-ghost btn-sm" onClick={() => validate(p)}><CheckCircle2 /> Confirmer</button>
                          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => setRejecting(p)}><XCircle /> Rejeter</button>
                        </div>
                      )}
                      {p.receiptNumber && <Link className="link small" to={`/receipts/${p.id}`}><Receipt size={14} /> {p.receiptNumber}</Link>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
      {creating && <RecordPaymentModal onClose={() => setCreating(false)} onSaved={(p) => { setCreating(false); setMsg({ tone: 'success', text: p.status === 'VALIDE' ? `Paiement encaissé, reçu ${p.receiptNumber}.` : 'Paiement enregistré : il sera confirmé au rapprochement bancaire.' }); reload(); }} />}
      {rejecting && <RejectPaymentModal p={rejecting} onClose={() => setRejecting(null)} onDone={(u) => { setRejecting(null); setData(data?.filter((x) => x.id !== u.id || !status || status === 'REJETE')); setMsg({ tone: 'success', text: 'Paiement rejeté, la famille est prévenue.' }); }} />}
    </>
  );
}

export function RejectPaymentModal({ p, onClose, onDone }: { p: Payment; onClose: () => void; onDone: (p: Payment) => void }) {
  const [reason, setReason] = useState('Référence introuvable sur le relevé bancaire');
  const [error, setError] = useState<string | null>(null);
  const reject = async () => {
    try { onDone(await api.post<Payment>(`/api/finance/payments/${p.id}/reject`, { reason })); } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };
  return (
    <Modal title={`Rejeter le paiement de ${p.studentName}`} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-danger" disabled={!reason.trim()} onClick={reject}><XCircle /> Rejeter</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <Field label="Motif (communiqué à la famille)"><textarea className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
    </Modal>
  );
}

function RecordPaymentModal({ onClose, onSaved }: { onClose: () => void; onSaved: (p: Payment) => void }) {
  const [students, setStudents] = useState<User[]>([]);
  const [studentId, setStudentId] = useState('');
  const [account, setAccount] = useState<StudentAccount | null>(null);
  const [form, setForm] = useState({ amount: '', method: 'CAISSE' as PaymentMethod, reference: '', paymentDate: isoDate(), payerName: '', note: '' });
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { api.get<User[]>('/api/users?role=STUDENT').then((l) => setStudents(l.sort((a, b) => a.lastName.localeCompare(b.lastName)))).catch(() => {}); }, []);
  useEffect(() => {
    setAccount(null);
    if (studentId) api.get<StudentAccount>(`/api/students/${studentId}/account`).then(setAccount).catch(() => {});
  }, [studentId]);
  const save = async () => {
    setError(null);
    try {
      onSaved(await api.post<Payment>('/api/finance/payments', { studentId: Number(studentId), amount: Number(form.amount), method: form.method, reference: form.reference || undefined, paymentDate: form.paymentDate, payerName: form.payerName || undefined, note: form.note || undefined }));
    } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };
  const c = account?.currency ?? '';
  return (
    <Modal title="Enregistrer un paiement" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={!studentId || !Number(form.amount)} onClick={save}>Enregistrer</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="stack">
        <Field label="Élève">
          <select className="select" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Choisir…</option>{students.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} · {s.schoolClassName ?? s.levelName ?? ''}</option>)}
          </select>
        </Field>
        {account && account.status !== 'SANS_BAREME' && (
          <div className="alert info small">Frais {fmtMoney(account.totalDue, c)} · payé {fmtMoney(account.paid, c)} · en attente {fmtMoney(account.pending, c)} · <span className="strong">reste {fmtMoney(account.balance, c)}</span>{account.overdue > 0 && <> · <span className="strong">échu {fmtMoney(account.overdue, c)}</span></>}</div>
        )}
        {account?.status === 'SANS_BAREME' && <div className="alert warning small">Aucun barème pour le niveau de cet élève : définissez-le dans l'onglet Barèmes.</div>}
        <div className="form-grid">
          <Field label="Montant"><input className="input" type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
          <Field label="Mode">
            <select className="select" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}>
              {(Object.keys(methodLabel) as PaymentMethod[]).map((m) => <option key={m} value={m}>{methodLabel[m]}</option>)}
            </select>
          </Field>
          {form.method !== 'CAISSE' && <Field label="Référence (bordereau, virement, transaction)"><input className="input" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></Field>}
          <Field label="Date"><input className="input" type="date" max={isoDate()} value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} /></Field>
          <Field label="Payé par"><input className="input" value={form.payerName} onChange={(e) => setForm({ ...form, payerName: e.target.value })} /></Field>
          <Field label="Note"><input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
        </div>
        <p className="tiny muted">{form.method === 'CAISSE' ? 'Espèces : le reçu est émis immédiatement.' : 'Le bordereau présenté sera confirmé au rapprochement avec le relevé de la banque (protection contre les faux bordereaux).'}</p>
      </div>
    </Modal>
  );
}
