import { BarChart3, Bot, GraduationCap, Users } from 'lucide-react';

export default function AuthHero() {
  return (
    <div className="auth-hero">
      <div className="row">
        <img src="/logo.jpeg" alt="" style={{ width: 52, height: 52, borderRadius: 12, background: '#fff', objectFit: 'contain' }} />
        <strong style={{ fontSize: 20 }}>NANYA SCHOOL</strong>
      </div>
      <div>
        <h1>Apprendre un peu<br />chaque jour.</h1>
        <p>Cours, exercices, évaluations et suivi personnalisé du primaire au lycée, avec un espace dédié aux parents.</p>
      </div>
      <div className="features">
        <div className="feature"><GraduationCap /> Du CP1 à la Terminale</div>
        <div className="feature"><BarChart3 /> Suivi de progression</div>
        <div className="feature"><Users /> Espace parent</div>
        <div className="feature"><Bot /> Tuteur intelligent</div>
      </div>
    </div>
  );
}
