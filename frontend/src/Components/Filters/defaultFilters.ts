export interface FiltersState {
  category: string;
  language: string;
  sortBy: string;
}

export const DEFAULT_FILTERS: FiltersState = {
  category: 'all',
  language: 'all',
  sortBy: 'relevance'
};
