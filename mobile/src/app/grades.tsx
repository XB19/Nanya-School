import { Screen } from '../components/ui';
import { useUser } from '../lib/auth';
import { Grades } from '../views/Grades';

export default function GradesScreen() {
  const { id } = useUser();
  return <Screen title="Notes et bulletins"><Grades gradesPath={`/api/students/${id}/grades`} cardsPath={`/api/students/${id}/report-cards`} /></Screen>;
}
