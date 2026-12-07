// Static catalog data used by filters and the Discover page.

/** Genres grouped the way bookstores shelve them. */
export const GENRE_GROUPS: { label: string; genres: string[] }[] = [
  {
    label: 'Fiction',
    genres: [
      'Fantasy', 'Science Fiction', 'Mystery', 'Thriller', 'Romance', 'Horror',
      'Historical Fiction', 'Literary Fiction', 'Classics', 'Adventure', 'Humor', 'Short Stories',
    ],
  },
  { label: 'Young readers & formats', genres: ['Young Adult', 'Children', 'Graphic Novels', 'Poetry'] },
  {
    label: 'Nonfiction',
    genres: [
      'Biography', 'Memoir', 'History', 'Science', 'Philosophy', 'Psychology',
      'Self-Help', 'Business', 'Economics', 'Politics', 'Religion',
    ],
  },
  { label: 'Arts & lifestyle', genres: ['Art', 'Music', 'Cooking', 'Travel', 'Health'] },
];

export const GENRES: string[] = GENRE_GROUPS.flatMap((g) => g.genres);

export const LANGUAGES: { code: string; label: string }[] = [
  { code: 'eng', label: 'English' },
  { code: 'spa', label: 'Spanish' },
  { code: 'fre', label: 'French' },
  { code: 'ger', label: 'German' },
  { code: 'ita', label: 'Italian' },
  { code: 'por', label: 'Portuguese' },
  { code: 'dut', label: 'Dutch' },
  { code: 'rus', label: 'Russian' },
  { code: 'ara', label: 'Arabic' },
  { code: 'jpn', label: 'Japanese' },
  { code: 'chi', label: 'Chinese' },
  { code: 'kor', label: 'Korean' },
  { code: 'hin', label: 'Hindi' },
  { code: 'tur', label: 'Turkish' },
  { code: 'pol', label: 'Polish' },
  { code: 'swe', label: 'Swedish' },
];

// Extra MARC codes that show up in book metadata (display only, not offered as filters).
const MORE_LANGUAGES: Record<string, string> = {
  rum: 'Romanian', cze: 'Czech', gre: 'Greek', heb: 'Hebrew', hun: 'Hungarian', fin: 'Finnish',
  dan: 'Danish', nor: 'Norwegian', ukr: 'Ukrainian', vie: 'Vietnamese', tha: 'Thai', ind: 'Indonesian',
  per: 'Persian', cat: 'Catalan', lat: 'Latin', bul: 'Bulgarian', hrv: 'Croatian', srp: 'Serbian',
  slv: 'Slovenian', slo: 'Slovak', lit: 'Lithuanian', lav: 'Latvian', est: 'Estonian', ice: 'Icelandic',
  urd: 'Urdu', ben: 'Bengali', tam: 'Tamil', mal: 'Malay', may: 'Malay', fil: 'Filipino', wel: 'Welsh',
  gle: 'Irish', baq: 'Basque', glg: 'Galician', arm: 'Armenian', geo: 'Georgian', mul: 'Multiple',
};

export function languageName(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.label ?? MORE_LANGUAGES[code] ?? code.toUpperCase();
}

/** The catalog genre a book's subjects best match, if any. */
export function matchGenre(subjects: string[]): string | undefined {
  for (const s of subjects) {
    const g = GENRES.find((genre) => genre.toLowerCase() === s.toLowerCase());
    if (g) return g;
  }
  return undefined;
}

/** Genre spotlights shown on the Discover page. */
export const SPOTLIGHT_GENRES = ['Fantasy', 'Science Fiction', 'Mystery', 'Romance', 'History'];
