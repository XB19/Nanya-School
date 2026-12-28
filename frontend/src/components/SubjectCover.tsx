import {
  Atom, BookOpen, Brain, FlaskConical, Globe2, Landmark, Languages, Leaf, MessagesSquare, Sigma, type LucideIcon,
} from 'lucide-react';
import type { Subject } from '../api/types';

/** Visuel de couverture généré par matière (dégradés aux couleurs NANYA). */
const THEMES: Record<string, { icon: LucideIcon; from: string; to: string }> = {
  MATH: { icon: Sigma, from: '#153a66', to: '#5b8fe0' },
  FR: { icon: BookOpen, from: '#1d4e89', to: '#19aeea' },
  ANG: { icon: Languages, from: '#0f6f8f', to: '#2ec4d6' },
  HG: { icon: Globe2, from: '#23845a', to: '#6cc6a0' },
  SVT: { icon: Leaf, from: '#1f7a4f', to: '#19aeea' },
  PC: { icon: FlaskConical, from: '#2b3f8f', to: '#7c6cf0' },
  PHILO: { icon: Brain, from: '#4b3c8f', to: '#5b8fe0' },
  ALL: { icon: MessagesSquare, from: '#8a5a00', to: '#d9a21b' },
  ECM: { icon: Landmark, from: '#1d4e89', to: '#2e9e6a' },
};
const FALLBACK = [
  { icon: Atom, from: '#153a66', to: '#19aeea' },
  { icon: BookOpen, from: '#1d4e89', to: '#2e9e6a' },
];

export function subjectTheme(subject?: Pick<Subject, 'code' | 'id'>) {
  if (subject && THEMES[subject.code]) return THEMES[subject.code];
  return FALLBACK[(subject?.id ?? 0) % FALLBACK.length];
}

export default function SubjectCover({ subject, tag, tall, imageUrl }: {
  subject: Subject; tag?: string; tall?: boolean; imageUrl?: string;
}) {
  const t = subjectTheme(subject);
  const Icon = t.icon;
  if (imageUrl) {
    return (
      <div className={`cover ${tall ? 'tall' : ''}`}
        style={{ background: `center / cover no-repeat url("${imageUrl}"), linear-gradient(135deg, ${t.from}, ${t.to})` }}>
        {tag && <span className="cover-tag">{tag}</span>}
      </div>
    );
  }
  return (
    <div className={`cover ${tall ? 'tall' : ''}`} style={{ background: `linear-gradient(135deg, ${t.from}, ${t.to})` }}>
      {tag && <span className="cover-tag">{tag}</span>}
      <Icon />
    </div>
  );
}
