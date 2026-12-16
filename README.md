<!-- markdownlint-disable MD033 MD041 -- centered HTML header, GitHub has no markdown for it -->
<h1 align="center">VitalSync</h1>

<p align="center">
  <img src="https://img.shields.io/badge/expo-58-111111?style=flat-square&logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/react%20native-0.88-111111?style=flat-square&logo=react" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/typescript-6.0-111111?style=flat-square&logo=typescript" alt="TypeScript 6.0" />
  <img src="https://img.shields.io/badge/plateformes-android%20%7C%20ios%20%7C%20web-111111?style=flat-square" alt="Android, iOS et Web" />
</p>

<p align="center">
  <img src="app/assets/readme/hero.png" alt="VitalSync, appli mobile iOS et Android : 64 recettes, 4 repas par jour, 7 jours planifiés, 1 liste de courses" width="720" />
</p>

<p align="center">
  <b>4 langues &middot; 17 tests &middot; scanner Open Food Facts</b>
</p>

---

Tu connais la chanson. Tu ouvres une appli de régime, elle te demande ton poids, puis elle te sert la même salade tous les jours.

VitalSync, elle, change de menu chaque jour de la semaine. Et elle lit le code-barres de ce que tu as acheté.

## Télécharger

L'APK Android se télécharge sur **[health.obonneyrat.fr](https://health.obonneyrat.fr)** (Android 7.0 ou plus, téléphones 64 bits). L'appli n'est pas sur le Play Store : Android demande une fois d'autoriser l'installation depuis le navigateur.

## Avant / après

<p align="center">
  <img src="app/assets/readme/before-after.png" alt="Sans VitalSync, 5 étapes : calculer ton IMC à la main, chercher ton métabolisme de base, trouver des recettes qui tombent juste, additionner les calories de chaque repas, recopier tous les ingrédients sur un papier. Avec VitalSync, 1 bouton : Semaine, 7 jours planifiés, liste de courses incluse." width="720" />
</p>

## Le planning

<p align="center">
  <img src="app/assets/readme/week.png" alt="Écran d'accueil le samedi 21 novembre : 2 128 kcal prévues sur 2 133 (100 %), 6 repas, conseil du jour, et les recettes du jour comme Pear and Cheese Plate (220 kcal) et Trail Mix (230 kcal)" width="480" />
</p>

Planifie aujourd'hui ou n'importe lequel des six jours suivants. Une alerte s'affiche quand tu dépasses ta limite. Le bouton Semaine met un combo différent chaque jour. Un autre tap vide une journée.

Un aliment absent de la liste ? Ajoute-le toi-même au plan du jour.

## Les suggestions

<p align="center">
  <img src="app/assets/readme/numbers.png" alt="Zéro calcul, et pourtant sur mesure : 64 recettes, 16 par type de repas, du petit-déjeuner à la collation ; 7 jours de repas planifiés en un seul geste, liste de courses comprise. Objectif calorique calculé à partir de ton IMC et de ton métabolisme de base." width="600" />
</p>

