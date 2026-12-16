import type {
  AccountStatus, AdmissionStatus, AssessmentType, AttendanceStatus, DayOfWeek, InstallmentState, NotificationType,
  PaymentMethod, PaymentStatus, Role, Term,
} from '../api/types';

export const roleLabel: Record<Role, string> = {
  ADMIN: 'Administrateur', TEACHER: 'Enseignant', STUDENT: 'Élève', PARENT: 'Parent', ACCOUNTANT: 'Service financier',
  SUPER_ADMIN: 'Plateforme NANYA',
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
  PROGRESS_ALERT: 'Alerte', REMINDER: 'Rappel', ABSENCE: 'Absence', PAYMENT: 'Paiement',
  PAYMENT_REMINDER: 'Rappel de paiement', ADMISSION: 'Inscription',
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

// ------------------------------------------------------------- Vie scolaire
export const DAYS: DayOfWeek[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
export const dayLabel: Record<DayOfWeek, string> = {
  MONDAY: 'Lundi', TUESDAY: 'Mardi', WEDNESDAY: 'Mercredi', THURSDAY: 'Jeudi', FRIDAY: 'Vendredi',
  SATURDAY: 'Samedi', SUNDAY: 'Dimanche',
};
/** "07:30:00" -> "07h30" */
export const fmtTime = (t?: string) => (t ? t.slice(0, 5).replace(':', 'h') : '');
export const attendanceLabel: Record<AttendanceStatus, string> = {
  PRESENT: 'Présent', ABSENT: 'Absent', RETARD: 'En retard', EXCUSE: 'Absence justifiée',
};
export const attendanceTone: Record<AttendanceStatus, 'success' | 'danger' | 'warning' | 'info'> = {
  PRESENT: 'success', ABSENT: 'danger', RETARD: 'warning', EXCUSE: 'info',
};
/** Date locale au format ISO (yyyy-mm-dd), sans décalage UTC. */
export function isoDate(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function dayOfWeekOf(iso: string): DayOfWeek {
  const [y, m, d] = iso.split('-').map(Number);
  return (['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'] as DayOfWeek[])[new Date(y, m - 1, d).getDay()];
}
const isoDayFmt = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
export const fmtIsoDay = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDayFmt.format(new Date(y, m - 1, d));
};

// ------------------------------------------------------------------ Inscriptions
export const admissionLabel: Record<AdmissionStatus, string> = {
  SOUMIS: 'Reçu', INCOMPLET: 'Incomplet', COMPLET: 'Complet', ADMIS: 'Admis', REFUSE: 'Refusé',
};
export const admissionTone: Record<AdmissionStatus, 'info' | 'warning' | 'cyan' | 'success' | 'danger'> = {
  SOUMIS: 'info', INCOMPLET: 'warning', COMPLET: 'cyan', ADMIS: 'success', REFUSE: 'danger',
};

// ---------------------------------------------------------------------- Finances
export const fmtMoney = (amount?: number | null, currency = '') =>
  `${(amount ?? 0).toLocaleString('fr-FR', { maximumFractionDigits: 0 }).replace(/\u202f|\u00a0/g, ' ')}${currency ? ` ${currency}` : ''}`;
export const methodLabel: Record<PaymentMethod, string> = {
  BANQUE: 'Versement bancaire', VIREMENT: 'Virement', MOBILE_MONEY: 'Mobile money', CAISSE: 'Espèces (caisse)',
};
export const paymentStatusLabel: Record<PaymentStatus, string> = {
  EN_ATTENTE: 'En attente de vérification', VALIDE: 'Confirmé', REJETE: 'Rejeté',
};
export const paymentStatusTone: Record<PaymentStatus, 'warning' | 'success' | 'danger'> = {
  EN_ATTENTE: 'warning', VALIDE: 'success', REJETE: 'danger',
};
export const accountLabel: Record<AccountStatus, string> = {
  SANS_BAREME: 'Aucun barème', SOLDE: 'Soldé', A_JOUR: 'À jour', EN_RETARD: 'En retard',
};
export const accountTone: Record<AccountStatus, 'neutral' | 'success' | 'info' | 'danger'> = {
  SANS_BAREME: 'neutral', SOLDE: 'success', A_JOUR: 'info', EN_RETARD: 'danger',
};
export const installmentLabel: Record<InstallmentState, string> = {
  PAYEE: 'Payée', PARTIELLE: 'Partielle', EN_RETARD: 'En retard', A_VENIR: 'À venir',
};
export const installmentTone: Record<InstallmentState, 'success' | 'cyan' | 'danger' | 'neutral'> = {
  PAYEE: 'success', PARTIELLE: 'cyan', EN_RETARD: 'danger', A_VENIR: 'neutral',
};
/** Nombre de jours écoulés depuis une date ISO. */
export const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
