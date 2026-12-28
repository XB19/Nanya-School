export type Role = 'ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT' | 'ACCOUNTANT' | 'SUPER_ADMIN';
export type Cycle = 'PRIMAIRE' | 'COLLEGE' | 'LYCEE';
export type Term = 'TRIMESTRE_1' | 'TRIMESTRE_2' | 'TRIMESTRE_3';

export interface User {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: Role;
  enabled: boolean;
  birthDate?: string;
  levelId?: number;
  levelName?: string;
  schoolClassId?: number;
  schoolClassName?: string;
  /** Lycéen : A4, C, D ou CD. */
  series?: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  expiresInMs: number;
  user: User;
}

export interface Level { id: number; code: string; name: string; cycle: Cycle; position: number }
export interface Subject {
  id: number; code: string; name: string; description?: string; icon?: string; color?: string; coefficient?: number;
}

export interface CourseSummary {
  id: number; title: string; description?: string; coverImageUrl?: string;
  subject: Subject; level: Level; teacherId?: number; teacherName?: string;
  published: boolean; lessonCount: number; series?: string;
}
export interface LessonSummary { id: number; title: string; summary?: string; durationMinutes?: number; position: number }
export type ResourceType = 'PDF' | 'VIDEO' | 'AUDIO' | 'IMAGE' | 'LINK' | 'DOCUMENT';
export interface Resource { id: number; title: string; description?: string; type: ResourceType; url: string }
export interface CourseDetail { course: CourseSummary; lessons: LessonSummary[]; resources: Resource[] }

export type Difficulty = 'FACILE' | 'MOYEN' | 'DIFFICILE';
export interface Exercise {
  id: number; title: string; statement: string; hint?: string; solution?: string; difficulty: Difficulty;
}
export interface LessonDetail {
  id: number; courseId: number; courseTitle: string; title: string; summary?: string; content?: string;
  videoUrl?: string; durationMinutes?: number; position: number; exercises: Exercise[];
}

export type AssessmentType = 'QUIZ' | 'TEST' | 'HOMEWORK' | 'EXAM';
export type QuestionType = 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE' | 'TRUE_FALSE' | 'SHORT_ANSWER' | 'OPEN';
export interface AssessmentSummary {
  id: number; title: string; type: AssessmentType; courseId: number; courseTitle: string; subjectName: string;
  levelName: string; questionCount: number; maxScore: number; durationMinutes?: number; maxAttempts?: number;
  availableFrom?: string; dueAt?: string; countsInGrades: boolean; coefficient: number; term?: Term;
  academicYear?: string; published: boolean;
}
export interface ChoiceView { id: number; text: string; correct?: boolean | null }
export interface QuestionView {
  id: number; text: string; type: QuestionType; points: number; position: number;
  choices: ChoiceView[]; expectedAnswer?: string; explanation?: string;
}
export interface AssessmentDetail { summary: AssessmentSummary; instructions?: string; questions: QuestionView[] }

export type SubmissionStatus = 'SUBMITTED' | 'GRADED';
export interface AnswerDto {
  id: number; questionId: number; questionText: string; questionType: QuestionType; choiceIds: number[]; choiceTexts: string[];
  text?: string; pointsAwarded?: number | null; maxPoints: number; correct?: boolean | null; comment?: string;
  explanation?: string;
}
export interface Submission {
  id: number; assessmentId: number; assessmentTitle: string; subjectName: string; studentId: number;
  studentName: string; attemptNumber: number; status: SubmissionStatus; score: number; maxScore: number;
  scoreOn20: number; submittedAt: string; gradedAt?: string; teacherFeedback?: string; answers?: AnswerDto[];
}

export interface Grade {
  id: number; studentId: number; studentName: string; subjectId: number; subjectName: string; label: string;
  value: number; coefficient: number; term: Term; academicYear: string; date?: string; comment?: string;
  teacherName?: string; submissionId?: number;
}
export interface ReportCardEntry {
  id: number; subjectId: number; subjectName: string; average: number; coefficient: number; gradeCount: number;
  minAverageInLevel?: number; maxAverageInLevel?: number; appreciation?: string;
}
export interface ReportCard {
  id: number; studentId: number; studentName: string; levelName?: string; term: Term; academicYear: string;
  generalAverage?: number; rank?: number; classSize?: number; generalAppreciation?: string; published: boolean;
  publishedAt?: string; entries: ReportCardEntry[];
}

