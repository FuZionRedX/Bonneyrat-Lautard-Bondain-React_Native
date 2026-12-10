// Texts of the three legal pages opened from Settings, per language.
// Kept out of TRANSLATIONS: they are paragraphs, not UI strings.
import type { Language } from "./translations";

export type LegalPage = "Terms and conditions of use" | "Personal data protection policy" | "Cookie policy";

export const LEGAL_TEXTS: Record<Language, Record<LegalPage, string>> = {
  en: {
    "Terms and conditions of use":
      "VitalSync is a student project made at ECE. It suggests meals from your age, height, weight and goal.\n\n" +
      "The calorie targets are estimates based on the Mifflin-St Jeor formula. They are not medical advice: talk to a doctor or a dietitian before changing your diet, especially if you are ill, pregnant or under 18.\n\n" +
      "Recipes come from FatSecret, and product information from Open Food Facts. We cannot guarantee that this information is complete or correct.\n\n" +
      "You can stop using the app and delete your account at any time in Settings.",
    "Personal data protection policy":
      "We store the data you enter: your email, your name, your age, gender, height, weight and goal, your language and theme, your meal plans, your grocery ticks and your favourite recipes. Your password is stored hashed, never in clear text.\n\n" +
      "We use this data only to calculate your targets and show your plans. It is not sold or shared.\n\n" +
      "Recipe searches are sent to FatSecret, recipe texts to MyMemory for translation, and scanned barcodes to Open Food Facts. None of these requests contain your personal data.\n\n" +
      "Deleting your account in Settings removes all of this data from our server.",
    "Cookie policy":
      "VitalSync uses no cookies and no tracking or advertising tools.\n\n" +
      "The app keeps two settings on your device: your theme and the email of the last account you used, so the login form is filled in. Deleting your account removes the email.",
  },
  fr: {
    "Terms and conditions of use":
      "VitalSync est un projet étudiant réalisé à l'ECE. L'application propose des repas selon ton âge, ta taille, ton poids et ton objectif.\n\n" +
      "Les objectifs caloriques sont des estimations basées sur la formule de Mifflin-St Jeor. Ce ne sont pas des conseils médicaux : parle à un médecin ou à un diététicien avant de changer ton alimentation, surtout si tu es malade, enceinte ou mineur.\n\n" +
      "Les recettes viennent de FatSecret et les informations produit d'Open Food Facts. Nous ne pouvons pas garantir qu'elles soient complètes ou exactes.\n\n" +
      "Tu peux arrêter d'utiliser l'application et supprimer ton compte à tout moment dans les Réglages.",
    "Personal data protection policy":
      "Nous enregistrons les données que tu saisis : ton email, ton nom, ton âge, ton genre, ta taille, ton poids et ton objectif, ta langue et ton thème, tes plans de repas, tes courses cochées et tes recettes favorites. Ton mot de passe est stocké haché, jamais en clair.\n\n" +
      "Ces données servent uniquement à calculer tes objectifs et à afficher tes plans. Elles ne sont ni vendues ni partagées.\n\n" +
      "Les recherches de recettes sont envoyées à FatSecret, les textes des recettes à MyMemory pour la traduction, et les codes-barres scannés à Open Food Facts. Aucune de ces requêtes ne contient tes données personnelles.\n\n" +
      "Supprimer ton compte dans les Réglages efface toutes ces données de notre serveur.",
    "Cookie policy":
      "VitalSync n'utilise aucun cookie ni aucun outil de suivi ou de publicité.\n\n" +
      "L'application garde deux réglages sur ton appareil : ton thème et l'email du dernier compte utilisé, pour pré-remplir la connexion. Supprimer ton compte efface cet email.",
  },
  es: {
    "Terms and conditions of use":
      "VitalSync es un proyecto de estudiantes realizado en la ECE. Propone comidas según tu edad, altura, peso y objetivo.\n\n" +
      "Los objetivos de calorías son estimaciones basadas en la fórmula de Mifflin-St Jeor. No son consejos médicos: habla con un médico o un dietista antes de cambiar tu alimentación, sobre todo si estás enfermo, embarazada o eres menor de edad.\n\n" +
      "Las recetas vienen de FatSecret y la información de productos de Open Food Facts. No podemos garantizar que sea completa o correcta.\n\n" +
      "Puedes dejar de usar la aplicación y eliminar tu cuenta en cualquier momento en Ajustes.",
    "Personal data protection policy":
      "Guardamos los datos que introduces: tu email, tu nombre, tu edad, género, altura, peso y objetivo, tu idioma y tema, tus planes de comidas, tu lista de la compra marcada y tus recetas favoritas. Tu contraseña se guarda cifrada con hash, nunca en texto claro.\n\n" +
      "Usamos estos datos solo para calcular tus objetivos y mostrar tus planes. No se venden ni se comparten.\n\n" +
      "Las búsquedas de recetas se envían a FatSecret, los textos de las recetas a MyMemory para traducirlos y los códigos de barras escaneados a Open Food Facts. Ninguna de estas peticiones contiene tus datos personales.\n\n" +
      "Eliminar tu cuenta en Ajustes borra todos estos datos de nuestro servidor.",
    "Cookie policy":
      "VitalSync no usa cookies ni herramientas de seguimiento o publicidad.\n\n" +
      "La aplicación guarda dos ajustes en tu dispositivo: tu tema y el email de la última cuenta usada, para rellenar el inicio de sesión. Eliminar tu cuenta borra ese email.",
  },
  de: {
    "Terms and conditions of use":
      "VitalSync ist ein Studentenprojekt der ECE. Die App schlägt Mahlzeiten nach deinem Alter, deiner Größe, deinem Gewicht und deinem Ziel vor.\n\n" +
      "Die Kalorienziele sind Schätzungen nach der Mifflin-St-Jeor-Formel. Sie sind keine medizinische Beratung: Sprich mit einem Arzt oder einer Ernährungsberatung, bevor du deine Ernährung änderst, besonders wenn du krank, schwanger oder unter 18 bist.\n\n" +
      "Die Rezepte stammen von FatSecret, die Produktinformationen von Open Food Facts. Wir können nicht garantieren, dass sie vollständig oder richtig sind.\n\n" +
      "Du kannst die App jederzeit nicht mehr nutzen und dein Konto in den Einstellungen löschen.",
    "Personal data protection policy":
      "Wir speichern die Daten, die du eingibst: deine E-Mail, deinen Namen, dein Alter, Geschlecht, deine Größe, dein Gewicht und Ziel, deine Sprache und dein Design, deine Essenspläne, deine abgehakten Einkäufe und deine Lieblingsrezepte. Dein Passwort wird gehasht gespeichert, nie im Klartext.\n\n" +
      "Wir nutzen diese Daten nur, um deine Ziele zu berechnen und deine Pläne anzuzeigen. Sie werden weder verkauft noch weitergegeben.\n\n" +
      "Rezeptsuchen gehen an FatSecret, Rezepttexte zur Übersetzung an MyMemory und gescannte Barcodes an Open Food Facts. Keine dieser Anfragen enthält deine persönlichen Daten.\n\n" +
      "Wenn du dein Konto in den Einstellungen löschst, werden alle diese Daten von unserem Server entfernt.",
    "Cookie policy":
      "VitalSync verwendet keine Cookies und keine Tracking- oder Werbetools.\n\n" +
      "Die App speichert zwei Einstellungen auf deinem Gerät: dein Design und die E-Mail des zuletzt genutzten Kontos, damit die Anmeldung vorausgefüllt ist. Wenn du dein Konto löschst, wird diese E-Mail entfernt.",
  },
};
