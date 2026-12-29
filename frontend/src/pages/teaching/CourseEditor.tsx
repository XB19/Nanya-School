import { ArrowLeft, Dumbbell, Pencil, PlusCircle, Save, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type {
  CourseDetail, CourseSummary, Difficulty, Exercise, LessonDetail, LessonSummary, Level, ResourceType, Subject,
} from '../../api/types';
import { Badge, Card, Empty, ErrorBox, Field, Loader, Modal, PageHeader } from '../../components/ui';
import { seriesOf } from '../../utils/series';

export default function CourseEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [levels, setLevels] = useState<Level[]>([]);
  const back = `/teaching/courses${(useLocation().state as { filters?: string } | null)?.filters ?? ''}`;
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [detail, setDetail] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', description: '', coverImageUrl: '', subjectId: '', levelId: '', series: '', published: false });
  const [lessonModal, setLessonModal] = useState<LessonSummary | 'new' | null>(null);
  const [exerciseLesson, setExerciseLesson] = useState<LessonSummary | null>(null);
  const [resForm, setResForm] = useState({ title: '', type: 'LINK' as ResourceType, url: '' });

  const load = async () => {
    if (!id) return;
    const d = await api.get<CourseDetail>(`/api/courses/${id}`);
    setDetail(d);
    const c = d.course;
    setForm({ title: c.title, description: c.description ?? '', coverImageUrl: c.coverImageUrl ?? '',
      subjectId: String(c.subject.id), levelId: String(c.level.id), series: c.series ?? '', published: c.published });
  };

  useEffect(() => {
    api.get<Level[]>('/api/levels').then(setLevels).catch(() => {});
    api.get<Subject[]>('/api/subjects').then(setSubjects).catch(() => {});
    load().catch((e) => setError(e.message)).finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const body = { ...form, subjectId: Number(form.subjectId), levelId: Number(form.levelId), series: form.series || undefined, coverImageUrl: form.coverImageUrl || undefined };
      if (id) {
        await api.put<CourseSummary>(`/api/courses/${id}`, body);
        await load();
        setMsg('Cours enregistré.');
      } else {
        const c = await api.post<CourseSummary>('/api/courses', body);
        navigate(`/teaching/courses/${c.id}`, { replace: true });
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Erreur'); }
  };

  const removeCourse = async () => {
    if (!window.confirm('Supprimer définitivement ce cours ?')) return;
    await api.del(`/api/courses/${id}`);
    navigate(back);
  };
  const removeLesson = async (l: LessonSummary) => {
    if (!window.confirm(`Supprimer la leçon « ${l.title} » ?`)) return;
    await api.del(`/api/lessons/${l.id}`);
    load();
  };
  const addResource = async (e: FormEvent) => {
    e.preventDefault();
    await api.post(`/api/courses/${id}/resources`, resForm);
    setResForm({ title: '', type: 'LINK', url: '' });
    load();
  };

  if (loading) return <Loader />;

  const series = seriesOf(levels, form.levelId);

  return (
    <>
      <Link to={back} className="link row mb-2"><ArrowLeft size={16} /> Gérer les cours</Link>
      <PageHeader title={id ? 'Modifier le cours' : 'Nouveau cours'}
        actions={id && <><Link to={`/courses/${id}`} className="btn btn-outline">Voir le cours</Link>
          <button className="btn btn-danger" onClick={removeCourse}><Trash2 /> Supprimer</button></>} />

      <div className="grid grid-main-r">
        <div className="stack" style={{ gap: 22 }}>
          <Card title="Informations">
            <form className="stack" onSubmit={save}>
              {error && <ErrorBox message={error} />}
              <div className="form-grid">
                <Field label="Titre" full><input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
                <Field label="Matière">
                  <select className="select" required value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
                    <option value="">Choisir…</option>{subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </Field>
                <Field label="Niveau">
                  <select className="select" required value={form.levelId} onChange={(e) => setForm({ ...form, levelId: e.target.value, series: '' })}>
                    <option value="">Choisir…</option>{levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </Field>
                {series.length > 0 && (
                  <Field label="Série">
                    <select className="select" value={form.series} onChange={(e) => setForm({ ...form, series: e.target.value })}>
                      <option value="">Toutes les séries</option>{series.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                )}
                <Field label="Description" full><textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
                <Field label="Image de couverture (URL, facultatif)" full><input className="input" value={form.coverImageUrl} onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })} /></Field>
              </div>
              <label className="checkbox"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} /> Publié (visible par les élèves)</label>
              {msg && <div className="alert success">{msg}</div>}
              <div><button className="btn btn-primary"><Save /> {id ? 'Enregistrer' : 'Créer le cours'}</button></div>
            </form>
          </Card>

          {detail && (
            <Card title="Leçons" action={<button className="btn btn-primary btn-sm" onClick={() => setLessonModal('new')}><PlusCircle /> Ajouter une leçon</button>}>
              {detail.lessons.length === 0 ? <Empty title="Aucune leçon" /> : detail.lessons.map((l, i) => (
                <div key={l.id} className="list-item with-actions">
                  <span className="lesson-num current">{i + 1}</span>
                  <div style={{ flex: 1 }}>
                    <div className="list-title">{l.title}</div>
                    <div className="list-sub">{l.summary ?? ''}{l.durationMinutes ? ` · ${l.durationMinutes} min` : ''}</div>
                  </div>
                  <div className="row actions">
                    <button className="btn btn-ghost btn-sm" onClick={() => setExerciseLesson(l)}><Dumbbell /> Exercices</button>
                    <button className="btn btn-ghost btn-sm" aria-label="Modifier la leçon" onClick={() => setLessonModal(l)}><Pencil /></button>
                    <button className="btn btn-ghost btn-sm" aria-label="Supprimer la leçon" onClick={() => removeLesson(l)}><Trash2 /></button>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>

        {detail && (
          <div className="stack" style={{ gap: 22 }}>
            <Card title="Évaluations">
              <p className="small muted">Créez un quiz ou un test rattaché à ce cours.</p>
              <Link to={`/teaching/assessments/new?courseId=${id}`} className="btn btn-outline btn-block mt-2"><PlusCircle /> Nouvelle évaluation</Link>
            </Card>
            <Card title="Ressources">
              {detail.resources.map((r) => (
                <div key={r.id} className="list-item">
                  <div style={{ flex: 1 }}><div className="list-title">{r.title}</div><div className="list-sub">{r.type} · {r.url}</div></div>
                  <button className="btn btn-ghost btn-sm" onClick={async () => { await api.del(`/api/resources/${r.id}`); load(); }}><Trash2 /></button>
                </div>
              ))}
              <form className="stack mt-2" onSubmit={addResource}>
                <input className="input" required placeholder="Titre" value={resForm.title} onChange={(e) => setResForm({ ...resForm, title: e.target.value })} />
                <div className="row">
                  <select className="select" style={{ width: 120 }} value={resForm.type} onChange={(e) => setResForm({ ...resForm, type: e.target.value as ResourceType })}>
                    {['LINK', 'PDF', 'VIDEO', 'AUDIO', 'IMAGE', 'DOCUMENT'].map((t) => <option key={t}>{t}</option>)}
                  </select>
                  <input className="input" required placeholder="https://…" value={resForm.url} onChange={(e) => setResForm({ ...resForm, url: e.target.value })} />
                </div>
                <button className="btn btn-outline btn-sm"><PlusCircle /> Ajouter la ressource</button>
              </form>
            </Card>
          </div>
        )}
      </div>

      {lessonModal && id && (
        <LessonModal courseId={id} lesson={lessonModal === 'new' ? null : lessonModal}
          onClose={() => setLessonModal(null)} onSaved={() => { setLessonModal(null); load(); }} />
      )}
      {exerciseLesson && <ExercisesModal lesson={exerciseLesson} onClose={() => setExerciseLesson(null)} />}
    </>
  );
}

function LessonModal({ courseId, lesson, onClose, onSaved }: {
  courseId: string; lesson: LessonSummary | null; onClose: () => void; onSaved: () => void;
}) {
  const [form, setForm] = useState({ title: lesson?.title ?? '', summary: lesson?.summary ?? '', content: '', videoUrl: '', durationMinutes: lesson?.durationMinutes ? String(lesson.durationMinutes) : '' });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lesson) api.get<LessonDetail>(`/api/lessons/${lesson.id}`).then((d) =>
      setForm((f) => ({ ...f, content: d.content ?? '', videoUrl: d.videoUrl ?? '' }))).catch(() => {});
  }, [lesson]);

  const save = async () => {
    try {
      const body = { ...form, durationMinutes: form.durationMinutes ? Number(form.durationMinutes) : undefined, videoUrl: form.videoUrl || undefined };
      if (lesson) await api.put(`/api/lessons/${lesson.id}`, { ...body, position: lesson.position });
      else await api.post(`/api/courses/${courseId}/lessons`, body);
      onSaved();
    } catch (e) { setError(e instanceof Error ? e.message : 'Erreur'); }
  };

  return (
    <Modal title={lesson ? 'Modifier la leçon' : 'Nouvelle leçon'} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Annuler</button><button className="btn btn-primary" disabled={!form.title} onClick={save}><Save /> Enregistrer</button></>}>
      <div className="stack">
        {error && <ErrorBox message={error} />}
        <Field label="Titre"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Résumé"><input className="input" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
        <Field label="Contenu (Markdown : # titre, **gras**, - liste…)">
          <textarea className="textarea" style={{ minHeight: 220, fontFamily: 'monospace' }} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
        </Field>
        <div className="form-grid">
          <Field label="Vidéo (URL)"><input className="input" value={form.videoUrl} onChange={(e) => setForm({ ...form, videoUrl: e.target.value })} /></Field>
          <Field label="Durée (min)"><input className="input" type="number" min={1} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} /></Field>
        </div>
      </div>
    </Modal>
  );
}

function ExercisesModal({ lesson, onClose }: { lesson: LessonSummary; onClose: () => void }) {
  const [list, setList] = useState<Exercise[]>([]);
  const empty = { title: '', statement: '', hint: '', solution: '', difficulty: 'MOYEN' as Difficulty };
  const [form, setForm] = useState(empty);
  const load = () => api.get<LessonDetail>(`/api/lessons/${lesson.id}`).then((d) => setList(d.exercises));
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [lesson.id]);

  const add = async () => {
    await api.post(`/api/lessons/${lesson.id}/exercises`, form);
    setForm(empty);
    load();
  };

  return (
    <Modal title={`Exercices · ${lesson.title}`} onClose={onClose}>
      {list.map((ex) => (
        <div key={ex.id} className="list-item">
          <div style={{ flex: 1 }}><div className="list-title">{ex.title} <Badge tone="neutral">{ex.difficulty.toLowerCase()}</Badge></div><div className="list-sub">{ex.statement}</div></div>
          <button className="btn btn-ghost btn-sm" onClick={async () => { await api.del(`/api/exercises/${ex.id}`); load(); }}><Trash2 /></button>
        </div>
      ))}
      <div className="stack mt-3">
        <div className="eyebrow">Ajouter un exercice</div>
        <div className="form-grid">
          <Field label="Titre"><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Difficulté">
            <select className="select" value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as Difficulty })}>
              <option value="FACILE">Facile</option><option value="MOYEN">Moyen</option><option value="DIFFICILE">Difficile</option>
            </select>
          </Field>
        </div>
        <Field label="Énoncé"><textarea className="textarea" value={form.statement} onChange={(e) => setForm({ ...form, statement: e.target.value })} /></Field>
        <Field label="Indice"><input className="input" value={form.hint} onChange={(e) => setForm({ ...form, hint: e.target.value })} /></Field>
        <Field label="Solution"><textarea className="textarea" value={form.solution} onChange={(e) => setForm({ ...form, solution: e.target.value })} /></Field>
        <div><button className="btn btn-primary" disabled={!form.title || !form.statement} onClick={add}><PlusCircle /> Ajouter</button></div>
      </div>
    </Modal>
  );
}
