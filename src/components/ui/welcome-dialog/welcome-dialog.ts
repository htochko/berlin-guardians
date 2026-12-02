// src/components/ui/welcome-dialog/welcome-dialog.ts
import { createImage } from '../../../api/products-mapper';
import { createElement } from '../../../utils/dom';
import { buildGameLaunchUrl } from '../../../utils/launch-url';
import { withBase } from '../../../utils/url';
import { createDialogModal } from '../../modal/modal';
import { createPicture } from '../picture/picture';
import './welcome-dialog.css';

export interface IssuedTicketSummary {
  readonly gameTitle: string;
  readonly gameSlug?: string;
  readonly gameUrl?: string | null;
  readonly quantity: number;
  readonly primaryToken: string;
  readonly chargedAmountLabel: string;
  readonly remainingBalanceLabel: string;
}

export interface TicketWelcomeDialogCallbacks {
  readonly onOpenProfile?: () => void;
  readonly onClose?: () => void;
  readonly hideProfileButton?: boolean;
}

function createMetaRow(label: string, value: string): HTMLDivElement {
  return createElement('div', {
    className: 'welcome-dialog__row',
    children: [
      createElement('span', {
        className: 'welcome-dialog__label',
        text: label,
      }),
      createElement('strong', {
        className: 'welcome-dialog__value',
        text: value,
      }),
    ],
  });
}

function formatIssuedHeadline(quantity: number, gameTitle: string): string {
  const unit = quantity === 1 ? 'ticket' : 'tickets';
  return `${quantity} ${unit} for ${gameTitle} issued`;
}

function isProfileRouteActive(): boolean {
  return window.location.pathname.replace(/\/+$/, '').endsWith('/profile');
}

function buildGamePreview(slug: string, title: string): HTMLElement | null {
  console.log('welcome summary:', slug);
  const cleanSlug = slug.trim();
  if (!cleanSlug) {
    return null;
  }

  const rawImage = createImage(cleanSlug, 'hero', title);
  const imageWithBase =
    rawImage &&
    typeof rawImage === 'object' &&
    'src' in rawImage &&
    typeof rawImage.src === 'string'
      ? { ...rawImage, src: withBase(rawImage.src) }
      : rawImage;

  return createPicture(imageWithBase, {
    className: 'welcome-dialog__picture',
    imageClassName: 'welcome-dialog__image',
    loading: 'eager',
  });
}

export function openWelcomeDialog(
  summary: IssuedTicketSummary,
  callbacks: TicketWelcomeDialogCallbacks,
): void {
  const modal = createDialogModal('', {
    onClose: () => {
      modal.element.remove();
      callbacks.onClose?.();
    },
  });

  const launchUrl = buildGameLaunchUrl({
    gameUrl: summary.gameUrl,
    token: summary.primaryToken,
  });

  const pictureEl = summary.gameSlug ? buildGamePreview(summary.gameSlug, summary.gameTitle) : null;

  const details = createElement('div', {
    className: 'welcome-dialog__details',
    children: [
      createMetaRow('Charged', summary.chargedAmountLabel),
      createMetaRow('Remaining balance', summary.remainingBalanceLabel),
      createElement('div', {
        className: 'welcome-dialog__token',
        children: [
          createElement('span', {
            className: 'welcome-dialog__label',
            text: 'JWT session token',
          }),
          createElement('code', {
            className: 'welcome-dialog__code',
            text: summary.primaryToken || 'pending',
          }),
        ],
      }),
    ],
  });

  const playLink = createElement('a', {
    className: 'welcome-dialog__btn welcome-dialog__btn--primary',
    text: summary.gameUrl ? 'Launch game' : 'Go to home',
    attributes: {
      href: launchUrl,
      ...(summary.gameUrl
        ? {
            target: '_blank',
            rel: 'noopener noreferrer',
          }
        : {}),
    },
    events: {
      click: () => {
        window.setTimeout(() => modal.hide(), 0);
      },
    },
  });

  const copyBtn = createElement('button', {
    className: 'welcome-dialog__btn welcome-dialog__btn--ghost',
    text: 'Copy token',
    attributes: { type: 'button' },
    events: {
      click: () => {
        if (summary.primaryToken) {
          void navigator.clipboard?.writeText(summary.primaryToken);
        }
      },
    },
  });

  const actionButtons: HTMLElement[] = [playLink, copyBtn];
  const shouldHideProfile = Boolean(callbacks.hideProfileButton) || isProfileRouteActive();

  if (!shouldHideProfile && callbacks.onOpenProfile) {
    actionButtons.push(
      createElement('button', {
        className: 'welcome-dialog__btn welcome-dialog__btn--secondary',
        text: 'View tokens in profile',
        attributes: { type: 'button' },
        events: {
          click: () => {
            modal.hide();
            callbacks.onOpenProfile?.();
          },
        },
      }),
    );
  }

  actionButtons.push(
    createElement('button', {
      className: 'welcome-dialog__btn welcome-dialog__btn--ghost',
      text: 'Close',
      attributes: { type: 'button' },
      events: {
        click: () => modal.hide(),
      },
    }),
  );

  const scrollArea = createElement('div', {
    className: 'welcome-dialog__scroll',
    children: [
      ...(pictureEl ? [pictureEl] : []),
      createElement('div', {
        className: 'welcome-dialog__body',
        children: [
          createElement('p', {
            className: 'welcome-dialog__issued-line',
            text: formatIssuedHeadline(summary.quantity, summary.gameTitle),
          }),
          details,
        ],
      }),
    ],
  });

  const actionsBar = createElement('div', {
    className: 'welcome-dialog__actions',
    children: actionButtons,
  });

  const root = createElement('div', {
    className: 'welcome-dialog',
    children: [scrollArea, actionsBar],
  });

  modal.content.replaceChildren(root);
  document.body.append(modal.element);
  modal.show();
}
