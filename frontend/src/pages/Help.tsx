import { Card, PageHeader } from '../components/ui';

const FAQ = [
  ['Comment suivre un cours ?', 'Ouvre « Cours », choisis un cours puis clique sur « S\'inscrire au cours ». Marque chaque leçon comme terminée pour faire avancer ta progression.'],
  ['Comment passer une évaluation ?', 'Dans « Évaluations », clique sur « Commencer », réponds aux questions puis « Rendre ma copie ». Les QCM sont corrigés immédiatement.'],
  ['Quand mon bulletin est-il disponible ?', 'Dès que l\'établissement le publie : tu reçois une notification, tout comme tes parents.'],
  ['Je suis parent, je ne vois pas mon enfant.', 'L\'établissement doit rattacher le compte de votre enfant au vôtre. Contactez l\'administration.'],
  ['Je suis parent, à quoi sert « Cours de mes enfants » ?', 'À lire les leçons et les exercices de la classe de votre enfant, pour l\'aider à réviser. Pour ses notes et sa progression, ouvrez « Mes enfants ».'],
  ['Comment utiliser le tuteur ?', 'Clique sur « Demander au tuteur » depuis n\'importe quelle page, ou sur « Aide du tuteur » sous un exercice.'],
];

export default function Help() {
  return (
    <>
      <PageHeader title="Centre d'aide" subtitle="Les réponses aux questions les plus fréquentes." />
      <div className="stack">
        {FAQ.map(([q, a]) => (
          <Card key={q}><div className="list-title blue">{q}</div><p className="muted mt-1">{a}</p></Card>
        ))}
      </div>
    </>
  );
}
