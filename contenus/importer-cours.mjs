#!/usr/bin/env node
// Importe un cours (fichier JSON) dans NANYA SCHOOL par l'API. Le cours est créé en BROUILLON.
//   NANYA_EMAIL=prof@nanya.school NANYA_PASSWORD=... node contenus/importer-cours.mjs contenus/maths-6e.json
// NANYA_API : adresse du backend (http://localhost:8080 par défaut).
import { readFile } from 'node:fs/promises';

const api = (process.env.NANYA_API ?? 'http://localhost:8080').replace(/\/$/, '');
const { NANYA_EMAIL: email, NANYA_PASSWORD: password } = process.env;
const file = process.argv[2];
if (!file || !email || !password) {
  console.error('Usage : NANYA_EMAIL=... NANYA_PASSWORD=... node importer-cours.mjs <fichier.json>');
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

const { course, lessons } = JSON.parse(await readFile(file, 'utf8'));
({ token } = await call('POST', '/auth/login', { email, password }));
const levelId = byCode(await call('GET', '/levels'), course.levelCode, 'Niveau');
const subjectId = byCode(await call('GET', '/subjects'), course.subjectCode, 'Matière');

const existing = await call('GET', `/courses?levelId=${levelId}&subjectId=${subjectId}`);
if (existing.some((c) => c.title === course.title)) {
  throw new Error(`Le cours « ${course.title} » existe déjà : supprimez-le avant de le réimporter.`);
}

const created = await call('POST', '/courses', {
  title: course.title, description: course.description, subjectId, levelId, published: false,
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
console.log(`Cours importé en brouillon (n° ${created.id}). À relire, puis à publier depuis « Gérer mes cours ».`);
