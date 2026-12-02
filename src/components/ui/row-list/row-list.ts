// /src/components/ui/row-list/row-list.ts
import { createElement } from '../../../utils/dom';
import './row-list.css';

export interface RowListItemBase {
  readonly id: string;
}

export interface RowListOptions<T extends RowListItemBase> {
  readonly items: readonly T[];
  readonly listClassName?: string;
  readonly renderLeft: (item: T) => readonly (Node | string)[];
  readonly renderMiddle?: (item: T) => readonly (Node | string)[] | null;
  readonly renderRight: (item: T) => readonly (Node | string)[];
}

export function createRowList<T extends RowListItemBase>({
  items,
  listClassName = '',
  renderLeft,
  renderMiddle,
  renderRight,
}: RowListOptions<T>): HTMLUListElement {
  const rows = items.map((item) => {
    const leftCell = createElement('div', {
      className: 'row-list__left',
      children: [...renderLeft(item)],
    });

    const rowChildren: (Node | string)[] = [leftCell];

    if (renderMiddle) {
      const middleNodes = renderMiddle(item);
      if (middleNodes && middleNodes.length > 0) {
        rowChildren.push(
          createElement('div', {
            className: 'row-list__middle',
            children: [...middleNodes],
          }),
        );
      }
    }

    const rightCell = createElement('div', {
      className: 'row-list__right',
      children: [...renderRight(item)],
    });

    rowChildren.push(rightCell);

    return createElement('li', {
      className: 'row-list__row',
      dataset: { rowId: item.id },
      children: rowChildren,
    });
  });

  return createElement('ul', {
    className: ['row-list', listClassName].filter(Boolean).join(' '),
    children: rows,
  });
}
