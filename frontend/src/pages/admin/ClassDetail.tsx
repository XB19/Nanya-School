import { ArrowLeft, Pencil, PlusCircle, Trash2, UserMinus, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { DayOfWeek, Level, ScheduleSlot, SchoolClass, Subject, User } from '../../api/types';
import Timetable from '../../components/Timetable';
import { Avatar, Card, Empty, ErrorBox, Field, Loader, Modal, PageHeader } from '../../components/ui';
import { DAYS, dayLabel } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

/** Fiche d'une classe : élèves et emploi du temps (avec contrôle des conflits côté serveur). */
export default function ClassDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const cls = useFetch(() => api.get<SchoolClass>(`/api/classes/${id}`), [id]);
  const students = useFetch(() => api.get<User[]>(`/api/classes/${id}/students`), [id]);
  const slots = useFetch(() => api.get<ScheduleSlot[]>(`/api/classes/${id}/timetable`), [id]);
  const [editing, setEditing] = useState(false);
  const [slotModal, setSlotModal] = useState<ScheduleSlot | 'new' | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (cls.loading) return <Loader />;
  if (cls.error || !cls.data) return <ErrorBox message={cls.error ?? 'Erreur'} onRetry={cls.reload} />;
  const c = cls.data;

  const remove = async (s: User) => {
    if (!window.confirm(`Retirer ${s.firstName} ${s.lastName} de la ${c.name} ?`)) return;
    await api.del(`/api/classes/${c.id}/students/${s.id}`);
    students.reload(); cls.reload();
  };
  const deleteClass = async () => {
    if (!window.confirm(`Supprimer la classe ${c.name} et son emploi du temps ?`)) return;
    try { await api.del(`/api/classes/${c.id}`); navigate('/admin/school?tab=classes'); } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };

  return (
    <>
      <Link to="/admin/school?tab=classes" className="link row mb-2"><ArrowLeft size={16} /> Classes</Link>
      <PageHeader title={c.name} subtitle={`${c.levelName} · ${c.academicYear}${c.mainTeacherName ? ` · Prof. principal : ${c.mainTeacherName}` : ''}${c.room ? ` · ${c.room}` : ''}`}
        actions={<>
          <button className="btn btn-outline" onClick={() => setEditing(true)}><Pencil /> Modifier</button>
          <button className="btn btn-danger" onClick={deleteClass}><Trash2 /> Supprimer</button>
        </>} />
      {error && <div className="mb-3"><ErrorBox message={error} /></div>}
      <div className="grid grid-main-r">
        <Card title="Emploi du temps" action={<button className="btn btn-primary btn-sm" onClick={() => setSlotModal('new')}><PlusCircle /> Ajouter un cours</button>}>
          {slots.loading ? <Loader /> : <Timetable slots={slots.data ?? []} onSlotClick={(s) => setSlotModal(s)} emptyText="Aucun cours : ajoutez les créneaux de la semaine" />}
          {!!slots.data?.length && <p className="tiny muted mt-2">Cliquez sur un cours pour le modifier ou le supprimer.</p>}
        </Card>
        <Card title={`Élèves (${students.data?.length ?? 0}${c.capacity ? ` / ${c.capacity}` : ''})`} action={<button className="btn btn-ghost btn-sm" onClick={() => setAdding(true)}><UserPlus /> Ajouter</button>}>
          {students.loading ? <Loader /> : !students.data?.length ? <Empty title="Aucun élève" /> : (
            <div className="stack" style={{ gap: 4 }}>
              {students.data.map((s) => (
                <div key={s.id} className="row between list-item" style={{ cursor: 'default' }}>
                  <div className="row"><Avatar first={s.firstName} last={s.lastName} size="sm" /><div><div className="strong">{s.lastName} {s.firstName}</div><div className="tiny muted">{s.email}</div></div></div>
                  <button className="icon-btn" title="Retirer de la classe" onClick={() => remove(s)}><UserMinus size={16} /></button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
      {editing && <ClassModal existing={c} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); cls.reload(); }} />}
      {slotModal && <SlotModal cls={c} slot={slotModal === 'new' ? undefined : slotModal} onClose={() => setSlotModal(null)} onSaved={() => { setSlotModal(null); slots.reload(); cls.reload(); }} />}
      {adding && <AddStudentModal cls={c} onClose={() => setAdding(false)} onAdded={() => { students.reload(); cls.reload(); }} />}
    </>
  );
}

export function ClassModal({ existing, onClose, onSaved }: { existing?: SchoolClass; onClose: () => void; onSaved: (c: SchoolClass) => void }) {
  const levels = useFetch(() => api.get<Level[]>('/api/levels'));
  const teachers = useFetch(() => api.get<User[]>('/api/users?role=TEACHER'));
  const [form, setForm] = useState({
    name: existing?.name ?? '', levelId: String(existing?.levelId ?? ''), room: existing?.room ?? '',
    mainTeacherId: String(existing?.mainTeacherId ?? ''), capacity: String(existing?.capacity ?? ''),
  });
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setError(null);
    const body = { name: form.name, levelId: Number(form.levelId), room: form.room || undefined, mainTeacherId: form.mainTeacherId ? Number(form.mainTeacherId) : undefined, capacity: form.capacity ? Number(form.capacity) : undefined };
    try {
      onSaved(existing ? await api.put<SchoolClass>(`/api/classes/${existing.id}`, body) : await api.post<SchoolClass>('/api/classes', body));
    } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };
  return (
    <Modal title={existing ? `Modifier ${existing.name}` : 'Nouvelle classe'} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={!form.name || !form.levelId} onClick={save}>Enregistrer</button></>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="form-grid">
        <Field label="Nom de la classe"><input className="input" placeholder="Ex. 6e A" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Niveau">
          <select className="select" value={form.levelId} onChange={(e) => setForm({ ...form, levelId: e.target.value })}>
            <option value="">Choisir…</option>{levels.data?.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </Field>
        <Field label="Professeur principal">
          <select className="select" value={form.mainTeacherId} onChange={(e) => setForm({ ...form, mainTeacherId: e.target.value })}>
            <option value="">Aucun</option>{teachers.data?.map((t) => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}
          </select>
        </Field>
        <Field label="Salle"><input className="input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></Field>
        <Field label="Effectif maximum"><input className="input" type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function SlotModal({ cls, slot, onClose, onSaved }: { cls: SchoolClass; slot?: ScheduleSlot; onClose: () => void; onSaved: () => void }) {
  const subjects = useFetch(() => api.get<Subject[]>('/api/subjects'));
  const teachers = useFetch(() => api.get<User[]>('/api/users?role=TEACHER'));
  const [form, setForm] = useState({
    dayOfWeek: (slot?.dayOfWeek ?? 'MONDAY') as DayOfWeek, startTime: slot?.startTime.slice(0, 5) ?? '07:30',
    endTime: slot?.endTime.slice(0, 5) ?? '09:30', subjectId: String(slot?.subjectId ?? ''),
    teacherId: String(slot?.teacherId ?? ''), room: slot && slot.room !== cls.room ? slot.room ?? '' : '',
  });
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    setError(null);
    const body = { schoolClassId: cls.id, dayOfWeek: form.dayOfWeek, startTime: form.startTime, endTime: form.endTime, subjectId: Number(form.subjectId), teacherId: form.teacherId ? Number(form.teacherId) : undefined, room: form.room || undefined };
    try {
      if (slot) await api.put(`/api/schedule-slots/${slot.id}`, body); else await api.post('/api/schedule-slots', body);
      onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };
  const remove = async () => {
    if (!slot || !window.confirm('Supprimer ce cours de l\'emploi du temps (et son historique d\'appel) ?')) return;
    await api.del(`/api/schedule-slots/${slot.id}`);
    onSaved();
  };
  return (
    <Modal title={slot ? 'Modifier le cours' : `Ajouter un cours · ${cls.name}`} onClose={onClose}
      footer={<>
        {slot && <button className="btn btn-danger" style={{ marginRight: 'auto' }} onClick={remove}><Trash2 /> Supprimer</button>}
        <button className="btn btn-outline" onClick={onClose}>Annuler</button>
        <button className="btn btn-primary" disabled={!form.subjectId} onClick={save}>Enregistrer</button>
      </>}>
      {error && <div className="mb-2"><ErrorBox message={error} /></div>}
      <div className="form-grid">
        <Field label="Jour">
          <select className="select" value={form.dayOfWeek} onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value as DayOfWeek })}>
            {DAYS.map((d) => <option key={d} value={d}>{dayLabel[d]}</option>)}
          </select>
        </Field>
        <Field label="Matière">
          <select className="select" value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
            <option value="">Choisir…</option>{subjects.data?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Début"><input className="input" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} /></Field>
        <Field label="Fin"><input className="input" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} /></Field>
        <Field label="Enseignant">
          <select className="select" value={form.teacherId} onChange={(e) => setForm({ ...form, teacherId: e.target.value })}>
            <option value="">Non affecté</option>{teachers.data?.map((t) => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}
          </select>
        </Field>
        <Field label={`Salle (par défaut : ${cls.room ?? '—'})`}><input className="input" value={form.room} onChange={(e) => setForm({ ...form, room: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}

function AddStudentModal({ cls, onClose, onAdded }: { cls: SchoolClass; onClose: () => void; onAdded: () => void }) {
  const [all, setAll] = useState<User[]>([]);
  const [studentId, setStudentId] = useState('');
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  useEffect(() => { api.get<User[]>('/api/users?role=STUDENT').then(setAll).catch(() => {}); }, []);
  const candidates = all.filter((s) => s.schoolClassId !== cls.id)
    .sort((a, b) => Number(b.levelId === cls.levelId) - Number(a.levelId === cls.levelId) || a.lastName.localeCompare(b.lastName));
  const add = async () => {
    try {
      await api.post(`/api/classes/${cls.id}/students/${studentId}`);
      const s = all.find((x) => String(x.id) === studentId);
      setAll(all.map((x) => (String(x.id) === studentId ? { ...x, schoolClassId: cls.id } : x)));
      setStudentId('');
      setMsg({ tone: 'success', text: `${s?.firstName} ${s?.lastName} ajouté(e) à la ${cls.name}.` });
      onAdded();
    } catch (e) { setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Erreur' }); }
  };
  return (
    <Modal title={`Ajouter un élève · ${cls.name}`} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Fermer</button><button className="btn btn-primary" disabled={!studentId} onClick={add}><UserPlus /> Ajouter</button></>}>
      <div className="stack">
        <Field label="Élève">
          <select className="select" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Choisir…</option>
            {candidates.map((s) => <option key={s.id} value={s.id}>{s.lastName} {s.firstName} · {s.levelName ?? 'sans niveau'}{s.schoolClassName ? ` (actuellement en ${s.schoolClassName})` : ''}</option>)}
          </select>
        </Field>
        <p className="tiny muted">Le niveau de l'élève devient celui de la classe ({cls.levelName}).</p>
        {msg && <div className={`alert ${msg.tone}`}>{msg.text}</div>}
      </div>
    </Modal>
  );
}
