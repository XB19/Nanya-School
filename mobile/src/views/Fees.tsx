import { CircleCheck, Clock, Receipt, Send, TriangleAlert, Wallet } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { api, messageOf } from '../lib/api';
import { useApi, type Loaded } from '../lib/cache';
import {
  accountLabel, accountTone, fmtDate, fmtMoney, inputToIso, installmentLabel, installmentTone, isoDate, isoToInput, maskDate, methodLabel,
  paymentStatusLabel, paymentStatusTone,
} from '../lib/format';
import type { PaymentMethod, StudentAccount } from '../lib/types';
import { Badge, Button, Card, Empty, ErrorBox, Input, Item, Loader, Notice, ProgressBar, Row, Select, Sheet, Stats, T } from '../components/ui';

export const useAccount = (studentId: number | null) => useApi<StudentAccount>(studentId ? `/api/students/${studentId}/account` : null);

/** Scolarité d'un élève : frais, échéances, paiements, déclaration d'un paiement fait à distance. */
export function Fees({ account }: { account: Loaded<StudentAccount> }) {
  const { data: a, error, reload } = account;
  const [declaring, setDeclaring] = useState(false);
  const [done, setDone] = useState(false);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!a) return <Loader />;
  const c = a.currency;
  if (a.status === 'SANS_BAREME') {
    return <Card><Empty title="Aucun barème de frais pour ce niveau" icon={Wallet}>{`Le service financier n'a pas encore fixé les frais de ${a.levelName ?? 'ce niveau'} pour ${a.academicYear}.`}</Empty></Card>;
  }
  const pct = a.totalDue ? Math.round((100 * a.paid) / a.totalDue) : 0;
  return (
    <>
      {done && <Notice tone="success">Paiement déclaré : il sera confirmé après vérification sur le relevé bancaire.</Notice>}
      {a.overdue > 0 && (
        <Notice tone="danger" title={`${fmtMoney(a.overdue, c)} en retard`}>
          {a.pending > 0 ? `${fmtMoney(a.pending, c)} déjà déclarés, en cours de vérification.` : 'Merci de régulariser au plus vite.'}
        </Notice>
      )}
      <Stats items={[
        { icon: Wallet, value: fmtMoney(a.totalDue, c), label: `frais ${a.academicYear}` },
        { icon: CircleCheck, value: fmtMoney(a.paid, c), label: 'payé et confirmé', tone: 'success' },
        { icon: Clock, value: fmtMoney(a.pending, c), label: 'en vérification', tone: 'warning' },
        { icon: TriangleAlert, value: fmtMoney(a.balance, c), label: 'reste à payer', tone: a.overdue > 0 ? 'danger' : 'cyan' },
      ]} />
      <Card title="Échéancier" action={<Badge tone={accountTone[a.status]} label={accountLabel[a.status]} />}>
        <Row between style={{ marginBottom: 8 }}><T v="small" style={{ flex: 1 }}>{a.schedule?.label}</T><T v="strong">{pct} % réglé</T></Row>
        <ProgressBar value={pct} green />
        <View style={{ marginTop: 10 }}>
          {a.installments.map((i, n) => (
            <Item key={i.position} first={n === 0} title={i.label} sub={`${fmtMoney(i.amount, c)} · avant le ${fmtDate(i.dueDate)}${i.covered > 0 && i.covered < i.amount ? `\n${fmtMoney(i.covered, c)} déjà couverts` : ''}`}
              right={<Badge tone={installmentTone[i.state]} label={installmentLabel[i.state]} />} />
          ))}
        </View>
        {a.schedule?.decisionReference && <T v="tiny">Frais fixés par : {a.schedule.decisionReference}</T>}
      </Card>
      <Card title="Payer à distance" blue>
        <View style={{ gap: 12 }}>
          <T v="small">Versez directement sur le compte de l'établissement (banque, virement ou mobile money), puis déclarez le paiement ici avec la référence du reçu. Une notification confirme le paiement après vérification.</T>
          {a.balance > 0 ? <Button label="Déclarer un paiement" icon={Send} onPress={() => { setDone(false); setDeclaring(true); }} />
            : <Notice tone="success">Scolarité entièrement réglée. Merci !</Notice>}
        </View>
      </Card>
      <Card title="Historique des paiements">
        {a.payments.length === 0 ? <Empty title="Aucun paiement enregistré" icon={Receipt} /> : a.payments.map((p, n) => (
          <Item key={p.id} first={n === 0} title={fmtMoney(p.amount, c)} to={p.receiptNumber ? `/receipts/${p.id}` : undefined}
            sub={`${fmtDate(p.paymentDate)} · ${methodLabel[p.method]}${p.reference ? ` · ${p.reference}` : ''}${p.receiptNumber ? '\nToucher pour voir le reçu' : ''}${p.rejectionReason ? `\n${p.rejectionReason}` : ''}`}
            right={<Badge tone={paymentStatusTone[p.status]} label={p.status === 'EN_ATTENTE' ? 'En attente' : paymentStatusLabel[p.status]} />} />
        ))}
      </Card>
      <Sheet title={`Déclarer un paiement · ${a.studentName}`} open={declaring} onClose={() => setDeclaring(false)}>
        {declaring && <Declare account={a} onDone={() => { setDeclaring(false); setDone(true); reload(); }} />}
      </Sheet>
    </>
  );
}

