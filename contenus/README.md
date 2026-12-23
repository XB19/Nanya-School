# Contenus pédagogiques

Cours prêts à importer dans NANYA SCHOOL.

- `maths-6e.json` : Mathématiques 6e (16 leçons, 64 exercices), d'après le programme officiel. **À faire relire par un enseignant.**
- `importer-cours.mjs` : importe un cours par l'API, en brouillon.
- Les figures sont dans `frontend/public/cours/maths-6e/` et doivent être déployées avec le frontend.

```bash
NANYA_EMAIL=prof@nanya.school NANYA_PASSWORD=password123 node contenus/importer-cours.mjs contenus/maths-6e.json
```

Sous Windows (PowerShell) :

```powershell
$env:NANYA_EMAIL="prof@nanya.school"; $env:NANYA_PASSWORD="password123"; node contenus/importer-cours.mjs contenus/maths-6e.json
```

`NANYA_API` indique l'adresse du backend (par défaut `http://localhost:8080`). Le cours est ajouté à l'école du compte utilisé.
