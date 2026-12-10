import { Send } from 'lucide-react';
import { useState } from 'react';
import { api } from '../api/client';
import type { PaymentMethod, StudentAccount } from '../api/types';
import { fmtMoney, isoDate, methodLabel } from '../utils/format';
import { ErrorBox, Field, Modal } from './ui';

/** Déclaration d'un paiement fait à distance (banque, virement, mobile money) par un parent ou l'élève. */
export default function DeclarePaymentModal({ account, onClose, onDone }: {
  account: StudentAccount; onClose: () => void; onDone: () => void;
}) {
  const left = account.balance - account.pending;
  const [form, setForm] = useState({ amount: String(Math.max(0, Math.min(account.overdue || left, left))), method: 'BANQUE' as PaymentMethod, reference: '', paymentDate: isoDate(), payerName: '' });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const save = async () => {
    setError(null); setSaving(true);
    try {
      await api.post('/api/payments/declare', { studentId: account.studentId, amount: Number(form.amount), method: form.method, reference: form.reference, paymentDate: form.paymentDate, payerName: form.payerName || undefined });
      onDone();
    } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); } finally { setSaving(false); }
  };
  const refLabel = form.method === 'MOBILE_MONEY' ? 'ID de la transaction' : form.method === 'VIREMENT' ? 'Référence du virement' : 'Numéro du bordereau';
  return (
    <Modal title={`Déclarer un paiement · ${account.studentName}`} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={saving || !form.reference || !Number(form.amount)} onClick={save}><Send /> Déclarer</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <p className="small muted mb-2">Reste à payer : <span className="strong">{fmtMoney(account.balance, account.currency)}</span>
        {account.pending > 0 && <> dont {fmtMoney(account.pending, account.currency)} déjà déclaré(s)</>}.</p>
      <div className="form-grid">
        <Field label={`Montant (${account.currency})`}><input className="input" type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
        <Field label="Mode de paiement">
          <select className="select" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}>
            {(['BANQUE', 'VIREMENT', 'MOBILE_MONEY'] as PaymentMethod[]).map((m) => <option key={m} value={m}>{methodLabel[m]}</option>)}
          </select>
        </Field>
        <Field label={refLabel}><input className="input" value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} placeholder="Ex. BRD-12345" /></Field>
        <Field label="Date du paiement"><input className="input" type="date" max={isoDate()} value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} /></Field>
        <Field label="Nom de la personne qui a payé" full><input className="input" value={form.payerName} onChange={(e) => setForm({ ...form, payerName: e.target.value })} /></Field>
      </div>
      <p className="tiny muted mt-2">La référence est vérifiée sur le relevé bancaire : une référence déjà utilisée ou introuvable sera refusée.</p>
    </Modal>
  );
}
