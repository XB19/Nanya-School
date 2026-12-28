import { TabPage } from '../../components/TabPage';
import { useUser } from '../../lib/auth';
import { Grades } from '../../views/Grades';

export default function Notes() {
  const { id } = useUser();
  return <TabPage title="Notes et bulletins"><Grades gradesPath={`/api/students/${id}/grades`} cardsPath={`/api/students/${id}/report-cards`} /></TabPage>;
}
