import type { CourseSummary, User } from './types';

/** Minuscules, sans accents : « Géographie » et « geographie » sont équivalents. */
export const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** Vrai si chaque mot tapé se trouve dans le texte, dans n'importe quel ordre. */
export function matches(text: string, query: string) {
  const t = normalize(text);
  return normalize(query).split(/\s+/).every((word) => t.includes(word));
}

/** Cherche par titre, matière ou niveau (« svt 3e », « maths »). Les titres correspondants viennent en premier. */
export function searchCourses(courses: CourseSummary[], query: string) {
  const title = (c: CourseSummary) => matches(`${c.title} ${c.level.name}`, query);
  const found = courses.filter((c) =>
    matches(`${c.title} ${c.subject.name} ${c.subject.code === 'MATH' ? 'maths' : c.subject.code} ${c.level.name}`, query));
  return [...found.filter(title), ...found.filter((c) => !title(c))];
}

/** Cours au programme d'un élève : son niveau, et sa série ou un cours commun au lycée. */
export const isFor = (c: CourseSummary, student: User) =>
  c.level.id === student.levelId && (!c.series || !student.series || c.series === student.series);

export const classOf = (student: User) => [student.levelName, student.series].filter(Boolean).join(' ');
