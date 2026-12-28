import { cache, getCached } from './cache';
import { imagesOf, loadSvg } from './svg';
import type { CourseDetail, Exercise, LessonDetail } from './types';

/** Date d'enregistrement d'un cours sur le téléphone (null : pas encore enregistré). */
const mark = (courseId: number) => `downloaded:${courseId}`;
export const downloadedAt = (courseId: number) => cache.get<string>(mark(courseId));

/** Enregistre un cours entier (leçons, exercices, solutions, schémas) pour le lire sans Internet. */
export async function downloadCourse(courseId: number, onProgress: (done: number, total: number) => void) {
  const detail = await getCached<CourseDetail>(`/api/courses/${courseId}`);
  const total = detail.lessons.length;
  let done = 0;
  onProgress(0, total);
  const queue = [...detail.lessons];
  const worker = async () => {
    for (let l = queue.shift(); l; l = queue.shift()) {
      const lesson = await getCached<LessonDetail>(`/api/lessons/${l.id}`);
      for (const ex of lesson.exercises) if (!ex.solution) await getCached<Exercise>(`/api/exercises/${ex.id}/solution`);
      const texts = [lesson.content, ...lesson.exercises.map((e) => e.statement)];
      for (const src of texts.flatMap((t) => imagesOf(t ?? ''))) await loadSvg(src).catch(() => {});
      onProgress(++done, total);
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  const saved = await cache.get(`/api/lessons/${detail.lessons[total - 1]?.id}`);
  if (!saved || !await cache.set(mark(courseId), new Date().toISOString())) {
    throw new Error("La mémoire de l'application est pleine : le cours n'a pas pu être enregistré.");
  }
}
