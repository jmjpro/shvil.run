// Photos for the "On the trail" carousel on the home page.
//
// To change the photos:
//   1. Put the image file in src/assets/gallery/ (JPG, PNG, WebP or AVIF;
//      any size: the build makes small, fast copies).
//   2. List it below, in the order you want, with a short description of
//      what it shows in both languages (screen readers read it aloud).
//
// 0 photos: the section is hidden. 1–3: shown side by side.
// 4–10: shown as a carousel with arrows. Only the first 10 are used.
// Only post photos of other people with their permission.

export interface Photo {
  file: string; // file name in src/assets/gallery/
  alt: { en: string; he: string };
}

export const gallery: Photo[] = [
  // Illustrations for the soft launch: replace with real photos.
  { file: 'sunrise-hills.jpg', alt: { en: 'Illustration: a runner climbing a hill at sunrise', he: 'איור: רץ עולה בגבעה בזריחה' } },
  { file: 'winding-trail.jpg', alt: { en: 'Illustration: a runner on a winding trail through green hills', he: 'איור: רץ בשביל מתפתל בין גבעות ירוקות' } },
  { file: 'group-run.jpg', alt: { en: 'Illustration: three runners together at sunset', he: 'איור: שלושה רצים יחד בשקיעה' } },
  { file: 'track-dusk.jpg', alt: { en: 'Illustration: a runner on a track at dusk', he: 'איור: רץ במסלול אתלטיקה בין ערביים' } },
  { file: 'night-run.jpg', alt: { en: 'Illustration: a runner with a headlamp under the moon', he: 'איור: רץ עם פנס ראש תחת הירח' } },
  { file: 'colorado-peaks.jpg', alt: { en: 'Illustration: a runner below snowy mountains', he: 'איור: רץ מתחת להרים מושלגים' } },
];
