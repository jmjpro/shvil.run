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
  { file: 'placeholder-1.jpg', alt: { en: 'Placeholder photo 1', he: 'תמונה זמנית 1' } },
  { file: 'placeholder-2.jpg', alt: { en: 'Placeholder photo 2', he: 'תמונה זמנית 2' } },
  { file: 'placeholder-3.jpg', alt: { en: 'Placeholder photo 3', he: 'תמונה זמנית 3' } },
];
