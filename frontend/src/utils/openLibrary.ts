export interface VolumeInfo {
  title: string;
  authors?: string[];
  imageLinks?: { thumbnail: string };
  categories?: string[];
  pageCount?: number;
  publishedDate?: string;
  publisher?: string;
  language?: string;
  description?: string;
}

export interface Book {
  id: string;
  volumeInfo: VolumeInfo;
}

export interface OpenLibraryDoc {
  key: string;
  title: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  number_of_pages_median?: number;
  publisher?: string[];
  subject?: string[];
  language?: string[];
}

// Open Library uses MARC 3-letter language codes; the app's filter UI uses 2-letter codes.
const LANGUAGE_CODE_MAP: Record<string, string> = {
  en: 'eng',
  es: 'spa',
  fr: 'fre',
  de: 'ger',
  it: 'ita',
  pt: 'por',
  ja: 'jpn',
  zh: 'chi',
};

export function toOpenLibraryLanguage(code: string): string {
  return LANGUAGE_CODE_MAP[code] || code;
}

export const SEARCH_FIELDS = 'key,title,author_name,cover_i,first_publish_year,number_of_pages_median,publisher,subject,language';

export function normalizeBook(doc: OpenLibraryDoc, coverSize: 'S' | 'M' | 'L' = 'M'): Book {
  return {
    id: doc.key.replace('/works/', ''),
    volumeInfo: {
      title: doc.title,
      authors: doc.author_name,
      imageLinks: doc.cover_i
        ? { thumbnail: `https://covers.openlibrary.org/b/id/${doc.cover_i}-${coverSize}.jpg` }
        : undefined,
      categories: doc.subject ? [doc.subject[0]] : undefined,
      pageCount: doc.number_of_pages_median,
      publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : undefined,
      publisher: doc.publisher ? doc.publisher[0] : undefined,
      language: doc.language ? doc.language[0] : undefined,
    },
  };
}
