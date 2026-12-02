const CATEGORY_PARAM = 'category';
const ALL_CATEGORIES = 'all';
const SEARCH_PARAM = 'q';

export function parseSearch(query: URLSearchParams): string | undefined {
  const value: string = query.get(SEARCH_PARAM)?.trim() ?? '';

  return value === '' ? undefined : value;
}

export function parseCategory(query: URLSearchParams): string | undefined {
  const value: string = query.get(CATEGORY_PARAM)?.trim().toLowerCase() ?? '';

  return value === '' || value === ALL_CATEGORIES ? undefined : value;
}

export function createCatalogQuery(
  page: number,
  category?: string,
  search?: string,
): URLSearchParams {
  const query: URLSearchParams = new URLSearchParams();

  if (category !== undefined) {
    query.set(CATEGORY_PARAM, category);
  }

  if (search !== undefined) {
    query.set(SEARCH_PARAM, search);
  }

  if (page > 1) {
    query.set('page', String(page));
  }

  return query;
}

export function filterByCategory<T extends { readonly category: string }>(
  items: readonly T[],
  category: string | undefined,
): readonly T[] {
  return category === undefined ? items : items.filter((item: T) => item.category === category);
}

const WORD_SPLIT = /[^\p{L}\p{N}]+/u;
export function filterBySearch<T extends { readonly name: string }>(
  items: readonly T[],
  search: string | undefined,
): readonly T[] {
  if (search === undefined) {
    return items;
  }

  const words: string[] = search
    .toLowerCase()
    .split(WORD_SPLIT)
    .filter((word: string) => word !== '');

  return items.filter((item: T): boolean => {
    const nameWords: string[] = item.name.toLowerCase().split(WORD_SPLIT);

    return words.every((word: string): boolean =>
      nameWords.some((nameWord: string): boolean => nameWord.startsWith(word)),
    );
  });
}
