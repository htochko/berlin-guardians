// src/pages/profile/token-panel.ts
import type { CodesRecord } from '../../types/codes';
import { createElement } from '../../utils/dom';
import { createGameCodeRows, type GameCodeRowActions, type GameCodeRowData } from './token-row';
import './token-panel.css';

export interface GameCatalogMeta {
  readonly gameSlug: string;
  readonly title: string;
  readonly imageSrc: string;
  readonly url?: string;
  readonly priceCents?: number;
}

export interface TokensPanelOptions {
  readonly codes: readonly CodesRecord[];
  readonly gamesMeta?: readonly GameCatalogMeta[];
  readonly actions?: Partial<GameCodeRowActions>;
}

function groupActiveCodesByGame(
  codes: readonly CodesRecord[],
  gamesMeta: readonly GameCatalogMeta[] = [],
): GameCodeRowData[] {
  const metaBySlug = new Map<string, GameCatalogMeta>(
    gamesMeta.map((game) => [game.gameSlug, game]),
  );

  const grouped = new Map<
    string,
    {
      gameSlug: string;
      title: string;
      imageSrc: string;
      gameUrl?: string;
      priceCents: number;
      codes: CodesRecord[];
    }
  >();

  for (const record of codes) {
    if (record.redeemed) {
      continue;
    }

    const meta = metaBySlug.get(record.game_slug);
    const existing = grouped.get(record.game_slug);

    if (existing) {
      existing.codes.push(record);
    } else {
      grouped.set(record.game_slug, {
        gameSlug: record.game_slug,
        title: meta?.title ?? record.game_name ?? record.game_slug,
        imageSrc: meta?.imageSrc ?? '',
        gameUrl: meta?.url,
        priceCents: meta?.priceCents ?? 0,
        codes: [record],
      });
    }
  }

  return Array.from(grouped.values()).map((entry) => ({
    ...entry,
    id: entry.gameSlug,
  }));
}

export function createTokensPanel({
  codes,
  gamesMeta = [],
  actions = {},
}: TokensPanelOptions): HTMLElement {
  const rows = groupActiveCodesByGame(codes, gamesMeta);

  const resolvedActions: GameCodeRowActions = {
    onCopyCode: async (record) => {
      await navigator.clipboard?.writeText(record.code);
      await actions.onCopyCode?.(record);
    },
    onLaunchGame: async (record) => {
      await actions.onLaunchGame?.(record);
    },
  };

  const header = createElement('div', {
    className: 'profile-panel__header',
    children: [
      createElement('h2', {
        className: 'profile-panel__name',
        text: 'Active Session Codes',
      }),
    ],
  });

  const body: HTMLElement =
    rows.length === 0
      ? createElement('p', {
          className: 'profile-item__value',
          text: 'No active codes yet. Issue tickets from your cart.',
        })
      : createGameCodeRows(rows, resolvedActions);

  return createElement('section', {
    className: 'profile-panel tokens-panel',
    attributes: { 'aria-label': 'Active session codes' },
    children: [header, body],
  });
}
