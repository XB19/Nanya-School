import { Link } from 'react-router-dom';
import { fmtScore, mention } from '../utils/format';
import { Badge, Card } from './ui';

/** Équivalent du bloc « Cumulative GPA » de la maquette (moyenne sur 20). */
export default function AverageCard({ average, link = '/grades', title = 'Moyenne générale' }: {
  average?: number | null; link?: string; title?: string;
}) {
  const m = mention(average);
  return (
    <Card title={title} action={<Link to={link} className="link small">Voir les notes</Link>}>
      {average != null
        ? <div className="big-number">{fmtScore(average)}<small> /20</small></div>
        : <div className="big-number" style={{ color: 'var(--muted-2)' }}>--<small> /20</small></div>}
      <div className="mt-3"><Badge tone={m.tone} className="pill-lg">{m.label}</Badge></div>
    </Card>
  );
}