L'onglet Recettes choisit des combinaisons de repas qui collent à ton objectif calorique, parmi de vraies recettes (photo, calories par portion, ingrédients) de l'[API fatsecret Platform](https://platform.fatsecret.com). Le backend PHP (`api/recipes.php`) cherche des recettes sous l'objectif de chaque type de repas. La logique de combinaison vit dans `app/src/lib/suggest.ts` et `app/src/lib/nutrition.ts`, et les deux sont testés.

fatsecret n'autorise à garder que l'identifiant d'une recette : les plans enregistrés ne stockent donc que des identifiants, et le backend redemande le reste (avec un cache de 24 h au plus).

Les recettes fatsecret sont en anglais américain. Le backend convertit les unités en métrique (tasses en ml, onces et livres en g, °F en °C ; les cuillères restent) et traduit le texte dans la langue de l'appli avec l'[API MyMemory](https://mymemory.translated.net/doc/spec.php), gratuite et sans compte. Sans compte, MyMemory permet 5 000 caractères par jour : au-delà, le texte reste en anglais jusqu'au lendemain.

## Le scanner

Vise un code-barres avec l'appareil photo. VitalSync interroge l'[API Open Food Facts](https://world.openfoodfacts.org/data) pour obtenir le produit : nom, valeurs nutritionnelles pour 100 g, Nutri-Score. Puis elle liste chaque additif avec son nom, son rôle et son niveau de risque, via l'endpoint taxonomie d'Open Food Facts. Pas besoin de clé d'API.

## Les courses

La liste de courses fusionne les ingrédients de tous les repas planifiés. Une ligne par ingrédient, pas une ligne par repas.

## Tout le reste

- **Articles :** des articles courts sur l'accueil (`app/src/data/news.json`).
- **Historique :** repas passés et à venir, semaine par semaine.
- **Connexion :** email et mot de passe, ou Google et GitHub. À la première connexion avec Google ou GitHub, le formulaire de profil s'ouvre déjà rempli avec ton nom et ton email : il ne reste que tes mensurations et ton objectif.
- **Profil :** données de santé, objectifs, changement d'email et de mot de passe (avec un code envoyé par email), suppression du compte.
- **Langues :** anglais, français, espagnol et allemand, enregistrées sur ton compte.
- **Navigation :** swipe à gauche ou à droite entre les onglets principaux.

## Comment ça marche

L'appli utilise Expo Router, avec un routage basé sur les fichiers. L'état vit dans trois contextes React : profil, plan de repas, langue. Les plans et les profils sont enregistrés par une petite API REST en PHP, avec MySQL derrière. Les données produit viennent d'Open Food Facts.

```text
app/                   l'appli mobile (projet Expo)
  assets/              images
  src/app/             écrans (onglets dans src/app/(tabs)/, plus scan, réglages, historique, inscription)
  src/components/ui/   kit UI partagé
  src/contexts/        profil, plan de repas, langue
  src/constants/       catégories de repas, couleurs du thème
  src/lib/             appels API, nutrition, suggestions, Open Food Facts, traductions
  src/data/            news.json
  plugins/             plugin Expo qui signe les APK de release
api/                   backend PHP : endpoints REST, authentification, health_app.sql
web/                   le site de téléchargement de l'APK (page statique)
```

## Installation

Il te faut [Node.js](https://nodejs.org/) (LTS) et un serveur PHP avec MySQL, par exemple XAMPP.

```bash
git clone https://github.com/FuZionRedX/Bonneyrat-Lautard-Bondain-React_Native.git
cd Bonneyrat-Lautard-Bondain-React_Native/app
npm install
npm start
```

Ensuite, installe le backend :

1. Importe `api/health_app.sql` dans MySQL.
2. Copie les fichiers de `api/` à la racine de ton serveur web, par exemple `htdocs/health_app/`.
3. Mets tes identifiants de base de données dans `api/config.php`.
4. Crée une clé sur [platform.fatsecret.com](https://platform.fatsecret.com) (offre gratuite). Copie `api/fatsecret_keys.example.php` en `api/fatsecret_keys.php` (ignoré par git) et colle ton Client ID et ton Client Secret.
5. Dans ton compte fatsecret, autorise l'IP publique du PC qui fait tourner PHP (`curl https://api.ipify.org` la donne). fatsecret refuse les autres IP : refais-le si tu changes de réseau.
6. Changer de mot de passe ou d'email demande d'abord un code envoyé par email. Le serveur l'envoie par SMTP depuis un compte Gmail : active la validation en deux étapes, crée un [mot de passe d'application](https://myaccount.google.com/apppasswords), puis copie `api/mail_keys.example.php` en `api/mail_keys.php` (ignoré par git) et remplis l'adresse et ce mot de passe.

L'appli trouve l'IP du backend via le serveur de dev d'Expo : un téléphone sur le même réseau marche sans configuration.

Tu as importé la base avant l'arrivée du réglage de langue ? Lance ceci une fois, sinon chaque connexion échoue avec « Connection failed » :

```sql
ALTER TABLE users ADD COLUMN language varchar(2) DEFAULT NULL;
```

Tu as importé la base avant l'arrivée des recettes favorites ? Crée la table une fois :

```sql
CREATE TABLE favorite_recipes (
  user_email varchar(255) NOT NULL,
  recipe_id bigint(20) NOT NULL,
  created_at timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (user_email, recipe_id),
  CONSTRAINT fk_favorite_recipes_user FOREIGN KEY (user_email) REFERENCES users (email) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
```

Tu as importé la base avant l'arrivée du code par email ? Crée la table une fois, sinon les changements d'email et de mot de passe échouent :

```sql
CREATE TABLE password_codes (
  user_email varchar(255) NOT NULL PRIMARY KEY,
  code_hash char(64) NOT NULL,
  expires_at datetime NOT NULL,
  attempts tinyint(4) NOT NULL DEFAULT 0,
  CONSTRAINT fk_password_codes_user FOREIGN KEY (user_email) REFERENCES users (email) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
```

## Construire l'APK

Google et GitHub ne marchent pas dans Expo Go : il faut un vrai APK. Sous Windows, il te faut :

1. **Java 17 ou plus.** Celui d'Android Studio suffit : mets `JAVA_HOME` sur `C:\Program Files\Android\Android Studio\jbr`.
2. **Le SDK Android.** `npx expo prebuild` crée `app/android/`. Ajoute ensuite `sdk.dir` dans `app/android/local.properties`, ou mets `ANDROID_HOME`.
3. **CMake 3.31.6** (`sdkmanager "cmake;3.31.6"`), avec `cmake.dir` dans `local.properties`. Le ninja du CMake 3.22.1 par défaut ne gère pas les chemins longs de Windows et échoue sur « build.ninja still dirty after 100 tries ».
4. **La clé de release.** `app/plugins/withReleaseSigning.js` lit le keystore et ses mots de passe dans `~/.gradle/gradle.properties` (`VITALSYNC_UPLOAD_STORE_FILE`, `_STORE_PASSWORD`, `_KEY_ALIAS`, `_KEY_PASSWORD`), hors du dépôt. Sans eux, l'APK est signé avec la clé de debug publique de React Native.

Puis, depuis `app/android` :

```powershell
.\gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

L'APK sort dans `app/android/app/build/outputs/apk/release/`. `web/README.md` explique comment le publier sur le site.

Pour la connexion Google, chaque clé de signature a besoin de son ID client Android dans Google Cloud (paquet `com.vitalsync.app` et SHA-1 de la clé), et `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` doit être dans `app/.env.local`.

## Commandes

| Commande | Ce qu'elle fait |
| -------- | --------------- |
| `npm start` | Lance le serveur de dev Expo. Scanne le QR code avec Expo Go. |
| `npm run android` | Ouvre l'appli dans l'émulateur Android. |
| `npm run ios` | Ouvre l'appli dans le simulateur iOS. |
| `npm run web` | Ouvre l'appli dans le navigateur. |
| `npm test` | Lance les tests unitaires de `app/src/lib/` : calculs de calories, suggestions, lecture d'Open Food Facts, traductions. |
| `npm run lint` | Lance `expo lint`. |

GitHub Actions lance `tsc`, `expo lint`, `npm test` et une vérification de syntaxe PHP à chaque push.

## FAQ

**Mes données partent-elles quelque part ?**
Ton profil et tes plans vont vers ton propre backend PHP. Les codes-barres scannés partent vers Open Food Facts. Ton backend envoie à fatsecret tes objectifs caloriques et les identifiants de recettes, rien d'autre. Le texte des recettes (jamais tes données) part vers MyMemory pour la traduction.

**Faut-il un compte Open Food Facts ?**
Non. La lecture des données produit est gratuite et sans clé.

**Et si un produit n'est pas dans Open Food Facts ?**
Le scanner te le dit. Ajoute alors l'aliment à ton plan à la main.

## Équipe

| Nom | GitHub |
| --- | ------ |
| Olivier Bonneyrat | [@FuZionRedX](https://github.com/FuZionRedX) |
| Victor Bondain | [@VictorB](https://github.com/VictorB) |
| Romain Lautard | [@rominou007](https://github.com/rominou007) |

---

<p align="center"><sub>Développé avec Expo et React Native pour le cours Application Development de l'ECE Paris.</sub></p>
