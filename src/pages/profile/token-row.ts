// src/pages/profile/token-row.ts
import { ensureGame, getCachedGame } from '../../services/games/games-cache';
import { createRowList, type RowListItemBase } from '../../components/ui/row-list/row-list';
import { openWelcomeDialog } from '../../components/ui/welcome-dialog/welcome-dialog';
import type { CodesRecord } from '../../types/codes';
import { Route } from '../../types/routes';
import { createElement } from '../../utils/dom';
import { getRouteHref, withBase } from '../../utils/url';

export interface GameCodeRowData extends RowListItemBase {
  readonly gameSlug: string;
  readonly title: string;
  readonly imageSrc: string;
  readonly gameUrl?: string;
  readonly priceCents?: number;
  readonly codes: readonly CodesRecord[];
}

export interface GameCodeRowActions {
  readonly onCopyCode: (record: CodesRecord) => void | Promise<void>;
  readonly onLaunchGame: (record: CodesRecord) => void | Promise<void>;
}

function formatShortCode(code: string): string {
  const trimmed = code.trim();
  if (trimmed.length <= 16) {
    return trimmed;
  }
  return `${trimmed.slice(0, 7)}…${trimmed.slice(-5)}`;
}

function createCodePager(
  row: GameCodeRowData,
  activeCodes: readonly CodesRecord[],
  actions: GameCodeRowActions,
): HTMLDivElement {
  let index = 0;

  const counterEl = createElement('span', {
    className: 'code-pager__counter',
    text: `1 / ${activeCodes.length}`,
    attributes: { 'aria-live': 'polite' },
  });

  const codeEl = createElement('code', {
    className: 'token-chip__code',
    text: formatShortCode(activeCodes[0].code),
    attributes: { title: activeCodes[0].code },
  });

  const prevBtn = createElement('button', {
    className: 'code-pager__btn',
    text: '‹',
    attributes: {
      type: 'button',
      'aria-label': `Previous code for ${row.title}`,
    },
  });

  const nextBtn = createElement('button', {
    className: 'code-pager__btn',
    text: '›',
    attributes: {
      type: 'button',
      'aria-label': `Next code for ${row.title}`,
    },
  });

  const syncView = (): void => {
    const current = activeCodes[index];
    const shortLabel = formatShortCode(current.code);

    counterEl.textContent = `${index + 1} / ${activeCodes.length}`;
    codeEl.textContent = shortLabel;
    codeEl.title = current.code;
    codeEl.setAttribute('aria-label', `Code ${shortLabel} for ${row.title}`);

    const isFirst = index === 0;
    const isLast = index === activeCodes.length - 1;
    prevBtn.disabled = isFirst;
    nextBtn.disabled = isLast;
    prevBtn.classList.toggle('code-pager__btn--disabled', isFirst);
    nextBtn.classList.toggle('code-pager__btn--disabled', isLast);
  };

  prevBtn.addEventListener('click', (event) => {
    event.preventDefault();
    if (index > 0) {
      index -= 1;
      syncView();
    }
  });

  nextBtn.addEventListener('click', (event) => {
    event.preventDefault();
    if (index < activeCodes.length - 1) {
      index += 1;
      syncView();
    }
  });

  const copyBtn = createElement('button', {
    className: 'token-chip__action',
    text: 'Copy',
    attributes: {
      type: 'button',
      'aria-label': `Copy active code for ${row.title}`,
    },
    events: {
      click: (event) => {
        event.preventDefault();
        void actions.onCopyCode(activeCodes[index]);
      },
    },
  });

  const playBtn = createElement('button', {
    className: 'token-chip__action token-chip__action--play',
    text: 'Play',
    attributes: {
      type: 'button',
      'aria-label': `Launch ${row.title} with active code`,
    },
    events: {
      click: (event) => {
        event.preventDefault();
        const selectedCode = activeCodes[index];

        void (async () => {
          const game =
            getCachedGame(row.gameSlug) ?? (await ensureGame(row.gameSlug).catch(() => undefined));

          const priceCents = game?.priceCents ?? row.priceCents ?? 0;
          const gameUrl = game?.url || row.gameUrl || getRouteHref(Route.Home);

          openWelcomeDialog(
            {
              gameSlug: row.gameSlug,
              gameTitle: game?.name || row.title,
              gameUrl,
              quantity: 1,
              primaryToken: selectedCode.code,
              chargedAmountLabel: `EUR ${(priceCents / 100).toFixed(2)}`,
              remainingBalanceLabel: 'Session redeemed',
            },
            {
              onOpenProfile: () => {
                window.location.assign(getRouteHref(Route.Profile));
              },
            },
          );

          await actions.onLaunchGame(selectedCode);
        })();
      },
    },
  });

  syncView();

  const navGroup = createElement('div', {
    className: 'code-pager__nav',
    children: [prevBtn, counterEl, nextBtn],
  });

  const actionGroup = createElement('div', {
    className: 'token-chip__actions',
    children: [copyBtn, playBtn],
  });

  return createElement('div', {
    className: 'token-chip code-pager',
    children: [navGroup, codeEl, actionGroup],
  });
}

export function createGameCodeRows(
  rows: readonly GameCodeRowData[],
  actions: GameCodeRowActions,
): HTMLUListElement {
  return createRowList({
    items: rows.map((row) => ({ ...row, id: row.id || row.gameSlug })),
    listClassName: 'profile-token-rows',
    renderLeft: (row) => {
      const children: HTMLElement[] = [];

      if (row.gameSlug) {
        const thumb = createElement('img', {
          className: 'row-list__thumb',
          attributes: {
            src: withBase(`/assets/images/games/${row.gameSlug}-hero.jpg`),
            alt: row.title,
            width: '64',
            height: '64',
          },
        });
        thumb.addEventListener(
          'error',
          () => {
            thumb.remove();
          },
          { once: true },
        );
        children.push(thumb);
      }

      children.push(
        createElement('span', {
          className: 'row-list__title',
          text: row.title,
        }),
      );

      return children;
    },
    renderRight: (row) => {
      const activeCodes = row.codes.filter((item) => !item.redeemed);

      if (activeCodes.length === 0) {
        return [
          createElement('span', {
            className: 'row-list__empty-tokens',
            text: 'No active codes',
          }),
        ];
      }

      return [createCodePager(row, activeCodes, actions)];
    },
  });
}
