// src/services/cart/cart-service.ts
import type { productsRecord } from '../../types/products';
import type { CartsRecord } from '../../types/carts';

export type ProductsProvider = () => readonly productsRecord[] | Promise<readonly productsRecord[]>;

export interface CartStore {
  readonly getUserCart: (uid: string) => Promise<readonly CartsRecord[]>;
  readonly setItemQuantity: (uid: string, gameSlug: string, quantity: number) => Promise<void>;
  readonly removeItem: (uid: string, gameSlug: string) => Promise<void>;
}

export interface HydratedCartItem {
  readonly product: productsRecord;
  readonly quantity: number;
}

export function createCartService(store: CartStore, getProducts: ProductsProvider) {
  return {
    async loadUserCart(uid: string): Promise<HydratedCartItem[]> {
      const [records, products] = await Promise.all([
        store.getUserCart(uid),
        Promise.resolve(getProducts()),
      ]);

      const bySlug = new Map(
        products.map((product) => [product.slug.trim().toLowerCase(), product]),
      );

      // Keep zero-quantity rows until explicitly removed by the user
      return records.flatMap((record) => {
        const product = bySlug.get(record.game_slug.trim().toLowerCase());
        return product ? [{ product, quantity: Math.max(0, record.quantity) }] : [];
      });
    },

    async addItem(uid: string, gameSlug: string, amount = 1): Promise<void> {
      if (!Number.isInteger(amount) || amount <= 0) {
        return;
      }

      const current = await store.getUserCart(uid);
      const existing = current.find((item) => item.game_slug === gameSlug);
      const nextQuantity = (existing?.quantity ?? 0) + amount;

      await store.setItemQuantity(uid, gameSlug, nextQuantity);
    },

    async decreaseItem(uid: string, gameSlug: string, amount = 1): Promise<number> {
      if (!Number.isInteger(amount) || amount <= 0) {
        return 0;
      }

      const current = await store.getUserCart(uid);
      const existing = current.find((item) => item.game_slug === gameSlug);
      const nextQuantity = Math.max(0, (existing?.quantity ?? 0) - amount);

      // Persist zero quantity without deleting the cart item row
      await store.setItemQuantity(uid, gameSlug, nextQuantity);
      return nextQuantity;
    },

    async changeQuantity(uid: string, gameSlug: string, delta: number): Promise<void> {
      if (delta < 0) {
        await this.decreaseItem(uid, gameSlug, Math.abs(delta));
        return;
      }

      const current = await store.getUserCart(uid);
      const existing = current.find((item) => item.game_slug === gameSlug);
      const nextQuantity = Math.max(0, (existing?.quantity ?? 0) + delta);

      await store.setItemQuantity(uid, gameSlug, nextQuantity);
    },

    async removeItem(uid: string, gameSlug: string): Promise<void> {
      await store.removeItem(uid, gameSlug);
    },
  };
}
