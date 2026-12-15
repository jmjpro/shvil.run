export const langs = ['he', 'en'] as const;
export type Lang = (typeof langs)[number];

export const t = {
  he: {
    dir: 'rtl',
    title: 'Shvil · ליווי ריצה באזור נחל שורק ואונליין',
    description:
      'שביל – ליווי ריצה לכל רץ ורצה, מ-5 ק"מ ראשונים ועד אולטרה, באזור נחל שורק ואונליין, בעברית ובאנגלית. הליווי נפתח ביוני 2027.',
    otherLangLabel: 'English',
    langLabel: 'שפה',
    themeLabel: 'ערכת צבעים',
    theme: { system: 'מערכת', light: 'בהיר', dark: 'כהה' },
    nav: { story: 'עליי', who: 'למי זה מתאים', how: 'איך זה יעבוד', join: 'רשימת המתנה' },
    hero: {
      kicker: 'ליווי ריצה · נחל שורק ואונליין',
      title: 'השביל מתחיל כאן',
      lead: 'ליווי ריצה לכל רץ ורצה, מ-5 הקילומטרים הראשונים ועד אולטרה. אימונים קבוצתיים באזור נחל שורק, ליווי אונליין מכל מקום, בעברית ובאנגלית.',
      opens: 'הליווי נפתח ביוני 2027',
      cta: 'להצטרפות לרשימת ההמתנה',
      follow: 'לעקוב באינסטגרם',
    },
    story: {
      title: 'היי, אני יהושע',
      body: [
        'התחלתי לרוץ בתיכון בצפון קליפורניה – ארבע שנים של קרוס־קאנטרי ומסלול. היום אני רץ בגבעות סביב נחל שורק, ובקיץ בהרים של קולורדו.',
        'אני לומד בקורס מדריכי ריצה ארוכה במכון וינגייט, ופותח את Shvil כדי ללוות רצים ורצות בדרך שלהם – בקצב שלהם.',
      ],
      facts: [
        { big: '4', label: 'שנות קרוס־קאנטרי ומסלול בתיכון' },
        { big: '2 + 2', label: 'מרתונים וחצאי מרתון ב-4 השנים האחרונות' },
        { big: '44:00', label: 'השיא שלי ב-10 ק"מ' },
      ],
      roadTitle: 'הדרך שלי ל-1:30',
      roadText: 'המטרה הבאה: חצי מרתון תל אביב, סוף פברואר 2027. אפשר לעקוב אחרי האימונים באינסטגרם.',
      from: 'השיא (ירושלים, הררי)',
      to: 'המטרה (תל אביב)',
    },
    who: {
      title: 'למי זה מתאים',
      items: [
        { big: '5K', name: 'המרוץ הראשון', text: 'מתחילים מאפס או חוזרים אחרי הפסקה, ורוצים להגיע לקו הסיום של ה-5 או ה-10 ק"מ הראשונים.' },
        { big: '21.1', name: 'חצי ומרתון', text: 'כבר רצים, ורוצים להתכונן נכון למרוץ, לשפר שיא או לסיים מרתון בלי להישבר.' },
        { big: 'ULTRA', name: 'שטח והרים', text: 'שבילים, עליות וירידות ומרחקים ארוכים – מהגבעות של השפלה ועד מרוצי אולטרה.' },
        { big: '♀\uFE0E', name: 'רצות', text: 'מקום תומך לנשים בכל רמה, כולל אפשרות לקבוצה לנשים בלבד.' },
      ],
    },
    how: {
      title: 'איך זה יעבוד',
      note: 'התוכניות והמחירים יפורסמו לקראת יוני 2027. מי שברשימת ההמתנה ישמע ראשון – וייהנה ממחיר מייסדים.',
      items: [
        { name: 'Shvil Online', text: 'תוכנית אישית שמתעדכנת כל שבוע, משוב על הריצות מ-Strava או Garmin, וזמינות בוואטסאפ.' },
        { name: 'Shvil Group', text: 'ריצות קבוצתיות באזור נחל שורק – ריצה נינוחה ואימון איכות בכל שבוע.' },
        { name: 'Shvil 1:1', text: 'מפגש אישי: טכניקה, אימון או ריצה ארוכה ביחד, לפי מה שצריך.' },
      ],
    },
    join: {
      title: 'להצטרפות לרשימת ההמתנה',
      text: 'השאירו פרטים ואעדכן כשהליווי נפתח. בלי ספאם – הודעה אחת או שתיים, לא יותר.',
      name: 'שם',
      email: 'אימייל',
      goal: 'מה המטרה שלך?',
      goals: ['5 או 10 ק"מ ראשונים', 'חצי מרתון', 'מרתון', 'שטח / אולטרה', 'עדיין לא יודע/ת'],
      submit: 'להצטרפות',
      sent: 'נפתחה הודעת מייל מוכנה – רק לשלוח. אם לא נפתחה, אפשר לכתוב ישירות ל-',
      or: 'או לכתוב ישירות ל-',
      mailSubject: 'רשימת המתנה – Shvil',
    },
    footer: { tagline: 'השביל מתחיל כאן', rights: 'Shvil · ליווי ריצה עם יהושע יעקובסון' },
  },
  en: {
    dir: 'ltr',
    title: 'Shvil · Running coaching in the Nahal Sorek area and online',
    description:
      'Shvil is running coaching for every runner, from a first 5K to ultra, in the Nahal Sorek area and online, in English and Hebrew. Coaching opens June 2027.',
    otherLangLabel: 'עברית',
    langLabel: 'Language',
    themeLabel: 'Colour theme',
    theme: { system: 'System', light: 'Light', dark: 'Dark' },
    nav: { story: 'About', who: 'Who it’s for', how: 'How it works', join: 'Waiting list' },
    hero: {
      kicker: 'Running coaching · Nahal Sorek & online',
      title: 'The path starts here',
      lead: 'Running coaching for every runner, from a first 5K to ultra. Group runs in the Nahal Sorek area, online coaching from anywhere, in English and Hebrew.',
      opens: 'Coaching opens June 2027',
      cta: 'Join the waiting list',
      follow: 'Follow on Instagram',
    },
    story: {
      title: 'Hi, I’m Yehoshua',
      body: [
        'I started running in high school in Northern California: four years of cross country and track. Today I run the hills around Nahal Sorek, and in the summer the mountains of Colorado.',
        'I’m training as a long-distance running instructor at the Wingate Institute, and starting Shvil to coach runners on their own path, at their own pace.',
      ],
      facts: [
        { big: '4', label: 'years of high-school cross country and track' },
        { big: '2 + 2', label: 'marathons and half marathons in the last 4 years' },
        { big: '44:00', label: 'my 10K best' },
      ],
      roadTitle: 'My road to 1:30',
      roadText: 'Next goal: the Tel Aviv Half Marathon, end of February 2027. Follow the training on Instagram.',
      from: 'Best (hilly Jerusalem)',
      to: 'Goal (Tel Aviv)',
    },
    who: {
      title: 'Who it’s for',
      items: [
        { big: '5K', name: 'Your first race', text: 'Starting from zero or coming back after a break, and aiming for the finish line of your first 5K or 10K.' },
        { big: '21.1', name: 'Half and full marathon', text: 'Already running, and want to train properly for a race, set a new best or finish a marathon strong.' },
        { big: 'ULTRA', name: 'Trail and mountain', text: 'Trails, climbs and long distances, from the hills of the Shfela to ultra races.' },
        { big: '♀\uFE0E', name: 'Women runners', text: 'A supportive place for women at every level, including a women-only group option.' },
      ],
    },
    how: {
      title: 'How it will work',
      note: 'Programmes and prices will be published ahead of June 2027. People on the waiting list hear first, and get a founding-runner price.',
      items: [
        { name: 'Shvil Online', text: 'A personal plan updated every week, feedback on your runs from Strava or Garmin, and WhatsApp support.' },
        { name: 'Shvil Group', text: 'Group runs in the Nahal Sorek area: an easy run and a quality workout every week.' },
        { name: 'Shvil 1:1', text: 'A one-to-one session: form, a workout or a long run together, whatever you need.' },
      ],
    },
    join: {
      title: 'Join the waiting list',
      text: 'Leave your details and I’ll let you know when coaching opens. No spam: one or two emails, that’s it.',
      name: 'Name',
      email: 'Email',
      goal: 'What’s your goal?',
      goals: ['A first 5K or 10K', 'Half marathon', 'Marathon', 'Trail / ultra', 'Not sure yet'],
      submit: 'Join',
      sent: 'A ready-to-send email should have opened. If it didn’t, write directly to ',
      or: 'or write directly to ',
      mailSubject: 'Waiting list – Shvil',
    },
    footer: { tagline: 'The path starts here', rights: 'Shvil · Running coaching with Yehoshua Jacobson' },
  },
} as const;

export const EMAIL = 'run@shvil.run';
export const INSTAGRAM = 'https://www.instagram.com/shvil.run/';
