# NANYA SCHOOL — Backend (Spring Boot)

API REST de la plateforme éducative NANYA SCHOOL (du primaire au lycée).

**Stack :** Java 17 · Spring Boot 4.2 · Spring Security + JWT · Spring Data JPA (H2 en dev, PostgreSQL en prod) · Swagger (springdoc).

## Démarrer

```bash
./mvnw spring-boot:run          # profil dev : base H2 en mémoire + données de démo
```

- Swagger UI : http://localhost:8080/swagger-ui.html
- Console H2 : http://localhost:8080/h2-console (JDBC URL `jdbc:h2:mem:nanyadb`, user `sa`)

Comptes de démo (mot de passe `password123`) :

| Rôle | Complexe scolaire NANYA (Lomé) | Lycée L'Espoir (Kara) |
|---|---|---|
| Admin | admin@nanya.school | admin@espoir.school |
| Enseignant | prof@nanya.school, prof2@nanya.school | prof@espoir.school |
| Élève | eleve@nanya.school (6e) | eleve@espoir.school (Terminale) |
| Parent (de l'élève) | parent@nanya.school | parent@espoir.school |
| Service financier | comptable@nanya.school | comptable@espoir.school |

Équipe plateforme (gère les écoles) : `superadmin@nanya.school`.

Production (PostgreSQL) :

```bash
SPRING_PROFILES_ACTIVE=prod DB_URL=jdbc:postgresql://host:5432/nanya_school \
DB_USERNAME=... DB_PASSWORD=... JWT_SECRET=<base64, 32 octets min> ./mvnw spring-boot:run
```

> Sous Windows, si Maven indique que `JAVA_HOME` est invalide, retirez les guillemets de la variable
> (`C:\Program Files\Java\jdk-17` et non `"C:\Program Files\Java\jdk-17"`).

## Plusieurs écoles sur une même installation

Chaque donnée métier (comptes, classes, cours, notes, paiements, inscriptions…) porte une colonne `school_id`.
Hibernate (`@TenantId`, voir `common/TenantEntity` et `tenant/`) la renseigne automatiquement avec l'école de
l'utilisateur connecté et **ajoute ce filtre à chaque requête** : une école ne peut ni lire ni modifier les données
d'une autre, même en connaissant leurs identifiants (réponse 404). Les niveaux et matières (programme national)
sont communs à toutes les écoles et modifiables par la plateforme seulement.

- L'email sert d'identifiant de connexion : il est unique sur toute la plateforme et détermine l'école.
- Les pages publiques désignent l'école par son code : `GET /api/public/schools`,
  `POST /api/admissions?school=<code>`, `GET /api/admissions/track?school=<code>&reference=…&email=…`,
  `POST /api/auth/register` (champ `schoolCode`).
- L'administrateur d'une école modifie ses informations, sa devise et le domaine des emails élèves (`GET/PUT /api/school`).
  La monnaie est choisie dans une liste fixe (`GET /api/public/currencies`, voir `school/Currencies`) ; la changer ne
  convertit pas les montants déjà saisis (l'interface prévient quand l'école a déjà des barèmes ou des paiements).
- Le super-administrateur (`SUPER_ADMIN`) gère les écoles : `GET/POST /api/platform/schools`
  (création avec le premier administrateur et la liste de pièces par défaut), `PUT /{id}`, `PATCH /{id}/active`.
  Une école désactivée n'est plus accessible (connexion, jetons en cours et inscription en ligne refusés).
- Les traitements sans utilisateur (inscription publique, récapitulatif quotidien, passerelle de paiement,
  données de démo) fixent l'école explicitement avec `TenantContext.callAs(...)`, hors transaction.

## Architecture hybride : plateforme en ligne + serveur local dans l'école

Une école peut travailler **sur la plateforme en ligne**, **sur un serveur installé dans l'établissement**
(utilisable sans Internet), ou les deux à la fois : les données se synchronisent automatiquement.

```
   Plateforme en ligne (mode cloud, serveur n° 0)  ◄──── Internet, quand il y en a ────►  Serveur local de l'école (mode local, n° 1, 2…)
   toutes les écoles                                     envoi / réception toutes les 60 s     une seule école, fonctionne hors ligne
```

### Installer un serveur local

1. Sur la plateforme, le super-administrateur ouvre **Écoles › Serveurs** pour l'école et crée un serveur.
   La configuration est affichée **une seule fois** (la plateforme ne garde qu'une empreinte de la clé) :
   ```
   SPRING_PROFILES_ACTIVE=local
   SYNC_CLOUD_URL=https://plateforme.exemple
   SYNC_NODE_ID=1
   SYNC_NODE_KEY=…
   ```
2. Sur l'ordinateur de l'école, lancer le backend avec ces variables (et `CORS_ORIGINS` = l'adresse où le
   frontend est servi dans l'école, par ex. `http://192.168.1.10:5173`). Base H2 conservée dans `./data`
   (ou PostgreSQL via `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`). Aucune donnée de démonstration n'est créée.
3. Au premier démarrage, le serveur récupère une **copie complète** des données de l'école ; ensuite il envoie ses
   modifications et reçoit celles de la plateforme toutes les `SYNC_INTERVAL_MS` (60 s par défaut).
   L'administrateur de l'école suit l'état dans **Synchronisation** (dernier échange, modifications en attente,
   conflits, bouton « Synchroniser maintenant »).

### Fonctionnement

- **Identifiants sans collision** : chaque identifiant se termine par le numéro du serveur qui l'a créé
  (`identifiant = compteur × 1000 + n° du serveur`, voir `sync/NodeIdGenerator`). Une donnée créée hors ligne
  garde le même identifiant partout.
- **Journal des modifications** (`sync_journal`) : chaque création, modification ou suppression est notée
  dans la même transaction (écouteurs Hibernate, `sync/SyncJournalListener`), avec le serveur d'origine, pour ne
  pas renvoyer une donnée à celui qui l'a envoyée.
- **Échanges** (`/api/sync/node/**`, authentifiés par les en-têtes `X-Nanya-Node` / `X-Nanya-Key`) :
  `GET /snapshot` (copie initiale), `POST /changes` (envoi), `GET /changes?cursor=` (réception, par pages de 500).
- **Conflits** : si la même donnée a été modifiée des deux côtés, **la modification la plus récente l'emporte**
  (`updatedAt`). Une donnée impossible à enregistrer (ex. email déjà pris) est mise de côté dans
  `sync_conflicts`, sans bloquer les autres. Les données arrivent dans n'importe quel ordre : celles qui
  dépendent d'une autre attendent qu'elle soit enregistrée.
- **Réservé à la plateforme** : niveaux, matières et fiche de l'école (refusés s'ils viennent d'un serveur local),
  récapitulatif financier quotidien et passerelle de paiement en ligne.
- Les références d'inscription créées sur un serveur local portent son numéro (`INS-2026-L1-0001`) pour rester uniques.
- Désactiver un serveur (`PATCH /api/platform/schools/nodes/{n}/active?value=false`) coupe ses échanges ;
  ses données restent sur place et repartent à sa réactivation.

## Authentification

`POST /api/auth/login` → `{ token }`, puis en-tête `Authorization: Bearer <token>` sur chaque requête.
`POST /api/auth/register` crée un compte élève ou parent. Les autres comptes sont créés par l'admin (`POST /api/users`).

Rôles dans une école : `ADMIN`, `TEACHER`, `STUDENT`, `PARENT`, `ACCOUNTANT` (service financier : comptable, caissier). Rôle plateforme : `SUPER_ADMIN`.

`PATCH /api/users/me/password` permet à chacun de changer son mot de passe (ex. mot de passe provisoire reçu à l'inscription).

## Modules

| Module | Package | Principaux endpoints |
|---|---|---|
| Écoles et plateforme | `school`, `tenant` | `GET /api/public/schools`, `GET/PUT /api/school`, `/api/platform/schools` |
| Catalogue (niveaux CP1→Terminale, matières) | `catalog` | `GET /api/levels`, `GET /api/subjects` (publics) |
| Cours, leçons, exercices, ressources | `catalog` | `/api/courses`, `/api/courses/{id}/lessons`, `/api/lessons/{id}`, `/api/lessons/{id}/exercises`, `/api/exercises/{id}/solution`, `/api/courses/{id}/resources` |
| Évaluations et tests | `evaluation` | `/api/assessments`, `POST /api/assessments/{id}/submissions`, `GET /api/submissions/pending`, `PATCH /api/submissions/{id}/grade` |
| Suivi de progression | `progress` | `POST /api/courses/{id}/enroll`, `POST /api/lessons/{id}/start`, `POST /api/lessons/{id}/complete`, `GET /api/progress/me`, `GET /api/students/{id}/progress` |
| Notes et bulletins | `grading` | `POST /api/grades`, `GET /api/students/{id}/grades`, `POST /api/report-cards/generate`, `PATCH /api/report-cards/{id}/appreciations`, `POST /api/report-cards/{id}/publish` |
| Espace parent | `parent` | `/api/parent/children`, `/api/parent/overview`, `/api/parent/children/{id}/progress`, `/grades`, `/report-cards`, `/submissions` |
| Notifications | `notification` | `/api/notifications`, `/unread-count`, `PATCH /{id}/read`, `PATCH /read-all`, `POST /broadcast` |
| Tuteur intelligent | `tutor` | `/api/tutor/conversations`, `POST /api/tutor/conversations/{id}/messages` |
| Vie scolaire (classes, emploi du temps, appel, présences) | `schoollife` | `/api/classes`, `/api/classes/{id}/students/{studentId}`, `/api/classes/{id}/timetable`, `/api/timetable/me`, `/api/schedule-slots`, `/api/attendance/sheet`, `/api/attendance/teacher`, `/api/attendance/day`, `/api/attendance/incidents`, `/api/students/{id}/attendance` |
| Inscriptions | `admission` | `POST /api/admissions` et `GET /api/admissions/track` (publics), `/api/admissions`, `PATCH /{id}/documents`, `POST /{id}/admit`, `POST /{id}/reject`, `/api/admissions/settings/documents` |
| Finances | `finance` | `/api/finance/fee-schedules`, `GET /api/students/{id}/account`, `/api/finance/payments`, `POST /api/payments/declare`, `POST /api/finance/payments/{id}/validate` et `/reject`, `/api/finance/bank-lines/import`, `/api/finance/bank-lines/{id}/match`, `/api/finance/arrears`, `/api/finance/arrears/remind`, `/api/finance/report` |
| Utilisateurs | `user` | `/api/users/me`, `/api/users`, `POST /api/users/{parentId}/children/{childId}` |

### Règles métier
- **Évaluations** : QCM (choix unique/multiple, vrai/faux) et réponses courtes corrigés automatiquement ; questions ouvertes corrigées par l'enseignant. Les réponses sont masquées pour l'élève. Une évaluation `countsInGrades` reporte sa note (sur 20) dans le carnet de notes.
- **Bulletins** : moyenne par matière pondérée par les coefficients des notes, moyenne générale pondérée par les coefficients des matières, rang et min/max dans le niveau. Élèves et parents ne voient que les bulletins publiés.
- **Accès** : un élève ne voit que ses données, un parent celles de ses enfants rattachés, un enseignant ne modifie que ses propres cours.
- **Notifications automatiques** : nouveau cours / évaluation publiés (élèves du niveau), copie corrigée, nouvelle note, bulletin publié, cours terminé, absence ou retard, paiement confirmé ou rejeté, relance d'arriérés (élève + parents), nouvelle demande d'inscription (admin).
- **Emploi du temps** : un créneau ne peut pas chevaucher un autre cours de la même classe, ni un autre cours du même enseignant.
- **Appel** : fait par l'enseignant du cours (ou l'administration) ; l'enseignant qui fait l'appel est noté présent ; l'administration pointe les enseignants absents. Le suivi du jour (`/api/attendance/day`) montre les cours, appels faits, absents et enseignants absents.
- **Inscriptions** : dépôt en ligne sans compte dans l'école choisie (numéro de dossier `INS-AAAA-NNNN`, numéroté dans chaque école), suivi public avec l'école, le numéro et l'email du responsable. L'administration coche les pièces reçues (liste paramétrable) ; un dossier n'est admis que s'il est complet. L'admission crée le compte élève, crée ou rattache le compte parent et affecte la classe ; les mots de passe provisoires ne sont affichés qu'une fois.
- **Frais de scolarité** : un barème par niveau et par année, en tranches avec date limite (somme des tranches = total). Les paiements confirmés couvrent les tranches dans l'ordre ; une tranche échue non couverte est un arriéré. Les élèves peuvent payer en autant de fois qu'ils le souhaitent, sans dépasser le reste à payer.
- **Paiements** : espèces à la caisse → reçu immédiat. Banque, virement, mobile money → le paiement est **déclaré** (au guichet, ou à distance par le parent / l'élève) avec sa référence et reste « en attente » jusqu'au **rapprochement bancaire**. Une référence déjà utilisée est refusée (« brd 110-25 » = « BRD-11025 »).
- **Rapprochement** : import du relevé CSV (`date;référence;montant;libellé`, séparateur `;` ou `,`, dates `AAAA-MM-JJ` ou `JJ/MM/AAAA`). Même référence + même montant → paiement confirmé automatiquement et reçu émis. Les débits et les lignes déjà importées sont ignorés. Un paiement déclaré sans mouvement bancaire depuis plus de 7 jours est signalé (bordereau à vérifier).
- **Récapitulatif quotidien** : une seule notification par jour et par école (18 h, `nanya.finance.digest-cron`) pour l'administration et le service financier de l'école, plutôt qu'une notification par paiement.

## Brancher une IA pour le tuteur

Aucun fournisseur d'IA n'est branché : par défaut `NoAiTutorClient` répond que le tuteur n'est pas activé (les conversations sont tout de même enregistrées, et `aiAvailable` vaut `false`).

Pour brancher l'IA de votre choix, ajoutez une implémentation de `com.nanya.school.tutor.ai.AiTutorClient` :

```java
@Component
@Primary
public class MonFournisseurIa implements AiTutorClient {
    @Override
    public String reply(TutorContext context, List<ChatMessage> history) {
        // context.systemPrompt() contient les consignes pédagogiques + le contexte (niveau, leçon, exercice)
        // history = messages de la conversation, le dernier étant la question de l'élève
        return appelerVotreApi(context.systemPrompt(), history);
    }
}
```

## Brancher une passerelle de paiement (mobile money, banque)

Aucune passerelle n'est branchée : par défaut (`NoPaymentGateway`), les paiements à distance sont confirmés par le rapprochement bancaire. Pour confirmer automatiquement à réception de la notification du fournisseur, implémentez `com.nanya.school.finance.gateway.PaymentGateway` :

```java
@Component
@Primary
public class MonOperateur implements PaymentGateway {
    public String name() { return "Mobile Money"; }
    public boolean isAvailable() { return true; }
    public Optional<GatewayConfirmation> verifyCallback(Map<String, String> headers, String body) {
        // 1. vérifier la signature du fournisseur  2. vérifier que la transaction est réussie
        return Optional.of(new GatewayConfirmation(referenceTransaction, montant));
    }
}
```

Le fournisseur appelle `POST /api/payments/gateway/callback` ; le paiement déclaré portant cette référence et ce montant est confirmé.

## Paramètres

| Propriété | Défaut | Rôle |
|---|---|---|
| `nanya.finance.currency` (`FINANCE_CURRENCY`) | `FCFA` | Devise proposée à la création d'une école (chaque école règle ensuite la sienne) |
| `nanya.finance.digest-cron` (`FINANCE_DIGEST_CRON`) | `0 0 18 * * *` | Heure du récapitulatif financier |
| `nanya.sync.mode` (`SYNC_MODE`) | `cloud` | `cloud` = plateforme en ligne, `local` = serveur d'une école (profil `local`) |
| `nanya.sync.node-id` (`SYNC_NODE_ID`) | `0` | Numéro du serveur (0 pour la plateforme, 1 à 999 pour un serveur local) |
| `nanya.sync.cloud-url` (`SYNC_CLOUD_URL`) | — | Adresse de la plateforme (serveur local) |
| `nanya.sync.node-key` (`SYNC_NODE_KEY`) | — | Clé du serveur local, donnée par la plateforme |
| `nanya.sync.interval-ms` (`SYNC_INTERVAL_MS`) | `60000` | Fréquence de synchronisation |

## Structure

```
src/main/java/com/nanya/school
├── admission/     inscriptions en ligne, pièces, admission
├── auth/          inscription, connexion
├── catalog/       niveaux, matières, cours, leçons, exercices, ressources
├── common/        entité de base, exceptions, trimestres, année scolaire
├── config/        sécurité, Swagger, données de démo
├── evaluation/    évaluations, questions, copies, correction
├── finance/       barèmes, paiements, rapprochement bancaire, arriérés, rapports
├── grading/       notes, bulletins
├── notification/  notifications
├── parent/        espace parent
├── progress/      inscriptions aux cours, progression, tableau de bord
├── school/        écoles, réglages de l'établissement, administration de la plateforme
├── schoollife/    classes, emploi du temps, appel, présences
├── security/      JWT
├── sync/          architecture hybride : identifiants, journal, synchronisation plateforme ⇄ serveur local
├── tenant/        école courante et filtrage automatique des données par école
├── tutor/         tuteur IA (conversations + point d'extension AiTutorClient)
└── user/          utilisateurs, rôles, règles d'accès
```
