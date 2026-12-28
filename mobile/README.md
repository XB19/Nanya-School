# NANYA SCHOOL — application mobile

Application Android et iPhone pour les **élèves** et les **parents**. Elle utilise le même serveur, les mêmes comptes et les mêmes données que le site : ce qui est fait d'un côté se retrouve de l'autre. Les professeurs et l'administration continuent sur le site.

## Essayer sur son téléphone

Le téléphone et l'ordinateur doivent être sur le **même Wi-Fi**.

1. Sur le téléphone, installer **Expo Go** (Play Store ou App Store).
2. Sur l'ordinateur, ouvrir trois terminaux :

```bash
# Terminal 1 : le serveur
cd backend && ./mvnw spring-boot:run

# Terminal 2 : le site (--host laisse le téléphone lire les schémas des leçons)
cd frontend && npm install && npm run dev -- --host

# Terminal 3 : l'application
cd mobile && npm install && npm start
```

3. Scanner le QR code avec Expo Go (Android) ou l'appareil photo (iPhone).
4. Se connecter : `eleve@nanya.school` ou `parent@nanya.school`, mot de passe `password123`.

L'application trouve seule l'adresse de l'ordinateur.

**« Impossible de joindre le serveur »** : vérifier le Wi-Fi, puis autoriser Java et Node.js dans le pare-feu de l'ordinateur (ports 8080, 5173 et 8081). On peut aussi saisir l'adresse à la main dans « Adresse du serveur » sur l'écran de connexion (exemple : `192.168.1.20:8080`).

**Expo Go annonce une version incompatible** : mettre Expo Go à jour. L'application utilise Expo SDK 58.

## Créer le fichier APK

Il faut que le serveur soit en ligne (en `https`) et un compte gratuit sur expo.dev.

1. Dans `eas.json`, ajouter l'adresse du serveur au profil `preview` (et `production`) :

```json
"env": { "EXPO_PUBLIC_API_URL": "https://votre-domaine.tg" }
```

   Si le site a une autre adresse que le serveur, ajouter aussi `EXPO_PUBLIC_SITE_URL`.

2. Lancer :

```bash
npm install -g eas-cli
eas login
npm run apk
```

Expo fabrique l'APK et donne un lien pour l'installer. Le profil `production` donne le fichier pour le Play Store.

## Sans Internet

- Chaque page déjà ouverte reste lisible. « Enregistrer sur le téléphone », dans un cours, garde toutes ses leçons, exercices, solutions et schémas.
- Une leçon terminée hors connexion est envoyée dès que le serveur répond.
- Les réponses d'une évaluation restent sur le téléphone jusqu'à l'envoi ; rendre la copie demande Internet.
- « Se déconnecter » efface du téléphone les données du compte.

## Bon à savoir

- **Session de 24 h** : c'est la règle actuelle du serveur. Pour demander le mot de passe moins souvent, définir `JWT_EXPIRATION_MS` sur le backend (604800000 = 7 jours). Ce réglage vaut aussi pour le site.
- **Notifications** : elles sont lues quand l'application est ouverte. Les recevoir application fermée demande un ajout côté serveur (non fait).
- `npm run verifier` contrôle le code.

## Organisation

- `src/app/` — les écrans (un fichier par adresse) ; `(tabs)/` contient les onglets
- `src/views/` — blocs partagés entre l'élève et le parent
- `src/components/` — éléments visuels
- `src/lib/` — serveur, connexion, copies hors ligne, envois en attente
- `src/theme.ts` — couleurs et polices, reprises du site
- `src/lib/types.ts` — copie de `frontend/src/api/types.ts` : à reprendre si l'API change
