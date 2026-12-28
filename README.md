# NANYA SCHOOL

Plateforme éducative du primaire au lycée, **multi-écoles** : une seule installation accueille plusieurs établissements, chacun avec ses propres données.

**Hybride** : une école peut aussi avoir un **serveur dans l'établissement**, utilisable sans Internet, qui se synchronise automatiquement avec la plateforme en ligne (voir [backend/README.md](backend/README.md#architecture-hybride--plateforme-en-ligne--serveur-local-dans-lécole)).

- [backend/](backend/) — API REST Spring Boot (Java 17)
- [frontend/](frontend/) — Interface web React + TypeScript
- [mobile/](mobile/) — Application Android et iPhone pour les élèves et les parents (Expo / React Native), branchée sur le même serveur que le web

## Lancer le projet en local

```bash
# Terminal 1
cd backend && ./mvnw spring-boot:run

# Terminal 2
cd frontend && npm install && npm run dev
```

Puis ouvrir http://localhost:5173. Comptes de démo (mot de passe `password123`) :

- **Complexe scolaire NANYA** (Lomé) : `eleve@`, `parent@`, `prof@`, `prof2@`, `admin@`, `comptable@nanya.school`
- **Lycée L'Espoir** (Kara) : `eleve@`, `parent@`, `prof@`, `admin@`, `comptable@espoir.school`
- **Équipe plateforme** : `superadmin@nanya.school` (crée et gère les écoles)

## Fonctionnalités

- **En ligne et hors ligne** : plateforme en ligne pour toutes les écoles, et serveur local facultatif dans chaque école. Les modifications faites d'un côté sont envoyées de l'autre dès que la connexion le permet ; en cas de modification des deux côtés, la plus récente l'emporte. L'équipe plateforme crée les serveurs locaux (**Écoles › Serveurs**), l'administrateur de l'école suit la synchronisation (**Synchronisation**).

- **Plusieurs écoles** : chaque école a ses comptes, classes, cours, notes, finances et inscriptions, invisibles des autres. L'équipe plateforme crée les écoles (avec leur premier administrateur), suit leurs effectifs et peut les désactiver. Chaque école a son lien d'inscription en ligne (`/inscription/<code>`), sa devise et ses réglages.
- **Pédagogie** : catalogue CP1 → Terminale, cours, leçons, exercices, évaluations corrigées automatiquement, progression, notes et bulletins, tuteur IA (fournisseur au choix du client).
- **Vie scolaire** : classes, emplois du temps (contrôle des conflits), appel par l'enseignant, pointage des enseignants, suivi journalier, absences et retards notifiés aux parents.
- **Inscriptions** : pré-inscription en ligne (`/inscription`) et suivi du dossier, vérification des pièces, admission avec création des comptes élève et parent.
- **Finances** : frais en tranches par niveau, paiements au guichet ou déclarés à distance (banque, virement, mobile money), rapprochement bancaire automatique par import du relevé (détection des faux bordereaux et des références réutilisées), reçus, arriérés et relances, rapport financier imprimable.
- **Espace parent** : progression, notes, emploi du temps, absences, scolarité et paiement à distance.
