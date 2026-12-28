import { api, isOffline, HttpError } from './api';
import { cache } from './cache';
import { store } from './storage';
import type { CourseProgress } from './types';

/** Leçons terminées sans Internet : gardées ici, puis envoyées dès que le serveur répond. */
interface Item { lessonId: number; seconds: number }
const key = (userId: number) => `outbox:${userId}:`;
export const pending = async (userId: number) => (await store.get<Item[]>(key(userId))) ?? [];

let sending: Promise<void> | null = null;
export function flush(userId: number) {
  sending ??= (async () => {
    for (const item of await pending(userId)) {
      try {
        await api.post(`/api/lessons/${item.lessonId}/complete`, { timeSpentSeconds: item.seconds });
      } catch (e) {
        // Réseau, session finie ou panne du serveur : on réessaiera. Sinon la leçon n'existe plus, on l'oublie.
        if (isOffline(e) || (e instanceof HttpError && (e.status === 401 || e.status >= 500))) return;
      }
      await store.set(key(userId), (await pending(userId)).filter((x) => x.lessonId !== item.lessonId));
    }
  })().finally(() => { sending = null; });
  return sending;
}

export const progressPath = (userId: number, courseId: number) => `/api/students/${userId}/courses/${courseId}/progress`;

/** Termine une leçon : sur le serveur si possible, sinon sur le téléphone en attendant. */
export async function completeLesson(userId: number, lessonId: number, seconds: number, before: CourseProgress): Promise<CourseProgress> {
  const path = progressPath(userId, before.courseId);
  let after: CourseProgress;
  try {
    after = await api.post<CourseProgress>(`/api/lessons/${lessonId}/complete`, { timeSpentSeconds: seconds });
  } catch (e) {
    if (!isOffline(e)) throw e;
    const list = await pending(userId);
    const known = list.find((x) => x.lessonId === lessonId);
    const next = known ? list.map((x) => (x === known ? { ...x, seconds: x.seconds + seconds } : x)) : [...list, { lessonId, seconds }];
    if (!await store.set(key(userId), next)) throw e;
    const ids = [...new Set([...before.completedLessonIds, lessonId])];
    after = {
      ...before, completedLessonIds: ids, completedLessons: ids.length,
      percent: before.totalLessons ? Math.min(100, (100 * ids.length) / before.totalLessons) : 0,
    };
  }
  await cache.set(path, after);
  return after;
}
