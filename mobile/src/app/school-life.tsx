import { Screen } from '../components/ui';
import { useUser } from '../lib/auth';
import { SchoolLife } from '../views/SchoolLife';

export default function SchoolLifeScreen() {
  const { id } = useUser();
  return <Screen title="Vie scolaire"><SchoolLife studentId={id} timetablePath="/api/timetable/me" emptyText="Tu n'es pas encore affecté(e) à une classe" /></Screen>;
}
