import { Card, Screen, T } from '../components/ui';
import { useUser } from '../lib/auth';

const STUDENT = [
  ['Comment suivre un cours ?', 'Ouvre « Cours », choisis un cours puis « Commencer ». Termine chaque leçon pour faire avancer ta progression.'],
  ['Comment lire un cours sans Internet ?', 'Ouvre le cours quand tu as du réseau et touche « Enregistrer sur le téléphone ». Tu pourras ensuite lire les leçons, les exercices et les solutions sans connexion.'],
  ['Et si je termine une leçon sans Internet ?', 'L\'application la garde et l\'envoie toute seule dès que la connexion revient.'],
  ['Comment passer une évaluation ?', 'Dans « Évaluations », réponds aux questions puis « Rendre ma copie ». Il faut Internet pour rendre la copie ; tes réponses restent sur le téléphone en attendant.'],
  ['Quand mon bulletin est-il disponible ?', 'Dès que l\'établissement le publie : il apparaît dans « Notes » et tu reçois une notification.'],
  ['Le site et l\'application, est-ce le même compte ?', 'Oui. Ce que tu fais dans l\'application se retrouve sur le site, et inversement.'],
];
const PARENT = [
  ['Je ne vois pas mon enfant.', 'L\'établissement doit rattacher le compte de votre enfant au vôtre. Contactez l\'administration.'],
  ['À quoi sert « Cours » ?', 'À lire les leçons et les exercices de la classe de votre enfant, pour l\'aider à réviser. Pour ses notes et sa progression, ouvrez « Enfants ».'],
  ['Comment déclarer un paiement ?', 'Ouvrez « Scolarité », puis « Déclarer un paiement » avec la référence du versement. Vous recevez une notification quand il est confirmé.'],
  ['Comment lire un cours sans Internet ?', 'Ouvrez le cours avec du réseau et touchez « Enregistrer sur le téléphone ».'],
  ['Le site et l\'application, est-ce le même compte ?', 'Oui, avec les mêmes informations des deux côtés.'],
];

export default function Help() {
  const list = useUser().role === 'PARENT' ? PARENT : STUDENT;
  return <Screen title="Aide">{list.map(([q, a]) => <Card key={q}><T v="item" color="#1d4e89">{q}</T><T style={{ marginTop: 4 }}>{a}</T></Card>)}</Screen>;
}
