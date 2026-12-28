#!/usr/bin/env node
// Importe un ou plusieurs cours (fichiers JSON) dans NANYA SCHOOL par l'API. Les cours sont créés en BROUILLON.
//   NANYA_EMAIL=prof@nanya.school NANYA_PASSWORD=... node contenus/importer-cours.mjs contenus/maths-6e.json
// NANYA_API : adresse du backend (http://localhost:8080 par défaut).
import { readFile } from 'node:fs/promises';

const api = (process.env.NANYA_API ?? 'http://localhost:8080').replace(/\/$/, '');
const { NANYA_EMAIL: email, NANYA_PASSWORD: password } = process.env;
const files = process.argv.slice(2);
if (!files.length || !email || !password) {
  console.error('Usage : NANYA_EMAIL=... NANYA_PASSWORD=... node importer-cours.mjs <fichier.json> [autres.json]');
  process.exit(1);
}

let token;
async function call(method, path, body) {
  const res = await fetch(`${api}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${path} : ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}
const byCode = (list, code, what) => {
  const found = list.find((x) => x.code === code);
  if (!found) throw new Error(`${what} introuvable : ${code}`);
  return found.id;
};

({ token } = await call('POST', '/auth/login', { email, password }));
const levels = await call('GET', '/levels');
const subjects = await call('GET', '/subjects');

for (const file of files) {
  const { course, lessons } = JSON.parse(await readFile(file, 'utf8'));
  if (!subjects.some((s) => s.code === course.subjectCode)) {
    console.error(`Non importé : « ${course.title} », la matière ${course.subjectCode} n'existe pas encore. `
      + 'Redémarrez le backend (il ajoute les nouvelles matières de démo) ou créez-la avec le compte super-administrateur (POST /api/subjects).');
    process.exitCode = 1;
    continue;
  }
  const levelId = byCode(levels, course.levelCode, 'Niveau');
  const subjectId = byCode(subjects, course.subjectCode, 'Matière');

  const existing = await call('GET', `/courses?levelId=${levelId}&subjectId=${subjectId}`);
  if (existing.some((c) => c.title === course.title)) {
    console.log(`Ignoré : « ${course.title} » existe déjà (supprimez-le pour le réimporter).`);
    continue;
  }

  const created = await call('POST', '/courses', {
    title: course.title, description: course.description, subjectId, levelId, series: course.series, published: false,
  });
  try {
    for (const { exercises, theme, ...lesson } of lessons) {
      const saved = await call('POST', `/courses/${created.id}/lessons`, lesson);
      for (const ex of exercises) await call('POST', `/lessons/${saved.id}/exercises`, ex);
      console.log(`  ${lesson.position}. ${lesson.title} (${exercises.length} exercices)`);
    }
  } catch (e) {
    await call('DELETE', `/courses/${created.id}`); // pas de cours à moitié importé
    throw e;
  }
  console.log(`« ${course.title} » importé en brouillon (n° ${created.id}). À relire, puis à publier depuis « Gérer mes cours ».`);
}
