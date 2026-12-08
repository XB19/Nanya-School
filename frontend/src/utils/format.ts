import type { AssessmentType, NotificationType, Role, Term } from '../api/types';

export const roleLabel: Record<Role, string> = {
  ADMIN: 'Administrateur', TEACHER: 'Enseignant', STUDENT: 'Élève', PARENT: 'Parent',
};

export const termLabel: Record<Term, string> = {
  TRIMESTRE_1: '1er trimestre', TRIMESTRE_2: '2e trimestre', TRIMESTRE_3: '3e trimestre',
};

export const assessmentTypeLabel: Record<AssessmentType, string> = {
  QUIZ: 'Quiz', TEST: 'Test', HOMEWORK: 'Devoir', EXAM: 'Examen',
};

export const notificationLabel: Record<NotificationType, string> = {
  INFO: 'Information', NEW_CONTENT: 'Nouveau contenu', ASSESSMENT_AVAILABLE: 'Évaluation',
  ASSESSMENT_GRADED: 'Correction', GRADE_ADDED: 'Note', REPORT_CARD_PUBLISHED: 'Bulletin',
  PROGRESS_ALERT: 'Alerte', REMINDER: 'Rappel',
};

const dateFmt = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFmt = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});
const longDateFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

export const fmtDate = (s?: string) => (s ? dateFmt.format(new Date(s)) : '—');
export const fmtDateTime = (s?: string) => (s ? dateTimeFmt.format(new Date(s)) : '—');
export const fmtToday = () => longDateFmt.format(new Date());

export function timeAgo(s: string) {
  const diff = (Date.now() - new Date(s).getTime()) / 1000;
  if (diff < 60) return "à l'instant";
  if (diff < 3600) return `il y a ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `il y a ${Math.floor(diff / 3600)} h`;
  if (diff < 7 * 86400) return `il y a ${Math.floor(diff / 86400)} j`;
  return fmtDate(s);
}

export const fmtScore = (v?: number | null) =>
  v === undefined || v === null ? '—' : v.toLocaleString('fr-FR', { maximumFractionDigits: 2 });

/** Mention associée à une moyenne sur 20. */
export function mention(avg?: number | null): { label: string; tone: 'success' | 'info' | 'warning' | 'danger' } {
  if (avg === undefined || avg === null) return { label: 'Pas encore de note', tone: 'info' };
  if (avg >= 14) return { label: 'Excellent travail', tone: 'success' };
  if (avg >= 12) return { label: 'En bonne voie', tone: 'success' };
  if (avg >= 10) return { label: 'Peut mieux faire', tone: 'warning' };
  return { label: 'À renforcer', tone: 'danger' };
}

export const initials = (first?: string, last?: string) =>
  `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase();

export function currentAcademicYear() {
  const d = new Date();
  const start = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  return `${start}-${start + 1}`;
}
