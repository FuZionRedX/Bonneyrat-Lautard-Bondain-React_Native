<!-- markdownlint-disable MD033 MD041 -- centered HTML header, GitHub has no markdown for it -->
<p align="center">
  <img src="assets/images/logo-cropped.png" alt="VitalSync logo" width="160" />
</p>

<h1 align="center">VitalSync</h1>

<p align="center"><i>Tell it your height and weight. It plans your week.</i></p>

<p align="center">
  <img src="https://img.shields.io/badge/expo-58-111111?style=flat-square&logo=expo" alt="Expo SDK 58" />
  <img src="https://img.shields.io/badge/react%20native-0.88-111111?style=flat-square&logo=react" alt="React Native 0.88" />
  <img src="https://img.shields.io/badge/typescript-6.0-111111?style=flat-square&logo=typescript" alt="TypeScript 6.0" />
  <img src="https://img.shields.io/badge/platforms-android%20%7C%20ios%20%7C%20web-111111?style=flat-square" alt="Android, iOS and Web" />
</p>

<p align="center">
  <b>64 meals &middot; 7-day planner &middot; 4 languages &middot; 17 tests</b>
</p>

---

You know the drill. You open a diet app, it asks for your weight, then shows you the same salad every day.

VitalSync computes your BMI and BMR, sets a daily calorie target, and builds a different plan for each day of the week. Then it writes your grocery list. Then it reads the barcode on what you bought.

## The planner

Plan today or any of the next six days. Each day has breakfast, lunch, dinner and snacks, a running calorie total, and a warning when you go over your limit. One tap applies a suggested plan to the whole week, with a different combo every day. Another tap clears a day.

Not in the list? Add your own food to the day's plan.

## The suggestions

The Recipes tab picks meal combos that fit your calorie target, from 64 meals in `data/meals.json`. Every meal's total is the sum of its ingredients, so the numbers add up. The logic lives in `lib/suggest.ts` and `lib/nutrition.ts`, and both are tested.

## The scanner

Point the camera at a barcode. VitalSync asks the [Open Food Facts API](https://world.openfoodfacts.org/data) for the product: name, nutrition per 100 g, Nutri-Score. Then it lists every additive with its name, its role and its risk level, from the Open Food Facts taxonomy endpoint. No API key needed.

## The groceries

The grocery list merges every ingredient across the meals you planned. One line per ingredient, not one line per meal.

## Everything else

- **Home:** tip of the day, three rotating recipes and short articles (`data/news.json`).
- **Meal history:** past and upcoming meals, week by week.
- **Profile:** health data, goals, password change, account deletion.
- **Languages:** English, French, Spanish and German, saved to your account.
- **Theme:** light and dark, saved to your account too.
- **Navigation:** swipe left or right between the main tabs.

## How it works

The app is Expo Router with file-based routing. State lives in three React contexts: profile, meal plan, language. Plans and profiles are saved by a small PHP REST API backed by MySQL. Product data comes from Open Food Facts.

```text
app/              screens (tabs in app/(tabs)/, plus scan, settings, history, setup)
components/ui/    shared UI kit
contexts/         profile, meal plan, language
constants/        meal categories, theme tokens
lib/              API calls, nutrition, suggestions, Open Food Facts, translations
data/             meals.json, news.json
PHP/              REST endpoints, auth, health_app.sql
```

## Install

You need [Node.js](https://nodejs.org/) (LTS) and a PHP server with MySQL, such as XAMPP.

```bash
git clone https://github.com/FuZionRedX/Bonneyrat-Lautard-Bondain-React_Native.git
cd Bonneyrat-Lautard-Bondain-React_Native
npm install
npm start
```

Then set up the backend:

1. Import `PHP/health_app.sql` into MySQL.
2. Copy the `PHP/` files to your web server's document root, for example `htdocs/health_app/`.
3. Put your database credentials in `PHP/config.php`.

The app finds the backend's IP from Expo's dev server, so a phone on the same network works without config.

Imported the database before the language setting existed? Run this once, or every login fails with "Connection failed":

```sql
ALTER TABLE users ADD COLUMN language varchar(2) DEFAULT NULL;
```

## Commands

| Command | What it does |
| ------- | ------------ |
| `npm start` | Starts the Expo dev server. Scan the QR code with Expo Go. |
| `npm run android` | Opens the app in the Android emulator. |
| `npm run ios` | Opens the app in the iOS simulator. |
| `npm run web` | Opens the app in the browser. |
| `npm test` | Runs the unit tests in `lib/`: calorie maths, suggestions, meal data, Open Food Facts parsing, translations. |
| `npm run lint` | Runs `expo lint`. |

GitHub Actions runs `tsc`, `expo lint`, `npm test` and a PHP syntax check on every push.

## FAQ

**Is my data sent anywhere?**
Your profile and plans go to your own PHP backend. Only scanned barcodes go to Open Food Facts.

**Do I need an Open Food Facts account?**
No. Reading product data is free and needs no key.

**What if a product is not in Open Food Facts?**
The scanner says so. Add the food to your plan by hand instead.

## Team

| Name | GitHub |
| ---- | ------ |
| Olivier Bonneyrat | [@FuZionRedX](https://github.com/FuZionRedX) |
| Victor Bondain | [@VictorB](https://github.com/VictorB) |
| Romain Lautard | [@rominou007](https://github.com/rominou007) |

---

<p align="center"><sub>Built with Expo and React Native for the ECE Paris Application Development course.</sub></p>
