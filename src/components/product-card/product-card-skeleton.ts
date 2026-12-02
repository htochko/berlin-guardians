import { createElement } from '../../utils/dom';
import type { CardLayout } from './product-card';
import './product-card.css';

export function createProductCardSkeleton(layout: CardLayout = 'vertical'): HTMLElement {
  return createElement('div', {
    className: `product-card product-card--${layout} product-card--skeleton`,
    attributes: { 'aria-hidden': 'true' },
    children: [
      createElement('div', { className: 'product-card__media' }),
      createElement('div', { className: 'product-card__body' }),
    ],
  });
}
