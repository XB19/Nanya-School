import { Pencil, PlusCircle, Trash2, Wallet } from 'lucide-react';
import { useState } from 'react';
import { api } from '../../api/client';
import type { FeeSchedule, Level } from '../../api/types';
import { useUser } from '../../auth/AuthContext';
import { Card, ErrorBox, Field, Loader, Modal, Table } from '../../components/ui';
import { currentAcademicYear, fmtDate, fmtMoney } from '../../utils/format';
import { useFinanceSettings } from '../../utils/useCurrency';
import { useFetch } from '../../utils/useFetch';

/** Barèmes des frais de scolarité par niveau, découpés en tranches avec date limite. */
export default function FeeSchedules() {
  const user = useUser();
  const canEdit = user.role === 'ADMIN';
  const { currency } = useFinanceSettings();
  const levels = useFetch(() => api.get<Level[]>('/api/levels'));
  const schedules = useFetch(() => api.get<FeeSchedule[]>('/api/finance/fee-schedules'));
  const [editing, setEditing] = useState<{ level: Level; schedule?: FeeSchedule } | null>(null);

  if (levels.loading || schedules.loading) return <Loader />;
  if (schedules.error) return <ErrorBox message={schedules.error} onRetry={schedules.reload} />;
  const byLevel = new Map((schedules.data ?? []).map((s) => [s.levelId, s]));

  const remove = async (s: FeeSchedule) => {
    if (!window.confirm(`Supprimer le barème ${s.label} ?`)) return;
    await api.del(`/api/finance/fee-schedules/${s.id}`);
    schedules.reload();
  };

  return (
    <>
      <p className="small muted mb-3">Année {currentAcademicYear()} · les frais sont fixés par décision de la direction. Les paiements couvrent les tranches dans l'ordre ; une tranche dont la date limite est passée et qui n'est pas couverte compte dans les arriérés.</p>
      <Card>
        <Table>
          <thead><tr><th>Niveau</th><th className="num">Total</th><th>Tranches</th><th>Décision</th><th /></tr></thead>
          <tbody>
            {levels.data?.map((l) => {
              const s = byLevel.get(l.id);
              return (
                <tr key={l.id}>
                  <td className="strong">{l.name}</td>
                  <td className="num strong">{s ? fmtMoney(s.totalAmount, currency) : <span className="muted">—</span>}</td>
                  <td className="small stacked">{s ? s.installments.map((i) => <div key={i.id}>{i.label} : <span className="strong">{fmtMoney(i.amount, currency)}</span> <span className="muted">avant le {fmtDate(i.dueDate)}</span></div>) : <span className="muted">Aucun barème</span>}</td>
                  <td className="small muted">{s?.decisionReference ?? '—'}</td>
                  <td className="num">
                    {canEdit && (s ? (
                      <div className="row" style={{ justifyContent: 'flex-end', gap: 4 }}>
                        <button className="icon-btn" title="Modifier" onClick={() => setEditing({ level: l, schedule: s })}><Pencil size={16} /></button>
                        <button className="icon-btn" title="Supprimer" onClick={() => remove(s)}><Trash2 size={16} /></button>
                      </div>
                    ) : <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ level: l })}><PlusCircle /> Définir</button>)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      </Card>
      {editing && <ScheduleModal level={editing.level} schedule={editing.schedule} currency={currency} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); schedules.reload(); }} />}
    </>
  );
}

function ScheduleModal({ level, schedule, currency, onClose, onSaved }: { level: Level; schedule?: FeeSchedule; currency: string; onClose: () => void; onSaved: () => void }) {
  const y = Number(currentAcademicYear().slice(0, 4));
  const [label, setLabel] = useState(schedule?.label ?? `Frais de scolarité ${level.name}`);
  const [decision, setDecision] = useState(schedule?.decisionReference ?? '');
  const [rows, setRows] = useState(schedule?.installments.map((i) => ({ label: i.label, amount: String(i.amount), dueDate: i.dueDate })) ?? [
    { label: '1re tranche (inscription)', amount: '', dueDate: `${y}-10-15` },
    { label: '2e tranche', amount: '', dueDate: `${y + 1}-01-15` },
    { label: '3e tranche', amount: '', dueDate: `${y + 1}-03-31` },
  ]);
  const [error, setError] = useState<string | null>(null);
  const total = rows.reduce((n, r) => n + (Number(r.amount) || 0), 0);
  const set = (i: number, k: 'label' | 'amount' | 'dueDate', v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const save = async () => {
    setError(null);
    const body = { label, levelId: level.id, totalAmount: total, decisionReference: decision || undefined, installments: rows.map((r) => ({ label: r.label, amount: Number(r.amount), dueDate: r.dueDate })) };
    try {
      if (schedule) await api.put(`/api/finance/fee-schedules/${schedule.id}`, body); else await api.post('/api/finance/fee-schedules', body);
      onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };
  return (
    <Modal title={`Barème · ${level.name}`} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={!total || rows.some((r) => !r.label || !Number(r.amount) || !r.dueDate)} onClick={save}>Enregistrer</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="form-grid mb-3">
        <Field label="Libellé"><input className="input" value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
        <Field label="Décision fixant les frais"><input className="input" placeholder="Ex. Décision n° 2026-014" value={decision} onChange={(e) => setDecision(e.target.value)} /></Field>
      </div>
      <Table>
        <thead><tr><th>Tranche</th><th>Montant ({currency})</th><th>Date limite</th><th /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="stacked"><input className="input" value={r.label} onChange={(e) => set(i, 'label', e.target.value)} /></td>
              <td className="stacked"><input className="input" type="number" min={1} value={r.amount} onChange={(e) => set(i, 'amount', e.target.value)} /></td>
              <td className="stacked"><input className="input" type="date" value={r.dueDate} onChange={(e) => set(i, 'dueDate', e.target.value)} /></td>
              <td>{rows.length > 1 && <button className="icon-btn" onClick={() => setRows(rows.filter((_, j) => j !== i))}><Trash2 size={15} /></button>}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className="row between mt-2">
        <button className="btn btn-ghost btn-sm" onClick={() => setRows([...rows, { label: `${rows.length + 1}e tranche`, amount: '', dueDate: rows[rows.length - 1]?.dueDate ?? '' }])}><PlusCircle /> Ajouter une tranche</button>
        <span className="strong"><Wallet size={15} /> Total : {fmtMoney(total, currency)}</span>
      </div>
    </Modal>
  );
}
