# NANYA SCHOOL — Frontend (React)

Interface web de NANYA SCHOOL. Mise en page inspirée de la maquette fournie (sidebar, panneau central,
cartes de cours, progression, annonces, moyenne), aux couleurs du logo NANYA.

**Stack :** React 19 · TypeScript · Vite · React Router · lucide-react (icônes) · react-markdown (contenu des leçons).

## Démarrer

Le backend doit tourner sur le port 8080 (voir `../backend`).

```bash
npm install
npm run dev        # http://localhost:5173  (les appels /api sont redirigés vers localhost:8080)
```

Comptes de démo (mot de passe `password123`) : `eleve@`, `parent@`, `prof@`, `admin@nanya.school`
(boutons de remplissage rapide sur la page de connexion en mode dev).

## Production

```bash
VITE_API_URL=https://api.mon-domaine.com npm run build   # génère dist/
```

Sans `VITE_API_URL`, le front appelle `/api` sur le même domaine (à configurer via un reverse proxy).
Pensez à ajouter le domaine du front dans `CORS_ORIGINS` côté backend si les domaines diffèrent.

## Écrans par rôle

| Rôle | Écrans |
|---|---|
| Élève | Accueil (cours, progression, annonces, évaluations à venir, moyenne), catalogue, cours, leçons + exercices, évaluations (passage avec minuteur, copie corrigée), progression, notes & bulletins, tuteur IA, notifications |
| Parent | Accueil (synthèse des enfants), Mes enfants → progression / notes & bulletins / évaluations, notifications |
| Enseignant | Accueil (stats, mes cours, copies à corriger), gestion des cours (leçons Markdown, exercices, ressources), création d'évaluations (QCM, vrai/faux, réponse courte, question ouverte), corrections, saisie des notes, génération et publication des bulletins, annonces |
| Admin | Tout ce que fait l'enseignant + gestion des utilisateurs (création, activation, niveau, rattachement parent ↔ enfant) |

## Structure

```
src/
├── api/          client HTTP (JWT) et types des données du backend
├── auth/         contexte d'authentification
├── components/   mise en page (Layout), cartes, widgets du tableau de bord, UI de base
├── pages/        pages (élève/commun), parent/, teaching/ (enseignant), admin/
├── styles/       global.css : design system (couleurs du logo, composants)
└── utils/        formatage (dates, notes, libellés), hook useFetch
```

Les couleurs se changent dans les variables CSS en haut de `src/styles/global.css`.
