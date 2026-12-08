import { useUser } from '../auth/AuthContext';
import GradesView from '../components/GradesView';
import { PageHeader } from '../components/ui';

export default function Grades() {
  const user = useUser();
  return (
    <>
      <PageHeader title="Notes & bulletins" subtitle="Toutes tes notes de l'année et tes bulletins trimestriels." />
      <GradesView studentId={user.id} gradesPath={`/api/students/${user.id}/grades`} reportCardsPath={`/api/students/${user.id}/report-cards`} />
    </>
  );
}
