# NANYA SCHOOL

Plateforme éducative du primaire au lycée.

- [backend/](backend/) — API REST Spring Boot (Java 17)
- [frontend/](frontend/) — Interface web React + TypeScript

## Lancer le projet en local

```bash
# Terminal 1
cd backend && ./mvnw spring-boot:run

# Terminal 2
cd frontend && npm install && npm run dev
```

Puis ouvrir http://localhost:5173 (comptes de démo : `eleve@`, `parent@`, `prof@`, `prof2@`, `admin@`, `comptable@nanya.school`, mot de passe `password123`).

## Fonctionnalités

- **Pédagogie** : catalogue CP1 → Terminale, cours, leçons, exercices, évaluations corrigées automatiquement, progression, notes et bulletins, tuteur IA (fournisseur au choix du client).
- **Vie scolaire** : classes, emplois du temps (contrôle des conflits), appel par l'enseignant, pointage des enseignants, suivi journalier, absences et retards notifiés aux parents.
- **Inscriptions** : pré-inscription en ligne (`/inscription`) et suivi du dossier, vérification des pièces, admission avec création des comptes élève et parent.
- **Finances** : frais en tranches par niveau, paiements au guichet ou déclarés à distance (banque, virement, mobile money), rapprochement bancaire automatique par import du relevé (détection des faux bordereaux et des références réutilisées), reçus, arriérés et relances, rapport financier imprimable.
- **Espace parent** : progression, notes, emploi du temps, absences, scolarité et paiement à distance.
