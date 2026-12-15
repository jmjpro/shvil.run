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
}

export const endorsements: Endorsement[] = [];
