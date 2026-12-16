import { LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ErrorBox, Field } from '../components/ui';
import AuthHero from './AuthHero';

const DEMO = [
  { label: 'Élève', email: 'eleve@nanya.school' },
  { label: 'Parent', email: 'parent@nanya.school' },
  { label: 'Enseignant', email: 'prof@nanya.school' },
  { label: 'Admin', email: 'admin@nanya.school' },
  { label: 'Service financier', email: 'comptable@nanya.school' },
  { label: 'Enseignant 2', email: 'prof2@nanya.school' },
  { label: 'Admin · Lycée L\'Espoir', email: 'admin@espoir.school' },
  { label: 'Élève · Lycée L\'Espoir', email: 'eleve@espoir.school' },
  { label: 'Plateforme NANYA', email: 'superadmin@nanya.school' },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      navigate((location.state as { from?: string } | null)?.from ?? '/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Connexion impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <AuthHero />
      <div className="auth-card">
        <div className="brand">
          <img src="/logo.jpeg" alt="NANYA" />
          <div className="brand-name">NANYA SCHOOL<small>NOUS ACCOMPAGNONS</small></div>
        </div>
        <h1 className="page-title" style={{ fontSize: 28 }}>Bon retour parmi nous !</h1>
        <p className="page-sub mb-3">Connectez-vous pour retrouver votre espace.</p>

        <form className="stack" onSubmit={submit}>
          {error && <ErrorBox message={error} />}
          <Field label="Adresse email">
            <input className="input" type="email" required autoComplete="email" value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" />
          </Field>
          <Field label="Mot de passe">
            <input className="input" type="password" required autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </Field>
          <button className="btn btn-primary btn-block" disabled={busy}><LogIn /> {busy ? 'Connexion…' : 'Se connecter'}</button>
        </form>

        <p className="small muted mt-3">
          Pas encore de compte ? <Link className="link" to="/register">Créer un compte élève ou parent</Link>
        </p>
        <p className="small muted mt-1">
          Nouvel élève ? <Link className="link" to="/inscription">Inscrire mon enfant en ligne</Link>
          {' · '}<Link className="link" to="/inscription/suivi">Suivre un dossier</Link>
        </p>

        {import.meta.env.DEV && (
          <div className="mt-4">
            <div className="eyebrow">Comptes de démonstration</div>
            <div className="tiny muted mb-2">Mot de passe : <code>password123</code> — cliquez pour remplir</div>
            <div className="demo-accounts">
              {DEMO.map((d) => (
                <button key={d.email} type="button" onClick={() => { setEmail(d.email); setPassword('password123'); }}>
                  <strong>{d.label}</strong><br /><span className="muted">{d.email}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
