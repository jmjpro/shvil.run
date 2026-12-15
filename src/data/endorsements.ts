// Endorsements for the "What runners say" section on the home page.
//
// Add real words from real people, with their permission, in the order you
// want them shown. Keep each quote short (two or three sentences). Write it
// in both languages; if you only have one, use the same text for both.
//
// 0 endorsements: the section is hidden. 1–3: shown side by side.
// 4–10: shown as a carousel with arrows. Only the first 10 are used.
//
// Example (copy, fill in and remove the // at the start of each line):
//   {
//     quote: { en: '…', he: '…' },
//     name: 'First name and last initial',
//     context: { en: 'Training partner', he: 'שותף לאימונים' },
//   },

export interface Endorsement {
  quote: { en: string; he: string };
  name: string;
  context?: { en: string; he: string }; // who they are to you, e.g. "First half marathon, 2027"
  sample?: boolean; // true shows a "Sample" tag: for made-up text before launch
}

// Made-up samples for the soft launch, tagged "Sample" on the page.
// Replace them with real endorsements (and remove sample: true) before launch.
export const endorsements: Endorsement[] = [
  {
    quote: { en: 'I went from not running at all to finishing my first 5K, and I never felt rushed. Every week the plan fitted my actual week.', he: 'עברתי מאפס ריצה לסיום ה-5 ק"מ הראשונים שלי, ואף פעם לא הרגשתי לחץ. כל שבוע התוכנית התאימה לשבוע האמיתי שלי.' },
    name: 'Sample runner A', context: { en: 'First 5K', he: '5 ק"מ ראשונים' }, sample: true,
  },
  {
    quote: { en: 'He noticed my pacing fell apart late in long runs and fixed it with one change. I took six minutes off my half.', he: 'הוא שם לב שהקצב שלי מתפרק בסוף הריצות הארוכות ותיקן את זה בשינוי אחד. הורדתי שש דקות מהחצי.' },
    name: 'Sample runner B', context: { en: 'Half marathon', he: 'חצי מרתון' }, sample: true,
  },
  {
    quote: { en: 'At 47 I thought my best times were behind me. They weren’t.', he: 'בגיל 47 חשבתי שהשיאים שלי מאחוריי. טעיתי.' },
    name: 'Sample runner C', context: { en: 'Masters runner', he: 'רץ מאסטרס' }, sample: true,
  },
  {
    quote: { en: 'The Sunday group run is the highlight of my week. Easy pace, good people, and I always learn something.', he: 'הריצה הקבוצתית ביום ראשון היא השיא של השבוע שלי. קצב נינוח, אנשים טובים, ותמיד אני לומדת משהו.' },
    name: 'Sample runner D', context: { en: 'Group runs', he: 'ריצות קבוצתיות' }, sample: true,
  },
  {
    quote: { en: 'Real feedback from a real person who actually reads my runs. That’s what kept me going.', he: 'משוב אמיתי מאדם אמיתי שבאמת קורא את הריצות שלי. זה מה שהחזיק אותי.' },
    name: 'Sample runner E', context: { en: 'Online coaching', he: 'ליווי אונליין' }, sample: true,
  },
];