export interface CourseProgress {
  courseId: number; courseTitle: string; subjectName: string; totalLessons: number; completedLessons: number;
  percent: number; lastAccessAt?: string; completedAt?: string; completedLessonIds: number[];
}
export interface SubjectPerformance { subjectId: number; subjectName: string; averageOn20?: number; assessmentsTaken: number }
export interface StudentDashboard {
  student: User; enrolledCourses: number; completedCourses: number; lessonsCompleted: number;
  totalTimeMinutes: number; assessmentsTaken: number; assessmentsAverageOn20?: number;
  currentTermAverage?: number; courses: CourseProgress[]; subjects: SubjectPerformance[]; alerts: string[];
}

export type NotificationType =
  | 'INFO' | 'NEW_CONTENT' | 'ASSESSMENT_AVAILABLE' | 'ASSESSMENT_GRADED' | 'GRADE_ADDED'
  | 'REPORT_CARD_PUBLISHED' | 'PROGRESS_ALERT' | 'REMINDER' | 'ABSENCE' | 'PAYMENT' | 'PAYMENT_REMINDER'
  | 'ADMISSION';
export interface AppNotification {
  id: number; type: NotificationType; title: string; message?: string; link?: string; read: boolean;
  createdAt: string; readAt?: string;
}

export interface TutorMessage { id: number; role: 'USER' | 'ASSISTANT'; content: string; createdAt: string }
export interface Conversation {
  id: number; title: string; subjectId?: number; subjectName?: string; lessonId?: number; exerciseId?: number;
  createdAt: string; updatedAt: string; aiAvailable: boolean; messages?: TutorMessage[];
}

export interface ApiError { status: number; message: string; fieldErrors?: Record<string, string> }

// ---------------------------------------------------------------- Vie scolaire
export type DayOfWeek = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'RETARD' | 'EXCUSE';

export interface SchoolClass {
  id: number; name: string; levelId: number; levelName: string; academicYear: string; room?: string;
  mainTeacherId?: number; mainTeacherName?: string; capacity?: number; studentCount: number; slotCount: number;
}
export interface ScheduleSlot {
  id: number; schoolClassId: number; schoolClassName: string; subjectId: number; subjectName: string;
  teacherId?: number; teacherName?: string; dayOfWeek: DayOfWeek; startTime: string; endTime: string; room?: string;
}
export interface AttendanceSheet {
  slot: ScheduleSlot; date: string; taken: boolean; teacherStatus?: AttendanceStatus | null;
  entries: { studentId: number; firstName: string; lastName: string; status?: AttendanceStatus | null; comment?: string }[];
}
export interface DayOverviewRow {
  slot: ScheduleSlot; rollTaken: boolean; studentCount: number; absentCount: number; lateCount: number;
  teacherStatus?: AttendanceStatus | null;
}
export interface AttendanceEntry {
  id: number; date: string; startTime: string; endTime: string; subjectName: string; schoolClassName: string;
  personId: number; personName: string; status: AttendanceStatus; comment?: string;
}
export interface StudentAttendance {
  studentId: number; studentName: string; sessions: number; absences: number; excused: number; lates: number;
  attendanceRate: number; incidents: AttendanceEntry[];
}

// ------------------------------------------------------------------ Inscriptions
export type AdmissionStatus = 'SOUMIS' | 'INCOMPLET' | 'COMPLET' | 'ADMIS' | 'REFUSE';
export interface RequiredDocument {
  id: number; label: string; description?: string; mandatory: boolean; active: boolean; position: number;
}
export interface AdmissionDocument { documentId: number; label: string; mandatory: boolean; provided: boolean }
export interface Admission {
  id: number; reference: string; academicYear: string; levelId: number; levelName: string;
  studentFirstName: string; studentLastName: string; birthDate?: string; gender?: string; previousSchool?: string;
  guardianFirstName: string; guardianLastName: string; guardianEmail: string; guardianPhone?: string;
  guardianRelation?: string; status: AdmissionStatus; channel: string; notes?: string; rejectionReason?: string;
  documents: AdmissionDocument[]; providedCount: number; mandatoryMissing: number; studentId?: number;
  processedByName?: string; processedAt?: string; createdAt: string;
}
export interface AdmissionTracking {
  reference: string; studentName: string; levelName: string; academicYear: string; status: AdmissionStatus;
  missingDocuments: string[]; rejectionReason?: string; createdAt: string;
}
export interface AdmitResult {
  application: Admission; studentId: number; studentEmail: string; studentPassword: string;
  parentId: number; parentEmail: string; parentPassword?: string; parentAlreadyExisted: boolean;
}

