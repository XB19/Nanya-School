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

| Rôle | Email |
|---|---|
| Admin | admin@nanya.school |
| Enseignant | prof@nanya.school |
| Élève (6e) | eleve@nanya.school |
| Parent (de l'élève) | parent@nanya.school |

Production (PostgreSQL) :

```bash
SPRING_PROFILES_ACTIVE=prod DB_URL=jdbc:postgresql://host:5432/nanya_school \
DB_USERNAME=... DB_PASSWORD=... JWT_SECRET=<base64, 32 octets min> ./mvnw spring-boot:run
```

> Sous Windows, si Maven indique que `JAVA_HOME` est invalide, retirez les guillemets de la variable
> (`C:\Program Files\Java\jdk-17` et non `"C:\Program Files\Java\jdk-17"`).

## Authentification

`POST /api/auth/login` → `{ token }`, puis en-tête `Authorization: Bearer <token>` sur chaque requête.
`POST /api/auth/register` crée un compte élève ou parent. Les autres comptes sont créés par l'admin (`POST /api/users`).

Rôles : `ADMIN`, `TEACHER`, `STUDENT`, `PARENT`.

## Modules

| Module | Package | Principaux endpoints |
|---|---|---|
| Catalogue (niveaux CP1→Terminale, matières) | `catalog` | `GET /api/levels`, `GET /api/subjects` (publics) |
| Cours, leçons, exercices, ressources | `catalog` | `/api/courses`, `/api/courses/{id}/lessons`, `/api/lessons/{id}`, `/api/lessons/{id}/exercises`, `/api/exercises/{id}/solution`, `/api/courses/{id}/resources` |
| Évaluations et tests | `evaluation` | `/api/assessments`, `POST /api/assessments/{id}/submissions`, `GET /api/submissions/pending`, `PATCH /api/submissions/{id}/grade` |
| Suivi de progression | `progress` | `POST /api/courses/{id}/enroll`, `POST /api/lessons/{id}/start`, `POST /api/lessons/{id}/complete`, `GET /api/progress/me`, `GET /api/students/{id}/progress` |
| Notes et bulletins | `grading` | `POST /api/grades`, `GET /api/students/{id}/grades`, `POST /api/report-cards/generate`, `PATCH /api/report-cards/{id}/appreciations`, `POST /api/report-cards/{id}/publish` |
| Espace parent | `parent` | `/api/parent/children`, `/api/parent/overview`, `/api/parent/children/{id}/progress`, `/grades`, `/report-cards`, `/submissions` |
| Notifications | `notification` | `/api/notifications`, `/unread-count`, `PATCH /{id}/read`, `PATCH /read-all`, `POST /broadcast` |
| Tuteur intelligent | `tutor` | `/api/tutor/conversations`, `POST /api/tutor/conversations/{id}/messages` |
| Utilisateurs | `user` | `/api/users/me`, `/api/users`, `POST /api/users/{parentId}/children/{childId}` |

### Règles métier
- **Évaluations** : QCM (choix unique/multiple, vrai/faux) et réponses courtes corrigés automatiquement ; questions ouvertes corrigées par l'enseignant. Les réponses sont masquées pour l'élève. Une évaluation `countsInGrades` reporte sa note (sur 20) dans le carnet de notes.
- **Bulletins** : moyenne par matière pondérée par les coefficients des notes, moyenne générale pondérée par les coefficients des matières, rang et min/max dans le niveau. Élèves et parents ne voient que les bulletins publiés.
- **Accès** : un élève ne voit que ses données, un parent celles de ses enfants rattachés, un enseignant ne modifie que ses propres cours.
- **Notifications automatiques** : nouveau cours / évaluation publiés (élèves du niveau), copie corrigée, nouvelle note, bulletin publié, cours terminé (élève + parents).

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

## Structure

```
src/main/java/com/nanya/school
├── auth/          inscription, connexion
├── catalog/       niveaux, matières, cours, leçons, exercices, ressources
├── common/        entité de base, exceptions, trimestres, année scolaire
├── config/        sécurité, Swagger, données de démo
├── evaluation/    évaluations, questions, copies, correction
├── grading/       notes, bulletins
├── notification/  notifications
├── parent/        espace parent
├── progress/      inscriptions, progression, tableau de bord
├── security/      JWT
├── tutor/         tuteur IA (conversations + point d'extension AiTutorClient)
└── user/          utilisateurs, rôles, règles d'accès
```
