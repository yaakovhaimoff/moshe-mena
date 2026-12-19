/**
 * One file to edit for the site's personal content.
 * Everything here is a PLACEHOLDER except the name.
 */
export const site = {
  fullName: "משה מנע",
  headline: "משה מנע",
  tagline: "זוכרים, מספרים, ומחזיקים אותו קרוב",
  portraitUrl: null as string | null, // drop a photo URL here later

  bioTitle: "הסיפור שלו",
  // PLACEHOLDER bio
  bio: [
    "משה היה האיש שתמיד ידע להכניס את כולם הביתה: עם כוס קפה, עם בדיחה ועם אוזן קשבת.",
    "הוא האמין שהדברים הקטנים הם הדברים הגדולים: ארוחת שישי, שיחת טלפון בזמן, יד שנשלחת לעזור בלי שביקשו.",
    "בבית שלו תמיד היה מקום אחד עוד על הספה, וסיפור אחד עוד לספר.",
  ],

  quote: null as string | null, // empty slot until the family chooses one
  quoteEmpty: "כאן יופיע המשפט שלו, כשנבחר",

  // PLACEHOLDER stickers
  stickers: [
    { text: "קפה שחור, בלי סוכר", tone: "terracotta" },
    { text: "תמיד מגיע עשר דקות מוקדם", tone: "sage" },
    { text: "מספר סיפורים מוכשר", tone: "mustard" },
    { text: "ידיים טובות", tone: "terracotta" },
    { text: "ארוחות שישי", tone: "sage" },
    { text: "בדיחה לכל מצב", tone: "mustard" },
    { text: "אוהב שירים ישנים", tone: "terracotta" },
    { text: "לב רחב", tone: "sage" },
  ] as { text: string; tone: "terracotta" | "sage" | "mustard" }[],

  familyMessageTitle: "מילה מכל המשפחה",
  familyMessage:
    "חלק מהמשפחה עוד מחפש את המילים. הן יגיעו בזמנן, ובינתיים הם כאן איתנו בכל זיכרון שנוסף.",
} as const;