// ---------------------------------------------------------------------- Finances
export type PaymentMethod = 'BANQUE' | 'VIREMENT' | 'MOBILE_MONEY' | 'CAISSE';
export type PaymentStatus = 'EN_ATTENTE' | 'VALIDE' | 'REJETE';
export type PaymentSource = 'GUICHET' | 'EN_LIGNE' | 'PASSERELLE';
export type BankLineStatus = 'NON_RAPPROCHE' | 'RAPPROCHE' | 'IGNORE';
export type AccountStatus = 'SANS_BAREME' | 'SOLDE' | 'A_JOUR' | 'EN_RETARD';
export type InstallmentState = 'PAYEE' | 'PARTIELLE' | 'EN_RETARD' | 'A_VENIR';

/** Établissement hébergé sur la plateforme. */
export interface School {
  id: number; name: string; code: string; city?: string; address?: string; phone?: string; email?: string;
  currency: string; studentEmailDomain: string; active: boolean;
  /** Barèmes ou paiements déjà saisis : changer de monnaie ne les convertit pas. */
  hasFinancialData: boolean;
}
export interface PublicSchool { code: string; name: string; city?: string }
export interface SchoolOverview { school: School; students: number; teachers: number; parents: number; staff: number }
export interface FinanceSettings { currency: string; gatewayName: string; gatewayAvailable: boolean }
export interface FeeSchedule {
  id: number; label: string; levelId: number; levelName: string; academicYear: string; totalAmount: number;
  decisionReference?: string; installments: { id: number; position: number; label: string; amount: number; dueDate: string }[];
}
export interface Payment {
  id: number; studentId: number; studentName: string; levelName?: string; schoolClassName?: string;
  academicYear: string; amount: number; method: PaymentMethod; reference?: string; paymentDate: string;
  payerName?: string; status: PaymentStatus; source: PaymentSource; declaredByName?: string;
  validatedByName?: string; validatedAt?: string; rejectionReason?: string; receiptNumber?: string; note?: string;
  createdAt: string;
}
export interface StudentAccount {
  studentId: number; studentName: string; levelName?: string; schoolClassName?: string; academicYear: string;
  currency: string; schedule?: FeeSchedule | null; totalDue: number; paid: number; pending: number; balance: number;
  dueToDate: number; overdue: number; status: AccountStatus;
  installments: { position: number; label: string; amount: number; dueDate: string; covered: number; state: InstallmentState }[];
  payments: Payment[];
}
export interface ArrearsRow {
  studentId: number; studentName: string; levelName: string; schoolClassName?: string; totalDue: number; paid: number;
  pending: number; overdue: number; balance: number; lastPaymentDate?: string; parentNames: string; parentPhones: string;
}
export interface FinanceReport {
  from: string; to: string; academicYear: string; currency: string; collected: number; paymentCount: number;
  byMethod: Record<PaymentMethod, number>; byLevel: { label: string; amount: number; count: number }[];
  daily: { label: string; amount: number; count: number }[]; pendingCount: number; pendingAmount: number;
  rejectedCount: number; yearExpected: number; yearCollected: number; recoveryRate: number; arrearsTotal: number;
  studentsInArrears: number; unmatchedBankLines: number;
}
export interface BankLine {
  id: number; batch: string; operationDate: string; reference?: string; amount: number; label?: string;
  status: BankLineStatus; issue?: string; paymentId?: number; studentName?: string; receiptNumber?: string;
}
export interface ImportResult { batch: string; imported: number; duplicates: number; matched: number; unmatched: number; errors: string[] }

// ---------------------------------------------------------------- Synchronisation (architecture hybride)
export type SyncMode = 'CLOUD' | 'LOCAL';
export interface NodeInfo { mode: SyncMode; nodeId: number }
export interface SyncNode {
  nodeNumber: number; schoolId: number; name: string; active: boolean; createdAt: string;
  lastSeenAt?: string; lastPushAt?: string; lastPullAt?: string;
}
export interface NewSyncNode { node: SyncNode; key: string; configuration: string }
export interface SyncConflict { id: number; direction: string; message: string; occurredAt: string }
export interface SyncStatus {
  mode: SyncMode; nodeId: number; schoolName?: string; initialized: boolean;
  lastAttemptAt?: string; lastSuccessAt?: string; lastError?: string; pendingChanges: number;
  nodes: SyncNode[]; conflicts: SyncConflict[]; conflictCount: number;
}
