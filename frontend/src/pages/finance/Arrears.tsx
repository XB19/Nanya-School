import { BellRing, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, qs } from '../../api/client';
import type { ArrearsRow, SchoolClass } from '../../api/types';
import { Card, Empty, ErrorBox, Loader } from '../../components/ui';
import { fmtDate, fmtMoney } from '../../utils/format';
import { useFinanceSettings } from '../../utils/useCurrency';
import { useFetch } from '../../utils/useFetch';

/** Élèves ayant des tranches échues non réglées, avec relance (notification élève + parents). */
export default function Arrears() {
  const { currency } = useFinanceSettings();
  const navigate = useNavigate();
  const [classId, setClassId] = useState('');
  const classes = useFetch(() => api.get<SchoolClass[]>('/api/classes'));
  const { data, loading, error, reload } = useFetch(() => api.get<ArrearsRow[]>(`/api/finance/arrears${qs({ schoolClassId: classId })}`), [classId]);
  const [msg, setMsg] = useState<string | null>(null);
  const total = (data ?? []).reduce((n, r) => n + r.overdue, 0);

  const remind = async (ids?: number[]) => {
    const n = ids ? 1 : data?.length ?? 0;
    if (!window.confirm(`Envoyer un rappel à ${n} élève(s) et à leurs parents ?`)) return;
    const r = await api.post<{ reminded: number }>('/api/finance/arrears/remind', { studentIds: ids ?? data?.map((x) => x.studentId) });
    setMsg(`${r.reminded} rappel(s) envoyé(s).`);
  };

  return (
    <>
      <div className="row between wrap mb-3">
        <div className="filters">
          <select className="select" value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Toutes les classes</option>{classes.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <span className="small muted">{data?.length ?? 0} élève(s) · <span className="strong">{fmtMoney(total, currency)}</span> échus non réglés</span>
        </div>
        <button className="btn btn-primary" disabled={!data?.length} onClick={() => remind()}><BellRing /> Relancer tous</button>
      </div>
      {msg && <div className="alert success mb-3">{msg}</div>}
      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data?.length ? <Empty title="Aucun retard de paiement" icon={<CheckCircle2 />} /> : (
          <table className="table">
            <thead><tr><th>Élève</th><th>Parents</th><th className="num">Échu non réglé</th><th className="num">Payé</th><th className="num">En attente</th><th className="num">Reste de l'année</th><th>Dernier paiement</th><th /></tr></thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.studentId} className="clickable" onClick={() => navigate(`/finance/students/${r.studentId}`)}>
                  <td><div className="strong">{r.studentName}</div><div className="tiny muted">{r.schoolClassName ?? r.levelName}</div></td>
                  <td className="small">{r.parentNames || <span className="muted">Aucun parent rattaché</span>}<div className="tiny muted">{r.parentPhones}</div></td>
                  <td className="num strong" style={{ color: 'var(--danger)' }}>{fmtMoney(r.overdue, currency)}</td>
                  <td className="num">{fmtMoney(r.paid, currency)}</td>
                  <td className="num">{r.pending ? fmtMoney(r.pending, currency) : '—'}</td>
                  <td className="num">{fmtMoney(r.balance, currency)}</td>
                  <td>{r.lastPaymentDate ? fmtDate(r.lastPaymentDate) : <span className="muted">Aucun</span>}</td>
                  <td className="num"><button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); remind([r.studentId]); }}><BellRing /> Relancer</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
