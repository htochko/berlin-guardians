// src/pages/cart/cart-page.ts
import type { PageView } from '../../types/routes';
import type { productsRecord } from '../../types/products';
import type { UsersRecord } from '../../types/users';
import { createElement } from '../../utils/dom';
import { getRouteHref } from '../../utils/url';
import { createCartRows, type CartRowData, type CartRowActions } from './cart-row';
import { Route } from '../../types/routes';
import { openWelcomeDialog } from '../../components/ui/welcome-dialog/welcome-dialog';
import { cartService } from '../../services/cart';
import { getFirebaseAuth } from '../../services/firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { codesService } from '../../services/codes/index';
import './cart-page.css';

export interface CartTileItem {
  readonly product: Pick<productsRecord, 'slug' | 'name' | 'priceCents' | 'heroImageSrc' | 'url'>;
  readonly quantity: number;
}

export interface CartViewCallbacks {
  readonly onIncrement: (slug: string, event?: MouseEvent) => void;
  readonly onDecrement: (slug: string, event?: MouseEvent) => void;
  readonly onRemove: (slug: string, event?: MouseEvent) => void;
  readonly onTickets: (slug: string, event?: MouseEvent) => void;
}

function formatEurFromCents(cents: number): string {
  return (cents / 100).toFixed(2);
}

function waitForAuthUser(): Promise<User | null> {
  // Wait for initial auth state resolution instead of reading synchronous currentUser too early
  const auth = getFirebaseAuth();
  if (auth.currentUser) {
    return Promise.resolve(auth.currentUser);
  }

  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      unsubscribe();
      resolve(user);
    });
  });
}

export function createCartPanel(
  user: Pick<UsersRecord, 'balance_cents' | 'currency'>,
  items: readonly CartTileItem[],
  callbacks: CartViewCallbacks,
): HTMLElement {
  const balanceBox = createElement('div', {
    className: 'cart-panel__balance',
    children: [
      createElement('span', {
        className: 'cart-panel__balance-label',
        text: 'Balance available',
      }),
      createElement('strong', {
        className: 'cart-panel__balance-amount',
        text: `${user.currency} ${formatEurFromCents(user.balance_cents)}`,
      }),
    ],
  });

  const header = createElement('div', {
    className: 'cart-panel__header',
    children: [
      createElement('h1', {
        className: 'cart-panel__title',
        text: 'Your cart',
      }),
      balanceBox,
    ],
  });

  const rows: CartRowData[] = items.map((entry) => {
    const subtotalCents = entry.product.priceCents * entry.quantity;
    return {
      id: entry.product.slug,
      slug: entry.product.slug,
      title: entry.product.name,
      imageSrc: entry.product.heroImageSrc,
      priceCents: entry.product.priceCents,
      quantity: entry.quantity,
      projectedBalanceCents: Math.max(0, user.balance_cents - subtotalCents),
    };
  });

  const rowActions: CartRowActions = {
    onDecrement: (slug) => callbacks.onDecrement(slug),
    onIncrement: (slug) => callbacks.onIncrement(slug),
    onTickets: (row) => callbacks.onTickets(row.slug),
    onRemove: (slug) => callbacks.onRemove(slug),
  };

  const list =
    rows.length > 0
      ? createCartRows(rows, rowActions)
      : createElement('p', {
          className: 'cart-panel__empty',
          text: 'Your cart is empty.',
        });

  return createElement('section', {
    className: 'section container cart-panel',
    attributes: { 'aria-label': 'Shopping cart' },
    children: [header, list],
  });
}

