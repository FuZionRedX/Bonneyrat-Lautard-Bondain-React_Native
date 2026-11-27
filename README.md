<!-- markdownlint-disable MD033 MD041 -- centered HTML header, GitHub has no markdown for it -->
<h1 align="center">VitalSync</h1>

<p align="center"><i>Tu manges. Elle compte. Tu n'y penses plus.</i></p>

<p align="center">
  <img src="https://img.shields.io/badge/expo-58-111111?style=flat-square&logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/react%20native-0.88-111111?style=flat-square&logo=react" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/typescript-6.0-111111?style=flat-square&logo=typescript" alt="TypeScript 6.0" />
  <img src="https://img.shields.io/badge/plateformes-android%20%7C%20ios%20%7C%20web-111111?style=flat-square" alt="Android, iOS et Web" />
</p>

<p align="center">
  <img src="assets/readme/hero.png" alt="VitalSync, appli mobile iOS et Android : 64 recettes, 4 repas par jour, 7 jours planifiés, 1 liste de courses" width="720" />
</p>

<p align="center">
  <b>64 recettes &middot; 7 jours planifiés &middot; 4 langues &middot; 17 tests</b>
</p>

---

Tu connais la chanson. Tu ouvres une appli de régime, elle te demande ton poids, puis elle te sert la même salade tous les jours.

VitalSync calcule ton IMC et ton métabolisme de base, fixe ton objectif calorique du jour et construit un plan différent pour chaque jour de la semaine. Ensuite, elle écrit ta liste de courses. Ensuite, elle lit le code-barres de ce que tu as acheté.

## Avant / après

<p align="center">
  <img src="assets/readme/before-after.png" alt="Sans VitalSync, 5 étapes : calculer ton IMC à la main, chercher ton métabolisme de base, trouver des recettes qui tombent juste, additionner les calories de chaque repas, recopier tous les ingrédients sur un papier. Avec VitalSync, 1 bouton : Semaine, 7 jours planifiés, liste de courses incluse." width="720" />
</p>

Sans VitalSync, prévoir sa semaine, c'est un tableur et cinq corvées. Avec, c'est le bouton Semaine.

## Le planning

<p align="center">
  <img src="assets/readme/week.png" alt="Écran d'accueil le samedi 21 novembre : 2 128 kcal prévues sur 2 133 (100 %), 6 repas, conseil du jour, et les recettes du jour comme Pear and Cheese Plate (220 kcal) et Trail Mix (230 kcal)" width="480" />
</p>

Planifie aujourd'hui ou n'importe lequel des six jours suivants. Chaque jour a son petit-déjeuner, son déjeuner, son dîner et ses collations, un total de calories en direct, et une alerte quand tu dépasses ta limite. Un tap applique un plan suggéré à toute la semaine, avec un combo différent chaque jour. Un autre tap vide une journée.

Un aliment absent de la liste ? Ajoute-le toi-même au plan du jour.

## Les suggestions

<p align="center">
  <img src="assets/readme/numbers.png" alt="Zéro calcul, et pourtant sur mesure : 64 recettes, 16 par type de repas, du petit-déjeuner à la collation ; 7 jours de repas planifiés en un seul geste, liste de courses comprise. Objectif calorique calculé à partir de ton IMC et de ton métabolisme de base." width="600" />
</p>

L'onglet Recettes choisit des combinaisons de repas qui collent à ton objectif calorique, parmi les 64 repas de `data/meals.json`. Le total de chaque repas est la somme de ses ingrédients, donc les chiffres tombent juste. La logique vit dans `lib/suggest.ts` et `lib/nutrition.ts`, et les deux sont testés.

## Le scanner

Vise un code-barres avec l'appareil photo. VitalSync interroge l'[API Open Food Facts](https://world.openfoodfacts.org/data) pour obtenir le produit : nom, valeurs nutritionnelles pour 100 g, Nutri-Score. Puis elle liste chaque additif avec son nom, son rôle et son niveau de risque, via l'endpoint taxonomie d'Open Food Facts. Pas besoin de clé d'API.

## Les courses

La liste de courses fusionne les ingrédients de tous les repas planifiés. Une ligne par ingrédient, pas une ligne par repas.

## Tout le reste

- **Accueil :** conseil du jour, trois recettes qui tournent et des articles courts (`data/news.json`).
- **Historique :** repas passés et à venir, semaine par semaine.
- **Profil :** données de santé, objectifs, changement de mot de passe, suppression du compte.
- **Langues :** anglais, français, espagnol et allemand, enregistrées sur ton compte.
- **Thème :** clair ou sombre, enregistré sur ton compte aussi.
- **Navigation :** swipe à gauche ou à droite entre les onglets principaux.

## Comment ça marche

L'appli utilise Expo Router, avec un routage basé sur les fichiers. L'état vit dans trois contextes React : profil, plan de repas, langue. Les plans et les profils sont enregistrés par une petite API REST en PHP, avec MySQL derrière. Les données produit viennent d'Open Food Facts.

```text
app/              écrans (onglets dans app/(tabs)/, plus scan, réglages, historique, inscription)
components/ui/    kit UI partagé
contexts/         profil, plan de repas, langue
constants/        catégories de repas, couleurs du thème
lib/              appels API, nutrition, suggestions, Open Food Facts, traductions
data/             meals.json, news.json
PHP/              endpoints REST, authentification, health_app.sql
```

## Installation

Il te faut [Node.js](https://nodejs.org/) (LTS) et un serveur PHP avec MySQL, par exemple XAMPP.

```bash
git clone https://github.com/FuZionRedX/Bonneyrat-Lautard-Bondain-React_Native.git
cd Bonneyrat-Lautard-Bondain-React_Native
npm install
npm start
```

Ensuite, installe le backend :

1. Importe `PHP/health_app.sql` dans MySQL.
2. Copie les fichiers de `PHP/` à la racine de ton serveur web, par exemple `htdocs/health_app/`.
3. Mets tes identifiants de base de données dans `PHP/config.php`.

L'appli trouve l'IP du backend via le serveur de dev d'Expo : un téléphone sur le même réseau marche sans configuration.

Tu as importé la base avant l'arrivée du réglage de langue ? Lance ceci une fois, sinon chaque connexion échoue avec « Connection failed » :

```sql
ALTER TABLE users ADD COLUMN language varchar(2) DEFAULT NULL;
```

## Commandes

| Commande | Ce qu'elle fait |
| -------- | --------------- |
| `npm start` | Lance le serveur de dev Expo. Scanne le QR code avec Expo Go. |
| `npm run android` | Ouvre l'appli dans l'émulateur Android. |
| `npm run ios` | Ouvre l'appli dans le simulateur iOS. |
| `npm run web` | Ouvre l'appli dans le navigateur. |
| `npm test` | Lance les tests unitaires de `lib/` : calculs de calories, suggestions, données des repas, lecture d'Open Food Facts, traductions. |
| `npm run lint` | Lance `expo lint`. |

GitHub Actions lance `tsc`, `expo lint`, `npm test` et une vérification de syntaxe PHP à chaque push.

## FAQ

**Mes données partent-elles quelque part ?**
Ton profil et tes plans vont vers ton propre backend PHP. Seuls les codes-barres scannés partent vers Open Food Facts.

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
