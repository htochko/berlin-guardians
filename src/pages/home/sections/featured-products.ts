import { createCardGrid, type CardGridItem } from '../../../components/card-grid/card-grid';
import { createProductCard } from '../../../components/product-card/product-card';
import { createProductCardSkeleton } from '../../../components/product-card/product-card-skeleton';
import { createSectionHeader } from '../../../components/ui/section-header/section-header';
import type { Product } from '../../../types/product';
import { Route } from '../../../types/routes';
import { createElement } from '../../../utils/dom';
import { getRouteHref } from '../../../utils/url';

export type FeaturedState = 'loading' | 'ready' | 'error';

const SKELETON_COUNT = 4; // one row on desktop

function toGridItem(product: Product): CardGridItem {
  const isComingSoon: boolean = product.status === 'coming-soon';

  return {
    element: createProductCard(product, {
      route: Route.Home,
      headingLevel: 3,
      layout: isComingSoon ? 'horizontal' : 'vertical',
    }),
    isWide: isComingSoon,
  };
}

function createContent(products: readonly Product[], state: FeaturedState): HTMLElement[] {
  if (state === 'error') {
    return [
      createElement('p', {
        text: 'Failed to load the games. Please try again later',
        attributes: { role: 'alert' },
      }),
    ];
  }

  if (state === 'loading') {
    const grid: HTMLElement = createCardGrid(
      Array.from({ length: SKELETON_COUNT }, (): CardGridItem => ({
        element: createProductCardSkeleton(),
      })),
    );
    grid.setAttribute('aria-hidden', 'true');

    return [
      createElement('p', {
        className: 'visually-hidden',
        text: 'Loading new games...',
        attributes: { role: 'status' },
      }),
      grid,
    ];
  }

  return [createCardGrid(products.map(toGridItem))];
}

export function createFeaturedProductsSection(
  products: readonly Product[],
  state: FeaturedState = 'ready',
): HTMLElement {
  return createElement('section', {
    className: 'section container',
    attributes: { 'aria-labelledby': 'products-title', 'aria-busy': String(state === 'loading') },
    children: [
      createSectionHeader({
        id: 'products-title',
        title: 'New Games',
        link: { text: 'View Catalog', href: getRouteHref(Route.Catalog) },
      }),
      ...createContent(products, state),
    ],
  });
}