export function renderCartPage(
  callbacks: CartViewCallbacks = {
    onIncrement: (slug) => console.log(slug, 'increment'),
    onDecrement: (slug) => console.log(slug, 'decrement'),
    onTickets: (slug) => console.log(slug, 'issue tickets'),
    onRemove: (slug) => console.log(slug, 'remove'),
  },
): PageView {
  let currentBalanceCents = 5000;
  let currentItems: CartTileItem[] = [];
  let isLoading = true;

  const root = createElement('div', {
    className: 'cart-page',
  });

  const rerender = (): void => {
    if (isLoading) {
      root.replaceChildren(
        createElement('p', {
          className: 'section container cart-panel__empty',
          text: 'Loading cart...',
          attributes: { role: 'status' },
        }),
      );
      return;
    }

    root.replaceChildren(
      createCartPanel({ balance_cents: currentBalanceCents, currency: 'EUR' }, currentItems, {
        onIncrement: (slug, event) => {
          currentItems = currentItems.map((item) =>
            item.product.slug === slug ? { ...item, quantity: item.quantity + 1 } : item,
          );
          callbacks.onIncrement(slug, event);
          rerender();

          const uid = getFirebaseAuth().currentUser?.uid;
          if (uid) {
            void cartService.changeQuantity(uid, slug, 1).catch(console.error);
          }
        },
        onDecrement: (slug, event) => {
          currentItems = currentItems.flatMap((item) => {
            if (item.product.slug !== slug) {
              return [item];
            }
            const nextQty = item.quantity - 1;
            return nextQty > 0 ? [{ ...item, quantity: nextQty }] : [];
          });
          callbacks.onDecrement(slug, event);
          rerender();

          const uid = getFirebaseAuth().currentUser?.uid;
          if (uid) {
            void cartService.changeQuantity(uid, slug, -1).catch(console.error);
          }
        },
        onTickets: async (slug) => {
          const uid = getFirebaseAuth().currentUser?.uid;
          const target = currentItems.find((item) => item.product.slug === slug);
          if (!uid || !target || target.quantity <= 0) {
            return;
          }

          const quantity = target.quantity;
          const costCents = target.product.priceCents * quantity;
          if (currentBalanceCents < costCents) {
            return;
          }

          const issuedCodes = await codesService.issueAndPersistTickets({
            uid,
            gameSlug: target.product.slug,
            gameName: target.product.name || slug,
            quantity,
          });

          currentBalanceCents -= costCents;
          currentItems = currentItems.filter((item) => item.product.slug !== slug);
          rerender();

          try {
            await cartService.removeItem(uid, slug);
          } catch (error: unknown) {
            console.error(error);
          }

          openWelcomeDialog(
            {
              gameSlug: target.product.slug,
              gameTitle: target.product.name || slug,
              gameUrl: target.product.url ?? null,
              quantity,
              primaryToken: issuedCodes[0]?.code ?? '',
              chargedAmountLabel: `EUR ${(costCents / 100).toFixed(2)}`,
              remainingBalanceLabel: `EUR ${(currentBalanceCents / 100).toFixed(2)}`,
            },
            {
              onOpenProfile: () => {
                window.location.assign(getRouteHref(Route.Profile));
              },
            },
          );
        },
        onRemove: (slug, event) => {
          currentItems = currentItems.filter((item) => item.product.slug !== slug);
          callbacks.onRemove(slug, event);
          rerender();

          const uid = getFirebaseAuth().currentUser?.uid;
          if (uid) {
            void cartService.removeItem(uid, slug).catch(console.error);
          }
        },
      }),
    );
  };

  void (async (): Promise<void> => {
    const user = await waitForAuthUser();
    const uid = user?.uid;

    if (!uid) {
      currentItems = [];
      isLoading = false;
      rerender();
      return;
    }

    try {
      const records = await cartService.loadUserCart(uid);
      console.log('RECORDS', records);
      currentItems = records.flatMap((rec) =>
        rec.quantity > 0 ? [{ product: rec.product, quantity: rec.quantity }] : [],
      );
    } catch (error: unknown) {
      console.error(error);
      currentItems = [];
    } finally {
      isLoading = false;
      rerender();
    }
  })();

  rerender();

  return {
    elements: [root],
  };
}
