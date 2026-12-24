import { UserPlus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, HttpError } from '../api/client';
import type { Level } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import SchoolSelect from '../components/SchoolSelect';
import { ErrorBox, Field } from '../components/ui';
import { seriesOf } from '../utils/series';
import AuthHero from './AuthHero';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [levels, setLevels] = useState<Level[]>([]);
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', phone: '', role: 'STUDENT', levelId: '', series: '', birthDate: '', schoolCode: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => { api.get<Level[]>('/api/levels').then(setLevels).catch(() => {}); }, []);

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});
    try {
      await register({
        ...form,
        phone: form.phone || undefined,
        birthDate: form.birthDate || undefined,
        levelId: form.role === 'STUDENT' && form.levelId ? Number(form.levelId) : undefined,
        series: (form.role === 'STUDENT' && form.series) || undefined,
      });
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof HttpError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setError(err instanceof Error ? err.message : 'Inscription impossible');
    } finally {
      setBusy(false);
    }
  };

  const series = seriesOf(levels, form.levelId);

  return (
    <div className="auth">
      <AuthHero />
      <div className="auth-card">
        <h1 className="page-title" style={{ fontSize: 28 }}>Créer un compte</h1>
        <p className="page-sub mb-3">Rejoignez NANYA SCHOOL en quelques secondes.</p>
        <form onSubmit={submit} className="stack">
          {error && <ErrorBox message={error} />}
          <div className="tabs">
            <button type="button" className={`tab ${form.role === 'STUDENT' ? 'active' : ''}`} onClick={() => setForm({ ...form, role: 'STUDENT' })}>Je suis élève</button>
            <button type="button" className={`tab ${form.role === 'PARENT' ? 'active' : ''}`} onClick={() => setForm({ ...form, role: 'PARENT' })}>Je suis parent</button>
          </div>
          <Field label="Établissement" error={fieldErrors.schoolCode}>
            <SchoolSelect value={form.schoolCode} onChange={(schoolCode) => setForm((f) => ({ ...f, schoolCode }))} />
          </Field>
          <div className="form-grid">
            <Field label="Prénom" error={fieldErrors.firstName}><input className="input" required value={form.firstName} onChange={set('firstName')} /></Field>
            <Field label="Nom" error={fieldErrors.lastName}><input className="input" required value={form.lastName} onChange={set('lastName')} /></Field>
            <Field label="Email" error={fieldErrors.email} full><input className="input" type="email" required value={form.email} onChange={set('email')} /></Field>
            <Field label="Mot de passe (6 caractères min.)" error={fieldErrors.password}><input className="input" type="password" required minLength={6} value={form.password} onChange={set('password')} /></Field>
            <Field label="Téléphone"><input className="input" value={form.phone} onChange={set('phone')} /></Field>
            {form.role === 'STUDENT' && (
              <>
                <Field label="Niveau">
                  <select className="select" required value={form.levelId} onChange={(e) => setForm({ ...form, levelId: e.target.value, series: '' })}>
                    <option value="">Choisir…</option>
                    {levels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </Field>
                {series.length > 0 && (
                  <Field label="Série" error={fieldErrors.series}>
                    <select className="select" required value={form.series} onChange={set('series')}>
                      <option value="">Choisir…</option>
                      {series.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                )}
                <Field label="Date de naissance"><input className="input" type="date" value={form.birthDate} onChange={set('birthDate')} /></Field>
              </>
            )}
          </div>
          {form.role === 'PARENT' && (
            <div className="alert info">Après l'inscription, l'établissement rattachera votre compte à celui de vos enfants.</div>
          )}
          <button className="btn btn-primary btn-block" disabled={busy}><UserPlus /> {busy ? 'Création…' : 'Créer mon compte'}</button>
        </form>
        <p className="small muted mt-3">Déjà inscrit ? <Link className="link" to="/login">Se connecter</Link></p>
      </div>
    </div>
  );
}
