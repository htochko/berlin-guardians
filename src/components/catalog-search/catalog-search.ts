import { Route } from '../../types/routes';
import { createElement } from '../../utils/dom';
import { getRouteHref, withBase } from '../../utils/url';
import { createButton } from '../ui/button/button';
import './catalog-search.css';

const INPUT_ID = 'catalog-search-input';
const ICON_SRC = '/assets/images/icons/search.svg';

export interface CatalogSearchState {
  readonly search: string | undefined;
  readonly category: string | undefined;
}

export interface CatalogSearch {
  readonly element: HTMLFormElement;
  readonly update: (state: CatalogSearchState) => void;
}

export function createCatalogSearch(initial: CatalogSearchState): CatalogSearch {
  const input: HTMLInputElement = createElement('input', {
    className: 'catalog-search__input',
    attributes: {
      id: INPUT_ID,
      type: 'search',
      name: 'q',
      placeholder: 'Search by name…',
      autocomplete: 'off',
      maxlength: '100',
      enterkeyhint: 'search',
    },
  });

  // keeps the chosen genre when the form is sent; an empty value is dropped by the router
  const category: HTMLInputElement = createElement('input', {
    attributes: { type: 'hidden', name: 'category' },
  });

  const icon: HTMLSpanElement = createElement('span', {
    className: 'catalog-search__icon',
    attributes: { 'aria-hidden': 'true', style: `--icon: url("${withBase(ICON_SRC)}")` },
  });

  const form: HTMLFormElement = createElement('form', {
    className: 'catalog-search',
    attributes: { role: 'search', method: 'get', action: getRouteHref(Route.Catalog) },
    children: [
      createElement('div', {
        className: 'catalog-search__field',
        children: [
          // the icon and the placeholder are not a label: the label stays for screen readers
          createElement('label', {
            className: 'visually-hidden',
            text: 'Search games',
            attributes: { for: INPUT_ID },
          }),
          icon,
          input,
        ],
      }),
      category,
      createButton({ text: 'Search', type: 'submit' }),
    ],
  });

  const update = (state: CatalogSearchState): void => {
    input.value = state.search ?? '';
    category.value = state.category ?? '';
  };

  update(initial);

  return { element: form, update };
}
