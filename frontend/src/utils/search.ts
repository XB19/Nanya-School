import type { CourseSummary } from '../api/types';

/** Minuscules, sans accents : « Géographie » et « geographie » sont équivalents. */
export const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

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
