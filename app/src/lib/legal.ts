// Texts of the three legal pages opened from Settings, per language.
// Kept out of TRANSLATIONS: they are paragraphs, not UI strings.
import type { Language } from "./translations";

export type LegalPage = "Terms and conditions of use" | "Personal data protection policy" | "Cookie policy";

export const LEGAL_TEXTS: Record<Language, Record<LegalPage, string>> = {
  en: {
    "Terms and conditions of use":
      "VitalSync is a student project made at ECE. It suggests meals from your age, height, weight and goal.\n\n" +
      "The calorie targets are estimates based on the Mifflin-St Jeor formula. They are not medical advice: talk to a doctor or a dietitian before changing your diet, especially if you are ill or pregnant. The app is for adults: you must be 18 or older.\n\n" +
      "Recipes come from FatSecret, and product information from Open Food Facts. We cannot guarantee that this information is complete or correct.\n\n" +
      "You can stop using the app and delete your account at any time in Settings.",
    "Personal data protection policy":
      "Who we are: VitalSync is a student project by Bonneyrat, Lautard and Bondain at ECE. Contact: support@vitalsync.app.\n\n" +
      "What we store: your email, name, age, gender, height, weight and goal, your language and theme, your meal plans, grocery ticks and favourite recipes, and the date you gave your consent. Your password and login sessions are stored hashed, never in clear text.\n\n" +
      "Why, and on what basis: only to calculate your targets and show your plans. Your height, weight and BMI are health data, so we process them only with the explicit consent you give at sign-up (GDPR art. 6(1)(a) and 9(2)(a)). Your data is not sold or shared.\n\n" +
      "How long: your account data until you delete your account. Meal plans are deleted after 90 days. A login session ends after 30 days without use.\n\n" +
      "Other services: recipe searches go to FatSecret (USA), recipe texts to MyMemory for translation, and scanned barcodes to Open Food Facts. These requests contain no account data. Recipe and product photos load directly from FatSecret and Open Food Facts, so like any website they see your IP address.\n\n" +
      "Your rights: get a copy of your data (Settings > Download my data), correct it (Edit personal information, Change email), delete it and withdraw your consent (Delete my account). You can also complain to your data protection authority: the CNIL in France or the ICO in the UK.",
    "Cookie policy":
      "VitalSync uses no cookies and no tracking or advertising tools.\n\n" +
      "The app keeps two settings on your device: your theme and the email of the last account you used, so the login form is filled in. Deleting your account removes the email.",
  },
  fr: {
    "Terms and conditions of use":
      "VitalSync est un projet étudiant réalisé à l'ECE. L'application propose des repas selon ton âge, ta taille, ton poids et ton objectif.\n\n" +
      "Les objectifs caloriques sont des estimations basées sur la formule de Mifflin-St Jeor. Ce ne sont pas des conseils médicaux : parle à un médecin ou à un diététicien avant de changer ton alimentation, surtout si tu es malade ou enceinte. L'application est réservée aux adultes : tu dois avoir au moins 18 ans.\n\n" +
      "Les recettes viennent de FatSecret et les informations produit d'Open Food Facts. Nous ne pouvons pas garantir qu'elles soient complètes ou exactes.\n\n" +
      "Tu peux arrêter d'utiliser l'application et supprimer ton compte à tout moment dans les Paramètres.",
    "Personal data protection policy":
      "Qui sommes-nous : VitalSync est un projet étudiant de Bonneyrat, Lautard et Bondain à l'ECE. Contact : support@vitalsync.app.\n\n" +
      "Ce que nous enregistrons : ton email, ton nom, ton âge, ton genre, ta taille, ton poids et ton objectif, ta langue et ton thème, tes plans de repas, tes courses cochées et tes recettes favorites, ainsi que la date de ton consentement. Ton mot de passe et tes sessions de connexion sont stockés hachés, jamais en clair.\n\n" +
      "Pourquoi, et sur quelle base : uniquement pour calculer tes objectifs et afficher tes plans. Ta taille, ton poids et ton IMC sont des données de santé : nous les traitons seulement avec le consentement explicite que tu donnes à l'inscription (RGPD art. 6(1)(a) et 9(2)(a)). Tes données ne sont ni vendues ni partagées.\n\n" +
      "Combien de temps : les données de ton compte jusqu'à sa suppression. Les plans de repas sont supprimés après 90 jours. Une session de connexion se termine après 30 jours sans utilisation.\n\n" +
      "Autres services : les recherches de recettes vont à FatSecret (États-Unis), les textes des recettes à MyMemory pour la traduction, et les codes-barres scannés à Open Food Facts. Ces requêtes ne contiennent aucune donnée de ton compte. Les photos des recettes et des produits sont chargées directement depuis FatSecret et Open Food Facts : comme tout site web, ils voient ton adresse IP.\n\n" +
      "Tes droits : obtenir une copie de tes données (Paramètres > Télécharger mes données), les corriger (Modifier mes informations, Changer l'email), les supprimer et retirer ton consentement (Supprimer mon compte). Tu peux aussi saisir l'autorité de protection des données : la CNIL en France ou l'ICO au Royaume-Uni.",
    "Cookie policy":
      "VitalSync n'utilise aucun cookie ni aucun outil de suivi ou de publicité.\n\n" +
      "L'application garde deux réglages sur ton appareil : ton thème et l'email du dernier compte utilisé, pour pré-remplir la connexion. Supprimer ton compte efface cet email.",
  },
  es: {
    "Terms and conditions of use":
      "VitalSync es un proyecto de estudiantes realizado en la ECE. Propone comidas según tu edad, altura, peso y objetivo.\n\n" +
      "Los objetivos de calorías son estimaciones basadas en la fórmula de Mifflin-St Jeor. No son consejos médicos: habla con un médico o un dietista antes de cambiar tu alimentación, sobre todo si estás enfermo o embarazada. La aplicación es para adultos: debes tener al menos 18 años.\n\n" +
      "Las recetas vienen de FatSecret y la información de productos de Open Food Facts. No podemos garantizar que sea completa o correcta.\n\n" +
      "Puedes dejar de usar la aplicación y eliminar tu cuenta en cualquier momento en Ajustes.",
    "Personal data protection policy":
      "Quiénes somos: VitalSync es un proyecto de estudiantes de Bonneyrat, Lautard y Bondain en la ECE. Contacto: support@vitalsync.app.\n\n" +
      "Qué guardamos: tu email, nombre, edad, género, altura, peso y objetivo, tu idioma y tema, tus planes de comidas, tu lista de la compra marcada y tus recetas favoritas, y la fecha de tu consentimiento. Tu contraseña y tus sesiones se guardan cifradas con hash, nunca en texto claro.\n\n" +
      "Por qué y con qué base: solo para calcular tus objetivos y mostrar tus planes. Tu altura, peso e IMC son datos de salud, así que solo los tratamos con el consentimiento explícito que das al registrarte (RGPD art. 6(1)(a) y 9(2)(a)). Tus datos no se venden ni se comparten.\n\n" +
      "Cuánto tiempo: los datos de tu cuenta hasta que la elimines. Los planes de comidas se borran a los 90 días. Una sesión termina tras 30 días sin uso.\n\n" +
      "Otros servicios: las búsquedas de recetas van a FatSecret (EE. UU.), los textos de las recetas a MyMemory para traducirlos y los códigos de barras escaneados a Open Food Facts. Estas peticiones no contienen datos de tu cuenta. Las fotos de recetas y productos se cargan directamente desde FatSecret y Open Food Facts, que, como cualquier web, ven tu dirección IP.\n\n" +
      "Tus derechos: obtener una copia de tus datos (Ajustes > Descargar mis datos), corregirlos (Editar información personal, Cambiar email), borrarlos y retirar tu consentimiento (Eliminar mi cuenta). También puedes reclamar ante la autoridad de protección de datos: la CNIL en Francia o la ICO en el Reino Unido.",
    "Cookie policy":
      "VitalSync no usa cookies ni herramientas de seguimiento o publicidad.\n\n" +
      "La aplicación guarda dos ajustes en tu dispositivo: tu tema y el email de la última cuenta usada, para rellenar el inicio de sesión. Eliminar tu cuenta borra ese email.",
  },
  de: {
    "Terms and conditions of use":
      "VitalSync ist ein Studentenprojekt der ECE. Die App schlägt Mahlzeiten nach deinem Alter, deiner Größe, deinem Gewicht und deinem Ziel vor.\n\n" +
      "Die Kalorienziele sind Schätzungen nach der Mifflin-St-Jeor-Formel. Sie sind keine medizinische Beratung: Sprich mit einem Arzt oder einer Ernährungsberatung, bevor du deine Ernährung änderst, besonders wenn du krank oder schwanger bist. Die App ist für Erwachsene: Du musst mindestens 18 Jahre alt sein.\n\n" +
      "Die Rezepte stammen von FatSecret, die Produktinformationen von Open Food Facts. Wir können nicht garantieren, dass sie vollständig oder richtig sind.\n\n" +
      "Du kannst die App jederzeit nicht mehr nutzen und dein Konto in den Einstellungen löschen.",
    "Personal data protection policy":
      "Wer wir sind: VitalSync ist ein Studentenprojekt von Bonneyrat, Lautard und Bondain an der ECE. Kontakt: support@vitalsync.app.\n\n" +
      "Was wir speichern: deine E-Mail, deinen Namen, dein Alter, Geschlecht, deine Größe, dein Gewicht und Ziel, deine Sprache und dein Design, deine Essenspläne, abgehakten Einkäufe und Lieblingsrezepte sowie das Datum deiner Einwilligung. Dein Passwort und deine Anmeldesitzungen werden gehasht gespeichert, nie im Klartext.\n\n" +
      "Warum und auf welcher Grundlage: nur um deine Ziele zu berechnen und deine Pläne anzuzeigen. Größe, Gewicht und BMI sind Gesundheitsdaten, daher verarbeiten wir sie nur mit der ausdrücklichen Einwilligung, die du bei der Registrierung gibst (DSGVO Art. 6 Abs. 1 lit. a und Art. 9 Abs. 2 lit. a). Deine Daten werden weder verkauft noch weitergegeben.\n\n" +
      "Wie lange: deine Kontodaten, bis du dein Konto löschst. Essenspläne werden nach 90 Tagen gelöscht. Eine Anmeldesitzung endet nach 30 Tagen ohne Nutzung.\n\n" +
      "Andere Dienste: Rezeptsuchen gehen an FatSecret (USA), Rezepttexte zur Übersetzung an MyMemory und gescannte Barcodes an Open Food Facts. Diese Anfragen enthalten keine Kontodaten. Rezept- und Produktfotos werden direkt von FatSecret und Open Food Facts geladen, die dabei wie jede Website deine IP-Adresse sehen.\n\n" +
      "Deine Rechte: eine Kopie deiner Daten erhalten (Einstellungen > Meine Daten herunterladen), sie berichtigen (Persönliche Daten bearbeiten, E-Mail ändern), sie löschen und deine Einwilligung widerrufen (Mein Konto löschen). Du kannst dich auch bei einer Datenschutzbehörde beschweren: der CNIL in Frankreich oder dem ICO im Vereinigten Königreich.",
    "Cookie policy":
      "VitalSync verwendet keine Cookies und keine Tracking- oder Werbetools.\n\n" +
      "Die App speichert zwei Einstellungen auf deinem Gerät: dein Design und die E-Mail des zuletzt genutzten Kontos, damit die Anmeldung vorausgefüllt ist. Wenn du dein Konto löschst, wird diese E-Mail entfernt.",
  },
};
