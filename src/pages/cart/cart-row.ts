// src/pages/cart/cart-row.ts
import { createElement } from '../../utils/dom';
import { createRowList, type RowListItemBase } from '../../components/ui/row-list/row-list';

export interface CartRowData extends RowListItemBase {
  readonly slug: string;
  readonly title: string;
  readonly imageSrc: string;
  readonly priceCents: number;
  readonly quantity: number;
  readonly projectedBalanceCents: number;
}

export interface CartRowActions {
  readonly onDecrement: (slug: string) => void; // Decreases quantity down to 0 without removing row
  readonly onIncrement: (slug: string) => void;
  readonly onTickets: (row: CartRowData) => void; // Issues session codes and deducts balance
  readonly onRemove: (slug: string) => void; // Removes row only when remove button is clicked
}

function createActionGlyph(symbol: string, className = 'row-list__btn-glyph'): HTMLSpanElement {
  return createElement('span', {
    className,
    text: symbol,
    attributes: { 'aria-hidden': 'true' },
  });
}

export function createCartRows(
  rows: readonly CartRowData[],
  actions: CartRowActions,
): HTMLUListElement {
  return createRowList({
    items: rows.map((row) => ({ ...row, id: row.slug })),
    listClassName: 'cart-rows',
    renderLeft: (row) => [
      createElement('img', {
        className: 'row-list__thumb',
        attributes: {
          src: row.imageSrc,
          alt: row.title,
          width: '64',
          height: '64',
        },
      }),
      createElement('span', {
        className: 'row-list__title',
        text: row.title,
      }),
    ],
    renderMiddle: (row) => [
      createElement('span', {
        className: 'row-list__projected-balance',
        text: `After: €${(row.projectedBalanceCents / 100).toFixed(2)}`,
      }),
    ],
    renderRight: (row) => {
      const isZero = row.quantity <= 0;

      const decrementBtn = createElement('button', {
        className: 'cart-qty-btn',
        children: [createActionGlyph('−')],
        attributes: {
          type: 'button',
          'aria-label': `Decrease sessions for ${row.title}`,
          ...(isZero ? { disabled: 'true' } : {}),
        },
        events: {
          click: () => {
            if (!isZero) {
              actions.onDecrement(row.slug);
            }
          },
        },
      });

      const incrementBtn = createElement('button', {
        className: 'cart-qty-btn',
        children: [createActionGlyph('+')],
        attributes: {
          type: 'button',
          'aria-label': `Increase sessions for ${row.title}`,
        },
        events: {
          click: () => actions.onIncrement(row.slug),
        },
      });

      const ticketsBtn = createElement('button', {
        className: 'row-list__btn row-list__btn--tickets',
        children: [createActionGlyph('🎟', 'row-list__btn-glyph row-list__btn-glyph--tickets')],
        attributes: {
          type: 'button',
          'aria-label': `Issue ${row.quantity} tickets for ${row.title}`,
          title: 'Issue session tickets',
          ...(isZero ? { disabled: 'true' } : {}),
        },
        events: {
          click: () => {
            if (!isZero) {
              actions.onTickets(row);
            }
          },
        },
      });

      const removeBtn = createElement('button', {
        className: 'row-list__btn row-list__btn--secondary row-list__btn--remove',
        children: [createActionGlyph('🗑', 'row-list__btn-glyph row-list__btn-glyph--remove')],
        attributes: {
          type: 'button',
          'aria-label': `Remove ${row.title}`,
          title: 'Remove item',
        },
        events: {
          click: () => actions.onRemove(row.slug),
        },
      });

      return [
        createElement('span', {
          className: 'row-list__price',
          text: `◆ €${((row.priceCents * row.quantity) / 100).toFixed(2)}`,
        }),
        decrementBtn,
        createElement('span', {
          className: 'row-list__qty',
          text: String(row.quantity),
          attributes: { 'aria-label': `Quantity for ${row.title}` },
        }),
        incrementBtn,
        ticketsBtn,
        removeBtn,
      ];
    },
  });
}