function Declare({ account, onDone }: { account: StudentAccount; onDone: () => void }) {
  const left = account.balance - account.pending;
  const [f, setF] = useState({
    amount: String(Math.max(0, Math.min(account.overdue || left, left))), method: 'BANQUE' as PaymentMethod, reference: '', date: isoToInput(isoDate()), payer: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const date = inputToIso(f.date);
  const badDate = f.date.length === 10 && (!date || date > isoDate());
  const enter = () => { if (f.reference.trim() && Number(f.amount) && date && !badDate && !busy) save(); };
  const save = async () => {
    setBusy(true); setError(null);
    try {
      await api.post('/api/payments/declare', {
        studentId: account.studentId, amount: Number(f.amount), method: f.method, reference: f.reference.trim(), paymentDate: date, payerName: f.payer.trim() || undefined,
      });
      onDone();
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <T v="small">Reste à payer : {fmtMoney(account.balance, account.currency)}{account.pending > 0 ? `, dont ${fmtMoney(account.pending, account.currency)} déjà déclarés` : ''}.</T>
      <Input onSubmitEditing={enter} label={`Montant (${account.currency})`} keyboardType="number-pad" value={f.amount} onChangeText={(v) => setF({ ...f, amount: v.replace(/\D/g, '') })} />
      <Select label="Mode de paiement" value={f.method} onChange={(v) => setF({ ...f, method: v as PaymentMethod })}
        options={(['BANQUE', 'VIREMENT', 'MOBILE_MONEY'] as PaymentMethod[]).map((m) => ({ value: m, label: methodLabel[m] }))} />
      <Input onSubmitEditing={enter} label={f.method === 'MOBILE_MONEY' ? 'ID de la transaction' : f.method === 'VIREMENT' ? 'Référence du virement' : 'Numéro du bordereau'} placeholder="Ex. BRD-12345"
        autoCapitalize="characters" autoCorrect={false} value={f.reference} onChangeText={(v) => setF({ ...f, reference: v })} />
      <Input onSubmitEditing={enter} label="Date du paiement (jj/mm/aaaa)" keyboardType="number-pad" value={f.date} onChangeText={(v) => setF({ ...f, date: maskDate(v) })} error={badDate ? 'Date impossible ou à venir' : undefined} />
      <Input onSubmitEditing={enter} label="Nom de la personne qui a payé" value={f.payer} onChangeText={(v) => setF({ ...f, payer: v })} />
      <T v="tiny">La référence est vérifiée sur le relevé bancaire : une référence déjà utilisée ou introuvable sera refusée.</T>
      {error && <ErrorBox message={error} />}
      <Button label="Déclarer" icon={Send} busy={busy} disabled={!f.reference.trim() || !Number(f.amount) || !date || badDate} onPress={save} />
    </>
  );
}
