import { useLocalSearchParams } from 'expo-router';
import { Printer } from 'lucide-react-native';
import { Button, Card, ErrorBox, Loader, Notice, Row, Screen, T } from '../../components/ui';
import { useApi } from '../../lib/cache';
import { fmtDate, fmtDateTime, fmtMoney, methodLabel } from '../../lib/format';
import { esc, printPage } from '../../lib/print';
import type { FinanceSettings, Payment } from '../../lib/types';

export default function ReceiptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: p, error, reload } = useApi<Payment>(`/api/payments/${id}`);
  const settings = useApi<FinanceSettings>('/api/finance/settings');
  if (error) return <Screen title="Reçu"><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!p) return <Screen title="Reçu"><Loader /></Screen>;
  if (p.status !== 'VALIDE') return <Screen title="Reçu"><Notice tone="warning">Ce paiement n'est pas encore confirmé : le reçu sera disponible après vérification.</Notice></Screen>;
  const amount = fmtMoney(p.amount, settings.data?.currency);
  const lines = ([
    ['Élève', p.studentName], ['Classe', p.schoolClassName ?? p.levelName], ['Année scolaire', p.academicYear], ['Objet', 'Frais de scolarité'],
    ['Mode de paiement', methodLabel[p.method]], ['Référence', p.reference], ['Date du paiement', fmtDate(p.paymentDate)], ['Payé par', p.payerName],
    ['Confirmé le', `${fmtDateTime(p.validatedAt)}${p.validatedByName ? ` par ${p.validatedByName}` : ''}`],
  ] as [string, string | undefined][]).filter((l) => l[1]);
  const print = () => printPage('Reçu de paiement', `<h1>Reçu de paiement</h1><p>${esc(p.receiptNumber)}</p><div class="big">${esc(amount)}</div>
    <table>${lines.map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table><p>Paiement vérifié par le service financier.</p>`).catch(() => {});
  return (
    <Screen title="Reçu">
      <Card>
        <T v="eyebrow">Reçu de paiement</T><T v="section">{p.receiptNumber}</T>
        <T v="big" style={{ fontSize: 34, marginVertical: 10 }}>{amount}</T>
        {lines.map(([k, v]) => <Row key={k} between style={{ paddingVertical: 9, borderTopWidth: 1, borderTopColor: '#eef1f4' }}><T v="small">{k}</T><T v="item" style={{ flex: 1, textAlign: 'right' }}>{v}</T></Row>)}
      </Card>
      <Button label="Imprimer ou enregistrer en PDF" kind="outline" icon={Printer} onPress={print} />
    </Screen>
  );
}
